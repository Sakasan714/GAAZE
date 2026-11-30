/**
 * Demo content so the CMS isn't empty. Run: npm run db:seed
 * Creates a demo admin (admin@gaaze.local / gaaze-demo-123) only if there are no users yet.
 * Safe to re-run: skips if sample content already exists.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const DAY = 86400000;
const at = (daysFromNow: number, hour = 10) => {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
};
const id = () => Math.random().toString(36).slice(2, 10);

async function main() {
  let admin = await db.user.findFirst({ where: { role: "ADMIN" } });
  if (!admin) {
    admin = await db.user.create({
      data: { name: "Demo Admin", email: "admin@gaaze.local", role: "ADMIN", passwordHash: await bcrypt.hash("gaaze-demo-123", 10) },
    });
    console.log("Created demo admin: admin@gaaze.local / gaaze-demo-123  (change this password!)");
  }

  if (await db.page.findUnique({ where: { slug: "home" } })) {
    console.log("Sample content already present — skipping.");
    return;
  }

  const launch = at(45, 9);
  await db.setting.upsert({ where: { key: "launchDate" }, create: { key: "launchDate", value: launch.toISOString() }, update: {} });

  await db.milestone.createMany({
    data: [
      { title: "Product photo shoot", date: at(7) },
      { title: "Final samples approved", date: at(14) },
      { title: "Press kit sent", date: at(30) },
      { title: "Early access opens", date: at(42) },
    ],
  });

  const [news] = await Promise.all([
    db.category.create({ data: { name: "Announcements", slug: "announcements" } }),
    db.category.create({ data: { name: "Behind the scenes", slug: "behind-the-scenes" } }),
  ]);

  await db.page.createMany({
    data: [
      {
        title: "Home",
        slug: "home",
        blocks: [
          { id: id(), type: "hero", heading: "Something new is coming.", subheading: "Be first in line when GAAZE launches.", imageUrl: "", ctaLabel: "Join the waitlist", ctaUrl: "#waitlist" },
          { id: id(), type: "text", html: "<p>Tell the GAAZE story here — what you make, who it's for and why it's different.</p>" },
          { id: id(), type: "cta", heading: "Get early access", text: "Waitlist members shop the launch 24 hours early.", buttonLabel: "Sign up", buttonUrl: "#waitlist" },
        ],
        seoTitle: "GAAZE — coming soon",
        seoDescription: "Join the GAAZE waitlist for early access to our launch.",
      },
      { title: "About", slug: "about", blocks: [{ id: id(), type: "text", html: "<h2>Our story</h2><p>Write the founder story here.</p>" }] },
      {
        title: "FAQ",
        slug: "faq",
        blocks: [
          {
            id: id(),
            type: "faq",
            heading: "Frequently asked questions",
            items: [
              { q: "When do you launch?", a: "Sign up to the waitlist and you'll be the first to know." },
              { q: "Where do you ship?", a: "Add shipping details here." },
            ],
          },
        ],
      },
      { title: "Contact", slug: "contact", blocks: [{ id: id(), type: "text", html: "<p>Reach us at hello@example.com</p>" }] },
    ],
  });

  await db.post.createMany({
    data: [
      {
        title: "Introducing GAAZE",
        slug: "introducing-gaaze",
        excerpt: "The launch announcement.",
        body: "<p>Draft the launch announcement here.</p>",
        status: "DRAFT",
        publishAt: launch,
        authorId: admin.id,
        categoryId: news.id,
        tags: ["launch"],
      },
      {
        title: "Why we started GAAZE",
        slug: "why-we-started-gaaze",
        excerpt: "The founder story.",
        body: "<p>Draft the founder story here.</p>",
        status: "DRAFT",
        publishAt: at(35),
        authorId: admin.id,
        categoryId: news.id,
      },
    ],
  });

  await db.socialPost.createMany({
    data: [
      { title: "Teaser: blurred product shot", channel: "INSTAGRAM", format: "POST", status: "DRAFT", scheduledAt: at(21, 18), caption: "Something's coming. 👀", hashtags: "gaaze comingsoon" },
      { title: "Founder intro video", channel: "TIKTOK", format: "VIDEO", status: "IDEA", scheduledAt: at(28, 19), notes: "60s talking-head: who we are, why GAAZE." },
      { title: "Product reveal carousel", channel: "INSTAGRAM", format: "CAROUSEL", status: "IDEA", scheduledAt: at(44, 18) },
      { title: "Launch day reel", channel: "INSTAGRAM", format: "REEL", status: "IDEA", scheduledAt: launch },
      { title: "Unboxing", channel: "TIKTOK", format: "VIDEO", status: "IDEA" },
    ],
  });

  await db.emailDraft.createMany({
    data: [
      { name: "Teaser", subject: "Something new is coming", previewText: "You're on the list — here's a first look.", scheduledAt: at(21) },
      { name: "Early access", subject: "Your early access starts now", previewText: "24 hours before everyone else.", scheduledAt: at(44) },
      { name: "Launch day", subject: "GAAZE is live", previewText: "The wait is over.", scheduledAt: launch },
    ],
  });

  console.log("Sample launch content created.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
