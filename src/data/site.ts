export type BiomeId = "brooklyn" | "career" | "projects" | "summit";

export interface BiomeDef {
  id: BiomeId;
  code: string;
  label: string;
  xStart: number;
  xEnd: number;
  spawnX: number;
  spawnY: number;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  accent: string;
}

export interface LandmarkData {
  id: string;
  biome: BiomeId;
  x: number;
  y: number;
  radius: number;
  kicker: string;
  title: string;
  subtitle: string;
  body: string;
  tags: string[];
  url?: string;
  urlLabel?: string;
  copyEmail?: string;
  prop:
    | "signpost"
    | "brownstone"
    | "broadcast"
    | "search"
    | "neural"
    | "komodo"
    | "pintboard"
    | "lotbook"
    | "campfire";
}

export const PROFILE = {
  name: "Alec Hoey",
  headline: "Startup addict & technologist in Brooklyn, NY.",
  bio: "I'm a startup addict and technologist based in Brooklyn, NY — Co-founder & CTO at Komodo. Previously built AI, search, and high-scale web platforms at Mutiny, Swiftype, and BrightRoll after studying EECS at UC Berkeley.",
  location: "Brooklyn, NY",
  email: "alec@alechoey.dev",
  github: "https://github.com/alechoey",
  githubHandle: "alechoey",
};

export const BIOMES: BiomeDef[] = [
  {
    id: "brooklyn",
    code: "01",
    label: "Bio",
    xStart: 0,
    xEnd: 640,
    spawnX: 90,
    spawnY: 168,
    skyTop: "#13172b",
    skyMid: "#2c2847",
    skyBot: "#9e5a54",
    accent: "#f0b26a",
  },
  {
    id: "career",
    code: "02",
    label: "Career",
    xStart: 640,
    xEnd: 1580,
    spawnX: 700,
    spawnY: 168,
    skyTop: "#0f1e29",
    skyMid: "#1e4252",
    skyBot: "#c78d5c",
    accent: "#72d6c9",
  },
  {
    id: "projects",
    code: "03",
    label: "Projects",
    xStart: 1580,
    xEnd: 2360,
    spawnX: 1640,
    spawnY: 168,
    skyTop: "#1a1218",
    skyMid: "#39222b",
    skyBot: "#ba6e44",
    accent: "#f2a65a",
  },
  {
    id: "summit",
    code: "04",
    label: "Contact",
    xStart: 2360,
    xEnd: 2880,
    spawnX: 2440,
    spawnY: 168,
    skyTop: "#090d1b",
    skyMid: "#141f3d",
    skyBot: "#2c3d69",
    accent: "#f7d070",
  },
];

export const LANDMARKS: LandmarkData[] = [
  {
    id: "intro",
    biome: "brooklyn",
    x: 132,
    y: 196,
    radius: 115,
    kicker: "01 · BROOKLYN, NY",
    title: "Hi, I’m Alec Hoey.",
    subtitle: "Startup addict & technologist · Co-founder & CTO at Komodo",
    body: "Run right with ← → and jump with Space to explore my career and projects — my brindle Cardigan corgi will tag along.",
    tags: ["Brooklyn, NY", "UC Berkeley EECS", "Komodo"],
    prop: "signpost",
  },
  {
    id: "about",
    biome: "brooklyn",
    x: 455,
    y: 152,
    radius: 100,
    kicker: "ABOUT",
    title: "Builder from 0 → 1",
    subtitle: "Greenpoint rooftops & late-night side projects",
    body: "I love building opinionated, fast software — from commercial insurance infrastructure at Komodo to offline-first consumer apps on the side.",
    tags: ["Startups", "Applied AI", "Product Engineering"],
    prop: "brownstone",
  },
  {
    id: "brightroll",
    biome: "career",
    x: 785,
    y: 170,
    radius: 95,
    kicker: "COMPANY HISTORY · 01",
    title: "BrightRoll",
    subtitle: "Software Engineer · San Francisco (Acq. by Yahoo)",
    body: "Cut my teeth on high-throughput programmatic video ad systems and real-time bidding backend infrastructure at scale.",
    tags: ["Backend", "High Throughput", "Real-time Systems"],
    prop: "broadcast",
  },
  {
    id: "swiftype",
    biome: "career",
    x: 1005,
    y: 146,
    radius: 95,
    kicker: "COMPANY HISTORY · 02",
    title: "Swiftype",
    subtitle: "Software Engineer · San Francisco (Acq. by Elastic)",
    body: "Engineered search indexing, relevance tuning, and developer-facing APIs powering site and enterprise search across thousands of workspaces.",
    tags: ["Search", "Indexing", "Developer APIs"],
    prop: "search",
  },
  {
    id: "mutiny",
    biome: "career",
    x: 1225,
    y: 132,
    radius: 95,
    kicker: "COMPANY HISTORY · 03",
    title: "Mutiny",
    subtitle: "Staff Software Engineer · SF / NY",
    body: "Built core AI web personalization runtime, platform architecture, and early LLM product features — from automated copy generation to experimentation at scale.",
    tags: ["Applied AI", "Platform", "Web Performance"],
    url: "https://www.mutinyhq.com",
    urlLabel: "mutinyhq.com",
    prop: "neural",
  },
  {
    id: "komodo",
    biome: "career",
    x: 1445,
    y: 118,
    radius: 110,
    kicker: "COMPANY HISTORY · PRESENT",
    title: "Komodo",
    subtitle: "Co-founder & CTO · New York",
    body: "Leading product, engineering, and AI-assisted underwriting workflows to modernize commercial insurance for small businesses and brokers.",
    tags: ["Co-founder & CTO", "AI Workflows", "InsurTech"],
    url: "https://komodo.insure",
    urlLabel: "komodo.insure",
    prop: "komodo",
  },
  {
    id: "pintboard",
    biome: "projects",
    x: 1835,
    y: 152,
    radius: 120,
    kicker: "PROJECT · LIVE",
    title: "Pintboard",
    subtitle: "A private beer journal · Web, iOS & Android",
    body: "Snap a pint, rate it in one gesture, and see where it stands among everything you’ve had. Prints a unique two-plate beermat for every beer and works offline in pub cellars.",
    tags: ["Expo", "Hono", "Postgres", "Cloudflare Containers"],
    url: "https://pintboard.alechoey.dev",
    urlLabel: "pintboard.alechoey.dev",
    prop: "pintboard",
  },
  {
    id: "lotbook",
    biome: "projects",
    x: 2155,
    y: 140,
    radius: 120,
    kicker: "PROJECT · iOS",
    title: "Lotbook",
    subtitle: "Voice-first iPhone app for watch auction specialists",
    body: "Hold a wristwatch, speak its reference and condition notes, take its photos. Lotbook transcribes, classifies, and tracks hundreds of auction lots through sign-off.",
    tags: ["SwiftUI", "iOS 18", "Speech", "Horology"],
    prop: "lotbook",
  },
  {
    id: "contact",
    biome: "summit",
    x: 2630,
    y: 156,
    radius: 170,
    kicker: "04 · SUMMIT CAMPFIRE",
    title: "Thanks for exploring.",
    subtitle: "Say hi from Brooklyn — coffee, pints, or startups.",
    body: "Always happy to talk startups, AI engineering, watches, or good beer. Drop a line anytime.",
    tags: ["alec@alechoey.dev", "github.com/alechoey"],
    url: "https://github.com/alechoey",
    urlLabel: "github.com/alechoey",
    copyEmail: "alec@alechoey.dev",
    prop: "campfire",
  },
];

export const COMPANIES_PLAIN = LANDMARKS.filter((l) => l.biome === "career").reverse();
export const PROJECTS_PLAIN = LANDMARKS.filter((l) => l.biome === "projects");
