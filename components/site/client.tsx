"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Check, Menu, X } from "lucide-react";
import { MiraLockup } from "@/components/brand";
import { supabaseBrowser } from "@/lib/supabase";

const links = [
  { href: "/#method", label: "Method" },
  { href: "/#services", label: "Services" },
  { href: "/#studio", label: "Studio" },
  { href: "/#packages", label: "Packages" },
  { href: "/blog", label: "Blog" },
  { href: "/#contact", label: "Contact" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header className={`nav ${scrolled ? "is-scrolled" : ""} ${open ? "is-open" : ""}`}>
      <div className="nav-inner">
        <a href="/" className="nav-logo" aria-label="MIRΛ home">
          <MiraLockup size={19} sub="Digital Marketing Agency" />
        </a>
        <nav className="nav-links" aria-label="Primary">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
        <div className="nav-cta">
          <a href="/mirastudio" className="btn btn-ghost btn-sm">
            Studio login
          </a>
          <a href="/#contact" className="btn btn-dark btn-sm">
            Start a project <ArrowUpRight size={15} />
          </a>
        </div>
        <button
          className="nav-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      <div className="nav-sheet" hidden={!open}>
        {links.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
        <a href="/mirastudio" onClick={() => setOpen(false)}>
          MIRΛ Studio
        </a>
        <a href="/#contact" className="btn btn-dark" onClick={() => setOpen(false)}>
          Start a project <ArrowUpRight size={16} />
        </a>
      </div>
    </header>
  );
}

/** Fades sections in as they scroll into view. */
export function RevealOnScroll() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}

export function ContactForm({ whatsapp = "" }: { whatsapp?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [form, setForm] = useState({ name: "", business: "", phone: "", service: "Social media management", message: "", website: "" });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.website) return; // spam trap
    setState("sending");
    const { error } = await supabaseBrowser()
      .from("mira_leads")
      .insert({
        name: form.name.trim().slice(0, 120),
        business: form.business.trim().slice(0, 160) || null,
        phone: form.phone.trim().slice(0, 40) || null,
        service: form.service.slice(0, 80),
        message: form.message.trim().slice(0, 4000) || null,
      });
    if (error) {
      setState("error");
      return;
    }
    setState("sent");
    if (whatsapp) {
      const text = `Hi MIRΛ, I'm ${form.name}${form.business ? ` from ${form.business}` : ""}. Interested in: ${form.service}.${form.message ? `

${form.message}` : ""}`;
      window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }
  }

  if (state === "sent") {
    return (
      <div className="contact-form sent">
        <span className="sent-icon">
          <Check size={26} />
        </span>
        <h3>Thank you, {form.name.split(" ")[0]}.</h3>
        <p>Your message is with the MIRΛ team. We reply within one working day.</p>
      </div>
    );
  }

  return (
    <form className="contact-form" onSubmit={submit}>
      <div className="field-row">
        <label className="field">
          <span>Your name</span>
          <input required maxLength={120} value={form.name} onChange={set("name")} placeholder="Full name" autoComplete="name" />
        </label>
        <label className="field">
          <span>Business</span>
          <input maxLength={160} value={form.business} onChange={set("business")} placeholder="Brand or shop name" autoComplete="organization" />
        </label>
      </div>
      <div className="field-row">
        <label className="field">
          <span>Phone / WhatsApp</span>
          <input required maxLength={40} value={form.phone} onChange={set("phone")} placeholder="+91" inputMode="tel" autoComplete="tel" />
        </label>
        <label className="field">
          <span>Interested in</span>
          <select value={form.service} onChange={set("service")}>
            <option>Social media management</option>
            <option>Content & reels</option>
            <option>Brand identity design</option>
            <option>Performance ads</option>
            <option>Website & landing page</option>
            <option>MIRΛ Studio access</option>
            <option>Institute Manager</option>
            <option>Something else</option>
          </select>
        </label>
      </div>
      <label className="field">
        <span>Tell us about your goals</span>
        <textarea rows={4} maxLength={4000} value={form.message} onChange={set("message")} placeholder="What would you like to grow in the next 90 days?" />
      </label>
      <input className="hp" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} aria-hidden="true" />
      <button className="btn btn-dark btn-lg" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Send message"} <ArrowUpRight size={17} />
      </button>
      {state === "error" ? (
        <p className="form-note err">Couldn’t send right now — please try again in a moment.</p>
      ) : (
        <p className="form-note">We reply within one working day.</p>
      )}
    </form>
  );
}
