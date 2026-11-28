import type { StudioState } from "./types";

function at(daysFromToday: number, hour: number, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/** Sample workspace so the studio is never empty on first open. Delete anytime in Settings. */
export function seedState(): StudioState {
  const now = new Date().toISOString();
  return {
    version: 1,
    workspace: "MIRΛ Studio",
    clients: [
      {
        id: "cl_mira",
        name: "MIRΛ Agency",
        industry: "Digital marketing agency",
        color: "#111111",
        notes: "Our own brand. Tone: premium, calm, confident. Always write the name as MIRΛ.",
        accounts: [
          { id: "ac_mira_ig", platform: "instagram", handle: "@miramedia.in", status: "connected", connectedAt: now },
          { id: "ac_mira_li", platform: "linkedin", handle: "MIRΛ Digital Marketing", status: "connected", connectedAt: now },
        ],
        createdAt: now,
      },
      {
        id: "cl_luma",
        name: "Luma Skin",
        industry: "Skincare brand",
        color: "#6E5A8C",
        notes: "Sample client. Gentle, science-backed, self-care tone. Hero product: Daily Serum.",
        accounts: [
          { id: "ac_luma_ig", platform: "instagram", handle: "@lumaskin", status: "connected", connectedAt: now },
          { id: "ac_luma_fb", platform: "facebook", handle: "Luma Skin", status: "connected", connectedAt: now },
        ],
        createdAt: now,
      },
      {
        id: "cl_atelier",
        name: "Atelier North",
        industry: "Architecture studio",
        color: "#4F6D5A",
        notes: "Sample client. Minimal, editorial tone. Showcase projects and process.",
        accounts: [
          { id: "ac_at_ig", platform: "instagram", handle: "@ateliernorth", status: "connected", connectedAt: now },
          { id: "ac_at_li", platform: "linkedin", handle: "Atelier North", status: "pending", connectedAt: now },
        ],
        createdAt: now,
      },
    ],
    posts: [
      {
        id: "po_1",
        clientId: "cl_luma",
        platforms: ["instagram", "facebook"],
        format: "reel",
        title: "The daily edit",
        caption:
          "Three drops. Ten seconds. Skin that feels like you again. ✨\nOur Daily Serum is made for real mornings — light, fast-absorbing and kind to every skin type.",
        hashtags: ["#LumaSkin", "#DailySerum", "#SkincareRoutine", "#GlowingSkin"],
        media: ["/art/luma-skin.jpg"],
        scheduledAt: at(1, 18, 30),
        status: "scheduled",
        createdBy: "team",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "po_2",
        clientId: "cl_mira",
        platforms: ["instagram", "linkedin"],
        format: "carousel",
        title: "The MIRΛ method",
        caption:
          "M — Marketing. I — Identity. R — Reach. Λ — Analytics.\nFour letters, four services, one clear promise: growth you can see. Swipe to see how we build brands that are remembered.",
        hashtags: ["#MIRA", "#DigitalMarketing", "#Assam", "#BrandIdentity"],
        media: ["/art/studio-notes.jpg"],
        scheduledAt: at(2, 11, 0),
        status: "needs_approval",
        createdBy: "agent",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "po_3",
        clientId: "cl_atelier",
        platforms: ["instagram"],
        format: "post",
        title: "Spatial studies",
        caption: "Light is the first material. A quiet study of volume, shadow and the spaces in between.",
        hashtags: ["#AtelierNorth", "#Architecture", "#MinimalDesign"],
        media: ["/art/atelier-north.jpg"],
        scheduledAt: at(3, 9, 30),
        status: "scheduled",
        createdBy: "team",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "po_4",
        clientId: "cl_mira",
        platforms: ["instagram"],
        format: "post",
        title: "Form study",
        caption: "Good design is decided long before the first pixel. A form study from the MIRΛ desk.",
        hashtags: ["#MIRA", "#DesignProcess"],
        media: ["/art/form-study.jpg"],
        scheduledAt: null,
        status: "draft",
        createdBy: "team",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "po_5",
        clientId: "cl_luma",
        platforms: ["instagram"],
        format: "story",
        title: "Weekend glow poll",
        caption: "Morning or night routine — which one do you never skip? 🌙☀️",
        hashtags: [],
        media: [],
        scheduledAt: at(-2, 19, 0),
        status: "published",
        createdBy: "team",
        createdAt: now,
        updatedAt: now,
      },
    ],
    media: [
      { id: "me_1", url: "/art/luma-skin.jpg", name: "luma-daily-serum.jpg", clientId: "cl_luma", addedAt: now },
      { id: "me_2", url: "/art/atelier-north.jpg", name: "atelier-spatial-study.jpg", clientId: "cl_atelier", addedAt: now },
      { id: "me_3", url: "/art/form-study.jpg", name: "mira-form-study.jpg", clientId: "cl_mira", addedAt: now },
      { id: "me_4", url: "/art/studio-notes.jpg", name: "mira-studio-notes.jpg", clientId: "cl_mira", addedAt: now },
    ],
    activity: [{ id: "act_seed", text: "Workspace created with sample clients", by: "team", at: now }],
  };
}

export function emptyState(workspace = "MIRΛ Studio"): StudioState {
  return { version: 1, workspace, clients: [], posts: [], media: [], activity: [] };
}
