# GAAZE CMS

The internal content and launch planning tool for GAAZE. One place for website pages, blog posts, Instagram and TikTok drafts, launch emails, the waitlist and the media library, all on a shared launch calendar.

The public storefront isn't built yet. When it is, it reads content from this CMS through a small JSON API (see [Public API](#public-api)).

## Features

| Area | What it does |
|---|---|
| **Dashboard** | Launch countdown, waitlist growth, what's going live in the next 14 days, and overdue or unfinished items |
| **Launch calendar** | Month and week views of every page, post, social draft, email and milestone. Drag to reschedule, click a day to add something, filter by type |
| **Pages** | A block page builder (hero, text, image, product highlight, call to action, FAQ) with draft, scheduled and published states, SEO fields, duplicate, and a JSON preview |
| **Blog posts** | Rich-text editor with images, categories, tags, author, cover image, featured products (name plus Shopify link), SEO and scheduled publishing |
| **Social drafts** | Kanban board (Idea → Drafting → Ready → Posted) for Instagram (post, carousel, reel, story) and TikTok. Caption length checks, a hashtag helper, a phone preview, an assignee, and one-click copy of the caption for posting by hand |
| **Emails** | Subject and preview-text length guides, a rich-text body, and **Copy email HTML** to paste into Klaviyo, Mailchimp or Shopify Email |
| **Waitlist** | Signups from the public API or added by hand, a 14-day chart, search and filter by source, and CSV export |
| **Media** | Drag-and-drop uploads of images and video, alt text, tags and search, plus a picker used throughout the app |
| **Team** | Two roles. **Admins** manage the team and the launch date; **Editors** create and publish everything |

Scheduled posts and pages need no cron job. They become visible through the API as soon as their publish time passes.

## Tech stack

Next.js 15 (App Router, server actions), TypeScript, Tailwind CSS 4, PostgreSQL with Prisma, Tiptap for the editor, and S3-compatible storage (Cloudflare R2 recommended) for media. Logins use signed, HTTP-only session cookies with bcrypt password hashes.

## Run it locally

You need Node 20+ and a Postgres database (local, or a free [Neon](https://neon.tech) or [Supabase](https://supabase.com) project).

```bash
npm install
cp .env.example .env     # then fill in DATABASE_URL and AUTH_SECRET
npm run db:migrate       # create the tables
npm run dev
```

Open http://localhost:3000. On the first visit you're asked to create the admin account.

Optional demo content:

```bash
npm run db:seed
```

The seed adds sample pages, posts, social drafts, emails, milestones and a launch date 45 days out. If no users exist yet, it also creates `admin@gaaze.local` / `gaaze-demo-123`. **Change that password, or remove that user, before going live.**

## Deploy (Vercel + Neon + Cloudflare R2)

1. **Database:** create a Neon project and copy its connection string.
2. **Media bucket:** create an R2 bucket and give it a public URL, either an `r2.dev` subdomain or a custom domain such as `media.gaaze.com`. Create an API token with read and write access to that bucket. Then add a **CORS rule** so browsers can upload straight to the bucket:
   ```json
   [{ "AllowedOrigins": ["https://cms.gaaze.com"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["content-type"] }]
   ```
3. **Vercel:** import the repo and set the environment variables from `.env.example`:
   - `DATABASE_URL`
   - `AUTH_SECRET`, generated with `openssl rand -base64 32`
   - `S3_ENDPOINT` (`https://<account-id>.r2.cloudflarestorage.com`)
   - `S3_REGION` (`auto`)
   - `S3_BUCKET`
   - `S3_ACCESS_KEY_ID`
   - `S3_SECRET_ACCESS_KEY`
   - `S3_PUBLIC_URL`
   - `PUBLIC_API_ORIGINS`, your storefront's domain once it exists
4. Set the build command to `npx prisma migrate deploy && npm run build`, so database migrations run on every deploy.
5. Visit the site and create the admin account.

> Without the `S3_*` variables, uploads are saved to the local `uploads/` folder. That's fine on your own machine or a VPS, but **not on Vercel**, where the disk is temporary. Large videos upload straight to the bucket, so they aren't limited by Vercel's request size cap.

## Public API

These are read-only endpoints for the future storefront. They return only live content: published items, or scheduled items whose time has passed. Responses are cached at the edge for 60 seconds.

| Method | Endpoint | Notes |
|---|---|---|
| GET | `/api/public/pages` | List of live pages |
| GET | `/api/public/pages/{slug}` | Page with `blocks[]` and `seo`. The homepage slug is `home` |
| GET | `/api/public/posts?category=&tag=&page=&limit=` | Paginated post list |
| GET | `/api/public/posts/{slug}` | Full post with `bodyHtml`, `products[]` and `seo` |
| GET | `/api/public/categories` | Blog categories |
| POST | `/api/public/waitlist` | `{ "email", "name"?, "source"? }` as JSON or form data |

Signed-in editors can add `?preview=1` to a page or post URL to see drafts.

Example waitlist form for any site:

```html
<form id="waitlist">
  <input name="email" type="email" required placeholder="you@example.com">
  <input name="website" tabindex="-1" autocomplete="off" style="display:none"> <!-- spam honeypot -->
  <button>Join the waitlist</button>
</form>
<script>
  waitlist.onsubmit = async (e) => {
    e.preventDefault();
    const res = await fetch("https://cms.gaaze.com/api/public/waitlist", {
      method: "POST",
      body: new FormData(waitlist),
    });
    waitlist.innerHTML = res.ok ? "You're on the list!" : "Something went wrong. Please try again.";
  };
</script>
```

The waitlist endpoint has a spam honeypot, email validation and a simple per-IP limit of 10 requests a minute. It never reveals whether an email was already signed up.

### Page block shapes

```ts
{ type: "hero", heading, subheading, imageUrl, ctaLabel, ctaUrl }
{ type: "text", html }
{ type: "image", url, alt, caption }
{ type: "product", name, description, price, imageUrl, url }
{ type: "cta", heading, text, buttonLabel, buttonUrl }
{ type: "faq", heading, items: [{ q, a }] }
```

Every block also has an `id`. The types are in `src/lib/blocks.ts`, which you can reuse in the storefront.

## Project layout

```
prisma/schema.prisma      data model
prisma/seed.ts            demo content
src/app/admin/*           CMS screens, with server actions in each module's actions.ts
src/app/api/public/*      storefront API
src/app/api/media/*       uploads (local or presigned S3)
src/components/*          shared UI: editor, media picker, block editor, forms
src/lib/*                 db, auth/session, storage, calendar, helpers
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run typecheck` | TypeScript check |
| `npm run db:migrate` | Create or apply migrations in development |
| `npm run db:deploy` | Apply migrations in production |
| `npm run db:seed` | Load demo content |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Roadmap (v2)

- Shopify product sync, so products can be picked from the live catalog
- The public storefront, built on the API above
- Sending email directly from the CMS (Resend or Postmark)
- Analytics on the dashboard
- Email invites and password-reset emails, replacing temporary passwords set by an admin
