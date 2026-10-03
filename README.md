# Picko

Virtual try-on shop: vendors upload products (with a product type), customers save **one fittings photo** in Settings, then try on any product via a free Hugging Face CatVTON Space.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Supabase (Auth, Postgres, Storage) — free tier
- Hugging Face Space: [`multimodalart/CatVTON-zerogpu`](https://huggingface.co/spaces/multimodalart/CatVTON-zerogpu)

## Setup

### 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com).
2. Copy Project URL + anon key into `.env.local` (from `.env.local.example`).
3. Apply schema via CLI (requires [Docker](https://docs.docker.com/get-docker/) for local stack, or link to cloud):

```bash
npm run db:link          # once: link to your remote project
npm run db:push          # apply supabase/migrations to remote

# Local Supabase (optional)
npm run supabase:start   # start local stack
npm run db:reset         # reset local DB, run migrations + seed.sql
npm run db:seed          # seed local DB only (after migrations)
npm run db:pull          # pull remote schema into a new migration file
npm run db:migration:new # create an empty migration (pass name after --)
```

4. Auth → Providers: enable Email. For local demos you can disable “Confirm email”.

### 2. Env

```bash
cp .env.local.example .env.local
# fill in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
```

### 3. Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo flow

1. **Sign up as vendor** → Upload a product (title, price, **product type**, image).
2. **Sign up as customer** (or same browser different account) → **Settings** → upload fittings photo once.
3. Open a product → **Try it on** (uses saved fittings photo; no per-product selfie).

## Try-on notes

- Free Spaces can be slow, queued, or cold. Wait 1–2 minutes; retry if needed.
- If the Space API endpoint names differ, adjust attempts in [`src/lib/tryon.ts`](src/lib/tryon.ts).
- Optional `HF_TOKEN` in `.env.local` if the Space requires auth.

## Deploy

- Push to GitHub → import on [Vercel](https://vercel.com) free hobby.
- Add the same env vars in Vercel.
- Set `NEXT_PUBLIC_SITE_URL` to your production URL.
- In Supabase Auth → URL config, add your Vercel URL to redirect allow list.
