import { PrismaClient, Role } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

const CATEGORIES = [
  { slug: "politics", name: "Politics", emoji: "🏛️", color: "#a78bfa" },
  { slug: "economy", name: "Economy", emoji: "📈", color: "#22d3ee" },
  { slug: "rbi", name: "RBI / Monetary", emoji: "🪙", color: "#fbbf24" },
  { slug: "cricket", name: "Cricket / IPL", emoji: "🏏", color: "#34d399" },
  { slug: "tech", name: "Technology", emoji: "💻", color: "#60a5fa" },
  { slug: "ai", name: "AI", emoji: "🧠", color: "#f472b6" },
  { slug: "startups", name: "Startups", emoji: "🚀", color: "#fb7185" },
  { slug: "weather", name: "Weather / Monsoon", emoji: "🌦️", color: "#38bdf8" },
  { slug: "policy", name: "Government Policy", emoji: "📜", color: "#c084fc" },
  { slug: "bollywood", name: "Bollywood", emoji: "🎬", color: "#f87171" },
];

const SAMPLE_MARKETS = [
  {
    title: "Will the PM mention 'AI' in the next public address?",
    description:
      "Resolves YES if 'AI', 'artificial intelligence', or 'AGI' is mentioned in the official transcript of the PM's next televised national address.",
    resolutionCriteria:
      "Official PIB transcript / verified news source. Case-insensitive substring match.",
    resolutionSource: "https://pib.gov.in",
    resolutionKeywords: ["AI", "artificial intelligence", "AGI"],
    tags: ["pm", "speech", "ai"],
    categorySlug: "ai",
    daysOut: 14,
  },
  {
    title: "Will RBI cut the repo rate this quarter?",
    description:
      "Resolves YES if the RBI Monetary Policy Committee announces a cut in the policy repo rate before quarter end.",
    resolutionCriteria: "Official RBI MPC press release.",
    resolutionSource: "https://www.rbi.org.in",
    resolutionKeywords: ["repo rate", "MPC"],
    tags: ["rbi", "monetary policy"],
    categorySlug: "rbi",
    daysOut: 60,
  },
  {
    title: "Will India's GDP growth exceed 7% next quarter?",
    description:
      "Resolves YES if MoSPI's quarterly GDP estimate shows YoY growth above 7.0%.",
    resolutionCriteria: "MoSPI quarterly estimate.",
    resolutionSource: "https://mospi.gov.in",
    resolutionKeywords: ["gdp", "mospi"],
    tags: ["gdp", "macro"],
    categorySlug: "economy",
    daysOut: 90,
  },
  {
    title: "Will any IPL final score exceed 200 runs this season?",
    description:
      "Resolves YES if any innings in the IPL final scorecard exceeds 200 runs.",
    resolutionCriteria: "Official BCCI / IPL scorecard.",
    resolutionSource: "https://iplt20.com",
    resolutionKeywords: ["ipl final", "200 runs"],
    tags: ["ipl", "cricket"],
    categorySlug: "cricket",
    daysOut: 45,
  },
  {
    title: "Will petrol cross ₹120/L in Delhi before July?",
    description: "Resolves YES if Delhi pump price >= ₹120/L on any day before July 1.",
    resolutionCriteria: "IOC daily price feed.",
    resolutionSource: "https://iocl.com",
    resolutionKeywords: ["petrol", "delhi", "₹120"],
    tags: ["petrol", "fuel"],
    categorySlug: "economy",
    daysOut: 30,
  },
  {
    title: "Will 'semiconductor' be in the next Union Budget speech?",
    description:
      "Resolves YES if 'semiconductor' or 'fabs' appears in the Finance Minister's next Budget speech transcript.",
    resolutionCriteria: "Official PIB Budget speech transcript.",
    resolutionSource: "https://pib.gov.in",
    resolutionKeywords: ["semiconductor", "fabs", "chip"],
    tags: ["budget", "semiconductor"],
    categorySlug: "policy",
    daysOut: 120,
  },
  {
    title: "Will Mumbai monsoon onset happen before June 12?",
    description: "Resolves YES if IMD declares monsoon onset over Mumbai before June 12.",
    resolutionCriteria: "IMD onset bulletin.",
    resolutionSource: "https://mausam.imd.gov.in",
    resolutionKeywords: ["monsoon", "imd", "mumbai onset"],
    tags: ["weather", "monsoon"],
    categorySlug: "weather",
    daysOut: 25,
  },
  {
    title: "Will an Indian startup hit a >$1B funding round this quarter?",
    description: "Resolves YES if any India-HQ startup raises ≥ $1B in a single quarter round.",
    resolutionCriteria: "Verified press release / Tracxn / Crunchbase.",
    resolutionKeywords: ["billion", "funding"],
    tags: ["startup", "vc"],
    categorySlug: "startups",
    daysOut: 80,
  },
];

async function main() {
  console.log("Seeding…");

  // Categories
  for (const c of CATEGORIES) {
    await prisma.category.upsert({ where: { slug: c.slug }, create: c, update: c });
  }

  // Admin
  const adminEmails = (process.env.ADMIN_EMAILS ?? "admin@foresightx.local")
    .split(",")
    .map((s) => s.trim().toLowerCase());

  const adminPwHash = await argon2.hash("admin1234");
  const admin = await prisma.user.upsert({
    where: { email: adminEmails[0] },
    create: {
      email: adminEmails[0],
      username: "admin",
      passwordHash: adminPwHash,
      role: Role.ADMIN,
      forecastPoints: 100000,
      reputation: 1500,
      emailVerified: true,
    },
    update: { role: Role.ADMIN },
  });

  // Demo users
  const demoUsers = [
    { email: "alice@demo.local", username: "alice", rep: 1450 },
    { email: "rohan@demo.local", username: "rohan", rep: 1320 },
    { email: "neha@demo.local", username: "neha", rep: 1100 },
    { email: "kabir@demo.local", username: "kabir", rep: 980 },
  ];
  const userPwHash = await argon2.hash("demo1234");
  const userRows = [];
  for (const u of demoUsers) {
    const row = await prisma.user.upsert({
      where: { email: u.email },
      create: {
        email: u.email,
        username: u.username,
        passwordHash: userPwHash,
        forecastPoints: 12500,
        reputation: u.rep,
        emailVerified: true,
      },
      update: { reputation: u.rep },
    });
    userRows.push(row);
  }

  // Markets
  const cats = await prisma.category.findMany();
  const catBySlug = new Map(cats.map((c) => [c.slug, c]));
  const existing = await prisma.market.count();
  if (existing === 0) {
    for (const m of SAMPLE_MARKETS) {
      const cat = catBySlug.get(m.categorySlug);
      if (!cat) continue;
      const initial = 1000 + Math.random() * 500;
      const skew = 0.85 + Math.random() * 0.3;
      await prisma.market.create({
        data: {
          title: m.title,
          description: m.description,
          resolutionCriteria: m.resolutionCriteria,
          resolutionSource: m.resolutionSource,
          resolutionKeywords: m.resolutionKeywords,
          tags: m.tags,
          categoryId: cat.id,
          createdById: admin.id,
          status: "ACTIVE",
          expiresAt: new Date(Date.now() + m.daysOut * 24 * 3600 * 1000),
          yesShares: initial * skew,
          noShares: initial / skew,
          liquidity: initial,
          volume: Math.random() * 50000,
          aiConfidence: 0.4 + Math.random() * 0.5,
          featured: Math.random() > 0.5,
        },
      });
    }
  }

  // Resolution keyword sample
  await prisma.speechKeyword.createMany({
    data: [
      { source: "pib_pm_speech_2025_03", speaker: "PM", keyword: "AI", count: 4 },
      { source: "pib_pm_speech_2025_03", speaker: "PM", keyword: "semiconductor", count: 2 },
      { source: "pib_pm_speech_2025_03", speaker: "PM", keyword: "startup", count: 6 },
    ],
    skipDuplicates: true,
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
