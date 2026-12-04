# ByproductIQ

Two-sided waste-to-product workspace with a curated 43-material library, simulated AI possibility reports, and deterministic unit-economics calculator.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Ask ByproductIQ AI (Gemini Chat Setup)

1. Copy `.env.example` to `.env.local` (never commit `.env.local`):
   ```env
   GEMINI_API_KEY=your-real-gemini-api-key
   GEMINI_MODEL=gemini-2.5-flash
   ```
2. Run Next.js alone (`npm run dev`, which serves `POST /api/chat` natively via `app/api/chat/route.ts`) **or** run Next.js + the standalone Express dev server (`api/server/dev-server.js` on port `8787`) together:
   ```bash
   npm run dev:all
   ```
3. **Deploying on Vercel:** Push the repo (without `.env.local`) and add `GEMINI_API_KEY` and `GEMINI_MODEL` in your Vercel Project Settings &rarr; Environment Variables. Both `app/api/chat/route.ts` and `api/chat.js` use server-side `process.env` so your key is never exposed to the browser.

## Demo Logins (Prototype Mode)

- **Seller:** `seller@demo.com` / `demo123` (or click **Fill demo account** on `/login/seller`)
- **Buyer:** `buyer@demo.com` / `demo123` (or click **Fill demo account** on `/login/buyer`)

## Routes

### Public & Auth
- `/` — Landing page
- `/materials` — Searchable 43-material library directory
- `/login/seller` — Seller split-screen login
- `/login/buyer` — Buyer split-screen login
- `/register` — Role-selectable registration (`?role=seller` or `?role=buyer`)

### Seller Dashboard (`seller` theme)
- `/seller` — Overview, stat tiles, enquiries-per-item chart, recent activity
- `/seller/add` — 5-step material upload & AI analysis wizard (draft auto-saved)
- `/seller/items` — Grid/list inventory manager with edit, pause, sold, delete, re-analyse
- `/seller/items/[id]` — Edit listing detail
- `/seller/items/[id]/report` — AI product ideas, matched registered buyers, common buyer types, safety banner
- `/seller/enquiries` — Buyer enquiry inbox, accept/decline, message threads
- `/seller/profile` — Seller profile + `"Show my phone to buyers"` toggle

### Buyer Dashboard (`buyer` theme)
- `/buyer` — Overview, interest-based recommendations, recent activity
- `/buyer/browse` — Search, multi-filter, sort, pagination, and AI Ideas + Make & Sell calculator drawer
- `/buyer/listing/[id]` — Full batch details, logged-in buyer contact card, WhatsApp link, enquiry modal
- `/buyer/saved` — Saved material batches
- `/buyer/enquiries` — Sent enquiries & message threads
- `/buyer/profile` — Buyer profile & material category interests

## How to Connect Supabase Later

All data access is isolated in `src/services/`:
1. `src/services/authService.js` — Replace `localStorage` session/users with `@supabase/ssr` / `@supabase/supabase-js` (`supabase.auth.signInWithPassword`, `signUp`, and `profiles` table).
2. `src/services/listingService.js` — Replace `localStorage` arrays with queries on `listings` and `saved_listings`, and upload photos to Supabase Storage buckets instead of base64 data URLs.
3. `src/services/enquiryService.js` — Replace `localStorage` threads with `enquiries` and `enquiry_messages` tables protected by Row-Level Security (RLS).
4. `src/services/aiService.js` — Move `analyse(listing)` to a Next.js Route Handler (`/api/ai/analyse`) calling Google Gemini (`gemini-2.5-flash`) with server-side `GEMINI_API_KEY` and Zod schema validation.
5. `src/services/calcService.js` — Remains deterministic server/client math (never AI).
