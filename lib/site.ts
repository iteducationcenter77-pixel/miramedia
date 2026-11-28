// Edit agency details here — the website reads everything from this file.
export const site = {
  name: "MIRΛ",
  legalName: "MIRΛ Digital Marketing Agency",
  tagline: "Market smarter. Reach higher.",
  formerly: "Formerly Vectora Design Studio",
  founder: "Hamidul Islam",
  email: "hello@miramedia.in",
  phone: "", // e.g. "+91 90000 00000" — leave empty to hide
  whatsapp: "", // digits only with country code, e.g. "919000000000" — leave empty to hide
  instagram: "", // e.g. "miramedia.in"
  address: "Howly, Barpeta, Assam 781316",
  url: "https://miramedia.vercel.app",
};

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

export const packages = [
  {
    name: "Essential",
    price: "₹9,999",
    period: "/ month",
    blurb: "For local businesses starting their social presence the right way.",
    features: [
      "2 platforms managed",
      "12 posts a month",
      "4 reels a month",
      "Content calendar & captions",
      "Monthly performance report",
    ],
    featured: false,
  },
  {
    name: "Growth",
    price: "₹19,999",
    period: "/ month",
    blurb: "For brands ready to grow reach, leads and sales every month.",
    features: [
      "3 platforms managed",
      "20 posts a month",
      "8 reels a month",
      "Paid ads management",
      "Community & DM handling",
      "Bi-weekly strategy call",
    ],
    featured: true,
  },
  {
    name: "Signature",
    price: "Custom",
    period: "",
    blurb: "Full-service brand building — identity, content, ads and launches.",
    features: [
      "All platforms",
      "Brand identity & guidelines",
      "Shoots, reels & campaigns",
      "Performance marketing",
      "Dedicated account manager",
    ],
    featured: false,
  },
];
