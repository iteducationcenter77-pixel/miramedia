import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bot,
  CalendarDays,
  Clapperboard,
  Layers,
  Megaphone,
  MonitorSmartphone,
  PenTool,
  Plus,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { Lambda, MiraLockup, MiraWord } from "@/components/brand";
import { ContactForm, Nav, RevealOnScroll } from "@/components/site/client";
import { pillars, site } from "@/lib/site";
import { getSiteContent } from "@/lib/content.server";
import "./site.css";

const services = [
  {
    icon: Users,
    title: "Social media management",
    text: "Instagram, Facebook, LinkedIn and YouTube — planned, posted and answered for you, every week.",
  },
  {
    icon: Clapperboard,
    title: "Content & reels",
    text: "Scroll-stopping reels, carousels and stories, scripted and edited for how people actually watch.",
  },
  {
    icon: PenTool,
    title: "Brand identity design",
    text: "Logos, colour, type and guidelines that make a local business look like a category leader.",
  },
  {
    icon: Target,
    title: "Performance ads",
    text: "Meta and Google campaigns built around leads and sales, not vanity numbers.",
  },
  {
    icon: BarChart3,
    title: "Analytics & reporting",
    text: "One clear monthly report: what grew, what it cost and the next three moves.",
  },
  {
    icon: MonitorSmartphone,
    title: "Websites & landing pages",
    text: "Fast, modern pages that turn your new attention into enquiries and orders.",
  },
];

const steps = [
  { n: "01", title: "Discover", text: "We study your business, customers and competitors — then set goals we can measure." },
  { n: "02", title: "Design", text: "Brand look, content pillars and a 30-day calendar, approved by you before anything goes live." },
  { n: "03", title: "Launch", text: "Posts, reels and ads go out on schedule from MIRΛ Studio. You approve; we handle the rest." },
  { n: "04", title: "Measure", text: "Monthly numbers in plain words, and a sharper plan for the next month." },
];

const faqs = [
  {
    q: "Which platforms do you manage?",
    a: "Instagram, Facebook, LinkedIn, YouTube, Threads, X and Google Business Profile. Most clients start with two or three and grow from there.",
  },
  {
    q: "Do I need to give you my passwords?",
    a: "No. Accounts are connected securely through each platform's official business access, and you can remove our access at any time.",
  },
  {
    q: "How do approvals work?",
    a: "Every post and reel is prepared in MIRΛ Studio first. You see it exactly as it will look, approve or request changes, and it goes live on schedule.",
  },
  {
    q: "Is there a long contract?",
    a: "Plans run month to month after an initial three-month growth period, because real results need a little time to compound.",
  },
  {
    q: "Do you work outside Assam?",
    a: "Yes. We are rooted in Howly, Assam and work with brands across India — everything runs online.",
  },
];

const work = [
  { src: "/art/luma-skin.jpg", title: "Luma Skin", tag: "Product launch · Content" },
  { src: "/art/atelier-north.jpg", title: "Atelier North", tag: "Architecture · Identity" },
  { src: "/art/form-study.jpg", title: "Form Study", tag: "MIRΛ research · Design" },
  { src: "/art/studio-notes.jpg", title: "Studio Notes", tag: "MIRΛ journal · Social" },
];

function PillarLetter({ letter }: { letter: string }) {
  return letter === "Λ" ? <Lambda className="pillar-lambda" weight={300} /> : <>{letter}</>;
}

export const revalidate = 60;

export default async function Home() {
  const c = await getSiteContent();
  const [line1, ...rest] = c.tagline.split(/(?<=\.)\s+/);
  const line2 = rest.join(" ");
  return (
    <div className="site" id="top">
      <Nav />
      <RevealOnScroll />

      {/* HERO */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true">
          <div className="peaks" />
        </div>
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow hero-eyebrow">
              <span className="dot" /> Digital Marketing Agency · Howly, Assam
            </p>
            <h1 className="display">
              {line1}
              {line2 && (
                <>
                  <br />
                  <span className="display-strong">{line2}</span>
                </>
              )}
            </h1>
            <p className="lead">
              <MiraWord weight={600} style={{ fontSize: "0.92em", letterSpacing: "0.1em" }} /> {c.heroLead}
            </p>
            <div className="hero-actions">
              <a href="#contact" className="btn btn-dark btn-lg">
                Start a project <ArrowUpRight size={18} />
              </a>
              <a href="#services" className="btn btn-line btn-lg">
                Explore services
              </a>
            </div>
            <ul className="hero-pills" aria-label="What we do">
              {pillars.map((p) => (
                <li key={p.name}>
                  <span className="pill-dot" style={{ background: p.color }} />
                  {p.name}
                </li>
              ))}
            </ul>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="hero-card">
              <div className="hero-card-glow" />
              <img src="/brand/emblem.webp" alt="" className="hero-emblem" width={720} height={571} />
              <div className="hero-card-foot">
                <MiraWord weight={400} style={{ fontSize: 34, letterSpacing: "0.2em" }} />
                <span className="footer-legal">
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
              <a href="/data-deletion">Data deletion</a>
            </span>
              </div>
            </div>
            <div className="float-card fc-1">
              <span className="fc-icon">
                <CalendarDays size={16} />
              </span>
              <div>
                <strong>Reel scheduled</strong>
                <small>Today · 6:30 PM · Instagram</small>
              </div>
            </div>
            <div className="float-card fc-2">
              <span className="fc-icon dark">
                <Sparkles size={16} />
              </span>
              <div>
                <strong>MIRΛ Agent</strong>
                <small>“Plan next week for Luma” — done</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div className="marquee-group" key={k}>
              {["Social media management", "Content & reels", "Brand identity", "Performance ads", "Analytics", "Websites", "Campaign strategy"].map(
                (s) => (
                  <span key={s}>
                    {s}
                    <Lambda className="marquee-lambda" />
                  </span>
                ),
              )}
            </div>
          ))}
        </div>
      </div>

      {/* METHOD */}
      <section className="section" id="method">
        <div className="container">
          <div className="section-head" data-reveal>
            <p className="eyebrow">The MIRΛ method</p>
            <h2 className="h2">
              Four pillars.
              <br />
              One agency.
            </h2>
            <p className="section-lead">
              Our name is the work itself. Each letter is a service, and together they form one connected system for
              growing your brand — the way the panels of our M fold into one ribbon.
            </p>
          </div>
          <div className="pillars">
            {pillars.map((p, i) => (
              <article className="pillar" key={p.name} data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
                <div className="pillar-top">
                  <span className="pillar-letter">
                    <PillarLetter letter={p.letter} />
                  </span>
                  <span className="pillar-bar" style={{ background: p.color }} />
                </div>
                <h3>{p.name}</h3>
                <p className="pillar-verbs">{p.verbs}</p>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* SERVICES */}
      <section className="section section-white" id="services">
        <div className="container">
          <div className="section-head split" data-reveal>
            <div>
              <p className="eyebrow">Services</p>
              <h2 className="h2">Everything your brand needs to grow online.</h2>
            </div>
            <p className="section-lead">
              One team for strategy, design, content and ads — so your brand looks, sounds and performs the same
              everywhere.
            </p>
          </div>
          <div className="services">
            {services.map((s, i) => (
              <article className="service" key={s.title} data-reveal style={{ transitionDelay: `${(i % 3) * 70}ms` }}>
                <span className="service-icon">
                  <s.icon size={22} strokeWidth={1.6} />
                </span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <span className="service-num">0{i + 1}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* STUDIO */}
      <section className="section studio-sec" id="studio">
        <div className="container studio-grid">
          <div className="studio-copy" data-reveal>
            <p className="eyebrow light">Introducing</p>
            <h2 className="h2 light">
              <MiraWord weight={300} style={{ letterSpacing: "0.12em" }} /> Studio
            </h2>
            <p className="section-lead light">
              Our in-house command centre for social media. Every client account, every post, reel and story — planned,
              approved and published from one place, with an AI agent that does the work when you simply ask.
            </p>
            <ul className="studio-list">
              <li>
                <Layers size={18} /> All client accounts connected in one workspace
              </li>
              <li>
                <CalendarDays size={18} /> Content calendar, approvals and scheduling
              </li>
              <li>
                <Bot size={18} /> MIRΛ Agent — “plan 5 reels for next week” and it’s done
              </li>
              <li>
                <BarChart3 size={18} /> Clear reporting across every platform
              </li>
            </ul>
            <a href="/mirastudio" className="btn btn-ivory btn-lg">
              Open MIRΛ Studio <ArrowRight size={18} />
            </a>
          </div>

          <div className="studio-mock" data-reveal aria-hidden="true">
            <div className="mock-window">
              <div className="mock-top">
                <span />
                <span />
                <span />
                <em>miramedia.vercel.app/mirastudio</em>
              </div>
              <div className="mock-body">
                <aside className="mock-side">
                  <img src="/brand/icon-dark.webp" alt="" />
                  {[0, 1, 2, 3, 4].map((k) => (
                    <i key={k} className={k === 1 ? "on" : ""} />
                  ))}
                </aside>
                <div className="mock-main">
                  <div className="mock-head">
                    <div>
                      <small>Content calendar</small>
                      <strong>This week</strong>
                    </div>
                    <span className="mock-btn">
                      <Plus size={12} /> New post
                    </span>
                  </div>
                  <div className="mock-cal">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                      <div className="mock-day" key={d}>
                        <small>{d}</small>
                        {i % 2 === 0 && <span className="chip c1">Reel</span>}
                        {i % 3 === 1 && <span className="chip c2">Post</span>}
                        {i === 4 && <span className="chip c3">Story</span>}
                        {i === 6 && <span className="chip c4">Carousel</span>}
                      </div>
                    ))}
                  </div>
                  <div className="mock-agent">
                    <span className="fc-icon dark">
                      <Sparkles size={13} />
                    </span>
                    <div>
                      <small>You</small>
                      <p>Schedule a Diwali offer reel for Luma Skin, Friday 7 PM.</p>
                    </div>
                  </div>
                  <div className="mock-agent reply">
                    <span className="fc-icon">
                      <Megaphone size={13} />
                    </span>
                    <div>
                      <small>MIRΛ Agent</small>
                      <p>Done — reel drafted with caption & hashtags, scheduled Fri 7:00 PM on Instagram.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="section" id="process">
        <div className="container">
          <div className="section-head" data-reveal>
            <p className="eyebrow">How we work</p>
            <h2 className="h2">A calm, clear process.</h2>
          </div>
          <ol className="steps">
            {steps.map((s, i) => (
              <li className="step" key={s.n} data-reveal style={{ transitionDelay: `${i * 80}ms` }}>
                <span className="step-n">{s.n}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WORK */}
      <section className="section section-white" id="work">
        <div className="container">
          <div className="section-head split" data-reveal>
            <div>
              <p className="eyebrow">Studio work</p>
              <h2 className="h2">Made to be remembered.</h2>
            </div>
            <p className="section-lead">
              A look at the visual standard we bring to every feed — clean, confident and unmistakably on-brand.
            </p>
          </div>
          <div className="work">
            {work.map((w, i) => (
              <figure className="work-item" key={w.title} data-reveal style={{ transitionDelay: `${i * 70}ms` }}>
                <div className="work-img">
                  <img src={w.src} alt={`${w.title} — social media creative`} loading="lazy" width={800} height={800} />
                </div>
                <figcaption>
                  <strong>{w.title}</strong>
                  <span>{w.tag}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* PACKAGES */}
      <section className="section" id="packages">
        <div className="container">
          <div className="section-head center" data-reveal>
            <p className="eyebrow">Packages</p>
            <h2 className="h2">Simple plans. Serious growth.</h2>
            <p className="section-lead">Start where you are. Every plan includes MIRΛ Studio approvals and a monthly report.</p>
          </div>
          <div className="packages">
            {c.packages.map((p, i) => (
              <article
                className={`package ${p.featured ? "featured" : ""}`}
                key={p.name}
                data-reveal
                style={{ transitionDelay: `${i * 80}ms` }}
              >
                {p.featured && <span className="badge">Most chosen</span>}
                <h3>{p.name}</h3>
                <p className="package-blurb">{p.blurb}</p>
                <p className="price">
                  {p.price}
                  <small>{p.period}</small>
                </p>
                <ul>
                  {p.features.map((f) => (
                    <li key={f}>
                      <Lambda className="bullet-lambda" />
                      {f}
                    </li>
                  ))}
                </ul>
                <a href="#contact" className={`btn ${p.featured ? "btn-ivory" : "btn-dark"}`}>
                  {p.price === "Custom" ? "Talk to us" : "Choose " + p.name} <ArrowUpRight size={16} />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section section-white" id="faq">
        <div className="container faq-grid">
          <div className="section-head" data-reveal>
            <p className="eyebrow">Questions</p>
            <h2 className="h2">Good to know.</h2>
            <p className="section-lead">Anything else? Send us a message — a real person replies.</p>
          </div>
          <div className="faq" data-reveal>
            {faqs.map((f) => (
              <details key={f.q}>
                <summary>
                  {f.q}
                  <Plus size={18} className="faq-plus" />
                </summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="section contact" id="contact">
        <div className="container contact-grid">
          <div className="contact-copy" data-reveal>
            <p className="eyebrow">Now taking clients</p>
            <h2 className="h2 big">
              Let’s grow
              <br />
              your brand.
            </h2>
            <p className="section-lead">
              Tell us where you want to be in 90 days. We’ll come back with a clear plan — no jargon, no pressure.
            </p>
            <dl className="contact-details">
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${c.email}`}>{c.email}</a>
                </dd>
              </div>
              {c.phone && (
                <div>
                  <dt>Phone</dt>
                  <dd>
                    <a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a>
                  </dd>
                </div>
              )}
              {c.whatsapp && (
                <div>
                  <dt>WhatsApp</dt>
                  <dd>
                    <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer">
                      +{c.whatsapp}
                    </a>
                  </dd>
                </div>
              )}
              {c.instagram && (
                <div>
                  <dt>Instagram</dt>
                  <dd>
                    <a href={`https://instagram.com/${c.instagram}`} target="_blank" rel="noopener noreferrer">
                      @{c.instagram}
                    </a>
                  </dd>
                </div>
              )}
              <div>
                <dt>Studio</dt>
                <dd>{c.address}</dd>
              </div>
              <div>
                <dt>Founder</dt>
                <dd>{c.founder}</dd>
              </div>
            </dl>
          </div>
          <div data-reveal>
            <ContactForm whatsapp={c.whatsapp} />
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand">
              <MiraLockup dark size={22} />
              <p>{c.tagline}</p>
            </div>
            <div className="footer-cols">
              <div>
                <h4>Agency</h4>
                <a href="#method">Method</a>
                <a href="#services">Services</a>
                <a href="#work">Work</a>
                <a href="#packages">Packages</a>
              </div>
              <div>
                <h4>Studio</h4>
                <a href="/mirastudio">MIRΛ Studio</a>
                <a href="/mirastudio/agent">MIRΛ Agent</a>
                <a href="/institutemanager/">Institute Manager</a>
              </div>
              <div>
                <h4>Contact</h4>
                <a href={`mailto:${c.email}`}>{c.email}</a>
                <span>{c.address}</span>
              </div>
            </div>
          </div>
          <div className="footer-word" aria-hidden="true">
            <MiraWord weight={300} />
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} {site.legalName}. {site.formerly}.
            </span>
            <span className="footer-legal">
              <a href="/privacy">Privacy</a>
              <a href="/terms">Terms</a>
              <a href="/data-deletion">Data deletion</a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
