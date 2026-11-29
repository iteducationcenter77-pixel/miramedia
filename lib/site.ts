// Default agency details. Live values are edited in MIRΛ Admin (/admin → Website) and stored in
// Supabase (mira_site, key "site"); these defaults are used until then or if the database is unreachable.

export interface Package {
  name: string;
  price: string;
  period: string;
  blurb: string;
  features: string[];
  featured: boolean;
}

export interface SiteContent {
  tagline: string;
  heroLead: string;
  founder: string;
  email: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  address: string;
  packages: Package[];
}

export const site = {
  name: "MIRΛ",
  legalName: "MIRΛ Digital Marketing Agency",
  formerly: "Formerly Vectora Design Studio",
  url: "https://miramedia.vercel.app",
};

export const defaultContent: SiteContent = {
  tagline: "Market smarter. Reach higher.",
  heroLead:
    "is a premium digital marketing agency for brands that want to be remembered. Four letters, four services — Marketing, Identity, Reach and Analytics — and one clear promise: growth you can see.",
  founder: "Hamidul Islam",
  email: "miramedia.in@gmail.com",
  phone: "+91 86383 73298",
  whatsapp: "918638373298",
  instagram: "miramedia.in",
  address: "Howly, Barpeta, Assam 781316",
  packages: [
    {
      name: "Essential",
      price: "₹9,999",
      period: "/ month",
      blurb: "For local businesses starting their social presence the right way.",
      features: ["2 platforms managed", "12 posts a month", "4 reels a month", "Content calendar & captions", "Monthly performance report"],
      featured: false,
    },
    {
      name: "Growth",
      price: "₹19,999",
      period: "/ month",
      blurb: "For brands ready to grow reach, leads and sales every month.",
      features: ["3 platforms managed", "20 posts a month", "8 reels a month", "Paid ads management", "Community & DM handling", "Bi-weekly strategy call"],
      featured: true,
    },
    {
      name: "Signature",
      price: "Custom",
      period: "",
      blurb: "Full-service brand building — identity, content, ads and launches.",
      features: ["All platforms", "Brand identity & guidelines", "Shoots, reels & campaigns", "Performance marketing", "Dedicated account manager"],
      featured: false,
    },
  ],
};

/** Merge stored content over the defaults, ignoring anything malformed. */
export function normalizeContent(raw: unknown): SiteContent {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<SiteContent>;
  const str = (v: unknown, d: string) => (typeof v === "string" ? v : d);
  const packages = Array.isArray(r.packages)
    ? r.packages
        .filter((p) => p && typeof p === "object")
        .map((p) => ({
          name: str(p.name, ""),
          price: str(p.price, ""),
          period: str(p.period, ""),
          blurb: str(p.blurb, ""),
          features: Array.isArray(p.features) ? p.features.filter((f) => typeof f === "string" && f.trim()) : [],
          featured: !!p.featured,
        }))
        .filter((p) => p.name)
    : defaultContent.packages;
  return {
    tagline: str(r.tagline, defaultContent.tagline),
    heroLead: str(r.heroLead, defaultContent.heroLead),
    founder: str(r.founder, defaultContent.founder),
    email: str(r.email, defaultContent.email),
    phone: str(r.phone, defaultContent.phone),
    whatsapp: str(r.whatsapp, defaultContent.whatsapp).replace(/\D/g, ""),
    instagram: str(r.instagram, defaultContent.instagram).replace(/^@/, ""),
    address: str(r.address, defaultContent.address),
    packages: packages.length ? packages : defaultContent.packages,
  };
}

export const pillars = [
  {
    letter: "M",
    name: "Marketing",
    verbs: "Promote · Engage · Grow",
    color: "var(--maroon)",
    text: "Campaigns and always-on content that move people from scrolling to buying.",
  },
  {
    letter: "I",
    name: "Identity",
    verbs: "Build · Design · Position",
    color: "var(--orange)",
    text: "A brand people recognise in one glance — logo, voice, visuals and story.",
  },
  {
    letter: "R",
    name: "Reach",
    verbs: "Audience · Awareness · Expansion",
    color: "var(--gold)",
    text: "The right audience, on the right platform, at the moment they are listening.",
  },
  {
    letter: "Λ",
    name: "Analytics",
    verbs: "Measure · Analyze · Optimize",
    color: "var(--sky)",
    text: "Clear monthly numbers in plain words — what worked, what didn't, what's next.",
  },
] as const;
