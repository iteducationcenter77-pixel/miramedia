import Anthropic from "@anthropic-ai/sdk";
import { NextResponse } from "next/server";
import type { AgentMessage, AgentResponse } from "@/lib/studio/types";
import { Executor, type Snapshot } from "@/lib/agent/executor";
import { SYSTEM_PROMPT, agentTools, workspaceContext } from "@/lib/agent/tools";
import { runOffline } from "@/lib/agent/offline";
import { supabaseAsUser } from "@/lib/supabase";

export const runtime = "nodejs";
export const maxDuration = 120;

const MODEL = process.env.MIRA_AGENT_MODEL || "claude-opus-5-5";
const MAX_STEPS = 8;

function isSnapshot(x: unknown): x is Snapshot {
  const s = x as Snapshot;
  return !!s && typeof s.now === "string" && typeof s.tzOffset === "number" && Array.isArray(s.clients) && Array.isArray(s.posts);
}

/** Only signed-in, approved MIRΛ Studio accounts may use the agent. */
async function authorised(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return false;
  const { data, error } = await supabaseAsUser(token).rpc("mira_account_active");
  return !error && data === true;
}

export async function POST(req: Request) {
  if (!(await authorised(req))) {
    return NextResponse.json({ error: "Sign in to MIRΛ Studio to use the agent." }, { status: 401 });
  }
  let body: { messages?: AgentMessage[]; snapshot?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const history = (body.messages ?? [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
    .slice(-16);
  if (!history.length || history[history.length - 1].role !== "user") {
    return NextResponse.json({ error: "Last message must be from the user" }, { status: 400 });
  }
  if (!isSnapshot(body.snapshot)) return NextResponse.json({ error: "Missing workspace snapshot" }, { status: 400 });
  const snapshot = body.snapshot;
  const lastUser = history[history.length - 1].content.slice(0, 4000);

  if (!process.env.ANTHROPIC_API_KEY) {
    const r = runOffline(lastUser, snapshot);
    return NextResponse.json<AgentResponse>({ reply: r.reply, actions: r.actions, mode: "offline" });
  }

  const client = new Anthropic();
  const exec = new Executor(snapshot);

  // Ensure the conversation starts with a user turn.
  while (history.length && history[0].role !== "user") history.shift();
  const messages: Anthropic.Beta.BetaMessageParam[] = history.map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));

  try {
    let finalText = "";
    for (let step = 0; step < MAX_STEPS; step++) {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: [
          { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
          { type: "text", text: workspaceContext(exec.snap) },
        ],
        tools: agentTools,
        messages,
      });

      const text = response.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      if (text) finalText = text;

      if (response.stop_reason === "refusal") {
        finalText = "I can’t help with that one. Try asking for a post, reel, plan or client change.";
        break;
      }
      if (response.stop_reason === "pause_turn") {
        messages.push({ role: "assistant", content: response.content });
        continue;
      }
      const toolUses = response.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
      if (response.stop_reason !== "tool_use" || toolUses.length === 0) break;

      messages.push({ role: "assistant", content: response.content });
      const results: Anthropic.Beta.BetaToolResultBlockParam[] = toolUses.map((tu) => {
        const input = tu.input && typeof tu.input === "object" ? (tu.input as Record<string, unknown>) : {};
        const r = exec.run(tu.name, input);
        return {
          type: "tool_result",
          tool_use_id: tu.id,
          content: JSON.stringify(r.ok ? { ok: true, result: r.summary, ...(r.data ?? {}) } : { ok: false, error: r.error }),
          is_error: !r.ok,
        };
      });
      messages.push({ role: "user", content: results });
    }

    return NextResponse.json<AgentResponse>({
      reply: finalText || (exec.actions.length ? "Done." : "Tell me what you’d like me to do."),
      actions: exec.actions,
      mode: "claude",
    });
  } catch (err) {
    console.error("MIRA agent error", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
    if (exec.actions.length) {
      return NextResponse.json<AgentResponse>({
        reply: `I finished ${exec.actions.length} step${exec.actions.length > 1 ? "s" : ""} before the connection dropped — check the calendar and ask me to continue.`,
        actions: exec.actions,
        mode: "claude",
      });
    }
    // Keep the team moving: fall back to the offline agent.
    const r = runOffline(lastUser, body.snapshot as Snapshot);
    const notice =
      err instanceof Anthropic.AuthenticationError
        ? "Claude API key is invalid — using offline mode."
        : err instanceof Anthropic.RateLimitError
          ? "Claude is busy right now — answered in offline mode."
          : "Couldn’t reach Claude — answered in offline mode.";
    return NextResponse.json<AgentResponse>({ reply: r.reply, actions: r.actions, mode: "offline", notice });
  }
}

export async function GET() {
  return NextResponse.json({ mode: process.env.ANTHROPIC_API_KEY ? "claude" : "offline", model: MODEL });
}
