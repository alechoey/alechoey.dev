export type BiomeId = "brooklyn" | "career" | "projects" | "summit";

export interface BiomeDef {
  id: BiomeId;
  code: string;
  label: string;
  biomeName: string;
  mechanicHint: string;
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
  bio: "Startup addict and technologist in Brooklyn, NY — Co-founder & CTO at Komodo. I care most about making a real impact, which is what keeps pulling me back to early-stage startups. I’ve always been a builder, and AI has only made building more fun.",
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
    biomeName: "Brooklyn Rooftops",
    mechanicHint: "Steam updrafts",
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
    biomeName: "Redwood Forest",
    mechanicHint: "Bounce shrooms · Moving boughs",
    xStart: 640,
    xEnd: 1580,
    spawnX: 700,
    spawnY: 168,
    skyTop: "#1b4353",
    skyMid: "#3d8072",
    skyBot: "#e5be73",
    accent: "#7ae3a8",
  },
  {
    id: "projects",
    code: "03",
    label: "Projects",
    biomeName: "Crystal Caverns",
    mechanicHint: "Lantern glow · Dash crystals · Crumble stone",
    xStart: 1580,
    xEnd: 2420,
    spawnX: 1640,
    spawnY: 168,
    skyTop: "#090a14",
    skyMid: "#121526",
    skyBot: "#1d2238",
    accent: "#6be8f0",
  },
  {
    id: "summit",
    code: "04",
    label: "Contact",
    biomeName: "Aurora Summit",
    mechanicHint: "Ice slides · Alpine wind",
    xStart: 2420,
    xEnd: 3020,
    spawnX: 2475,
    spawnY: 168,
    skyTop: "#070c1c",
    skyMid: "#122042",
    skyBot: "#2a4475",
    accent: "#f7d070",
  },
];

export const LANDMARKS: LandmarkData[] = [
  {
    id: "intro",
    biome: "brooklyn",
    x: 132,
    y: 200,
    radius: 115,
    kicker: "01 · BROOKLYN, NY",
    title: "Hi, I’m Alec Hoey.",
    subtitle: "Co-founder & CTO at Komodo · Brooklyn, NY",
    body: "Startup addict, technologist, and lifelong builder. Run right with ← → and jump with Space to explore where I’ve been and what I’m building — my Cardigan corgi will keep up.",
    tags: ["Brooklyn, NY", "UC Berkeley EECS", "Komodo"],
    prop: "signpost",
  },
  {
    id: "about",
    biome: "brooklyn",
    x: 455,
    y: 146,
    radius: 100,
    kicker: "ABOUT",
    title: "Always a builder",
    subtitle: "Startups, impact & AI",
    body: "I love making a real impact, and startups are still the best place to do it. I’ve always loved building from scratch, and AI has made this the most exciting time yet to be a builder.",
    tags: ["Startups", "Applied AI", "Builder"],
    prop: "brownstone",
  },
  {
    id: "brightroll",
    biome: "career",
    x: 790,
    y: 162,
    radius: 95,
    kicker: "COMPANY HISTORY · 01",
    title: "BrightRoll",
    subtitle: "Software Engineer · San Francisco → Yahoo",
    body: "My first look at a later-stage startup — complex workflows and mature engineering and product dynamics — before being catapulted into Yahoo, where big-company friction made it crystal clear what I didn’t want.",
    tags: ["Later-Stage Startup", "Complex Workflows", "Acq. by Yahoo"],
    prop: "broadcast",
  },
  {
    id: "swiftype",
    biome: "career",
    x: 1020,
    y: 138,
    radius: 95,
    kicker: "COMPANY HISTORY · 02",
    title: "Swiftype",
    subtitle: "Software Engineer · San Francisco → Elastic IPO",
    body: "Fast-paced startup energy with a great team — shipping quickly, having a ton of fun, and riding the journey through acquisition and the Elastic IPO.",
    tags: ["Fast-Paced Startup", "Search", "Elastic IPO"],
    prop: "search",
  },
  {
    id: "mutiny",
    biome: "career",
    x: 1250,
    y: 126,
    radius: 95,
    kicker: "COMPANY HISTORY · 03",
    title: "Mutiny",
    subtitle: "Employee #4 · Seed to Scale · Mission, SF",
    body: "Back to early-stage roots as employee #4 in a tiny Mission loft. Loved being close enough to understand the whole business where EPD and GTM moved as one — through huge growth, reinvention, and early AI adoption.",
    tags: ["Employee #4", "Seed Stage", "EPD × GTM", "Early AI"],
    url: "https://www.mutinyhq.com",
    urlLabel: "mutinyhq.com",
    prop: "neural",
  },
  {
    id: "komodo",
    biome: "career",
    x: 1465,
    y: 112,
    radius: 110,
    kicker: "COMPANY HISTORY · PRESENT",
    title: "Komodo",
    subtitle: "Co-founder & CTO · New York · Present",
    body: "Building modern commercial insurance workflows from the ground up — combining product engineering and AI to take the friction out of quoting, binding, and managing coverage.",
    tags: ["Co-founder & CTO", "AI Workflows", "InsurTech"],
    url: "https://komodo.insure",
    urlLabel: "komodo.insure",
    prop: "komodo",
  },
  {
    id: "pintboard",
    biome: "projects",
    x: 1850,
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
    x: 2210,
    y: 138,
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
    x: 2770,
    y: 146,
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
