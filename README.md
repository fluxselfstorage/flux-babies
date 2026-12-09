# Flux Babies — Picnic Operating System

A real-time, mobile-first social event operating system for **Flux Babies** on **December 23, 2026** at **Ndubuisi Kanu Park, Ikeja, Lagos** (`fluxbabies.fluxlogistix.com`).

Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Supabase** (PostgreSQL + Auth + Realtime + RLS), plus a self-contained **Local Demo Mode** so you can test every guest and organiser flow immediately before plugging in Supabase keys.

---

## Key Features

- **2-State Hybrid Guest Identification & Venue-Verified Park Check-In**
  - **Pre-Event Sign-In**: Guests join via personal WhatsApp links (`/join/[code]`) or select their preloaded name + 4-digit scrypt-hashed PIN on `/` (with sliding-window login rate limiting and signed HTTP-only `fb_guest_session` cookies).
  - **Physical Park Check-In**: Scanning the venue-specific QR code (`/checkin?gate=<venue_gate_code>`) marks the guest physically present at Ndubuisi Kanu Park, unlocks their playful alias & tap-to-reveal secret mission, and makes them eligible for Team & Pair randomisation.
- **Stage-Aware 5-Tab Mobile Guest App (`390×844`) & PWA**
  - **Home, Games, People, Playlist, More** — editorial matte forest (`#0B2118`), warm archival paper (`#F4F0E6`), and acid-lime (`#C8F558`) aesthetic (`Bricolage Grotesque`, `Plus Jakarta Sans`, `JetBrains Mono`), masked Welcome masthead reveal, kinetic marquee ticker, animated ticking countdown, `FestivalPassCard` ticket stub, press-and-hold 3D **Classified Mission** flip card, Team Reveal drumroll + burst, Surprise Drop slot-reel roulette, and **Screen-Down Swiss Poster** overlay.
  - Pre-event countdown, **Dress Code / Fit Vibe** strip, 1-tap **Contribution Account (Aza)** copy card, **What to Bring** checklist, lean RSVP + private **Secret Ammo (`fun_fact`)** visible only to organisers, live **"Where We're Sitting"** spot finder, **"Overheard at the Park"** quote wall, and **Shared Photo Album** link (Google Drive / Photos).
  - Installable standalone **PWA** (`manifest.ts`) with `localStorage` fallback caching for patchy mobile signal + Realtime/SSE & phone-wake resync.
- **Secret 3-Song Spotify Setlist & Embedded Player**
  - Each guest drops up to **3 secret tracks** (editable in Admin) by pasting a Spotify track link (`POST /api/playlist/resolve` via Spotify `oEmbed`, with manual fallback).
  - Submitters are strictly stripped from guest-facing setlist DTOs (only the guest sees `"Your 3 Secret Drops"`) so the playlist feeds straight into ***Who Dropped This Track?***
  - Embedded Spotify player (`<iframe>`) directly in the Guest Playlist tab + Admin **Auto-Sync & Shuffle to Spotify** (`POST /api/admin/playlist/sync-spotify`) and zero-setup **Copy Shuffled Spotify Links** (`Ctrl+V` into Spotify Desktop).
- **Independent Admin Control Room (`/admin`)**
  - Separate `/admin/login` cookie (`fb_admin_session`) so organisers can play as guests on `/` on the same phone.
  - 1-tap 8-stage switcher, live Announcements, Screen-Down Protocol toggle, Surprise Controller, **Dress Code / Contribution Account / Live Spot Finder / Checklist / Shared Album** editors, **Overheard Quote Wall** moderation, Guest Manager with private Contribution Tracker + Secret Ammo + Duplicate Merge + Printable Park Gate QR Code, Draft → Lock → Reroll → Reveal Randomisation Engine + 1-tap **Drop Latecomer Into Smallest Team**, Playlist Queue, and Activity Audit Log.
- **Live Park Entertainment Engine (Pass 2)**
  - **Curated 11-Game Library (70% Fun & Chaos / 30% Genuine Connection)**: Digital-assisted games (*Who's Most Likely To*, *Who Said It?* pulling directly from RSVP Secret Ammo, *Who Dropped This Track?* pulling from approved secret Spotify drops, *Would You Rather*, *Two Truths & a Lie* Hot Seat, *Mafia / Werewolf* private role dealer) and offline games (*Charades*, *Real Talk Pair Swap*, *Afrobeats Music Guessing*, *Park Photo Scavenger Hunt*, *Lagos Rapid Trivia* with Admin-only answer keys) + **Include Spicy Prompts (HR-Safe)** toggle & Edit/Skip controls.
  - **Live Polls & Nominations**: 1-vote-per-guest polls (`UNIQUE (poll_id, guest_id)`) with results hidden until organiser reveal.
  - **Leaderboard & Cheeky Awards**: Team & individual points, manual offline score entry, guest voting for 7 HR-safe superlatives, and animated winner reveals.
  - **Closing Time Capsule Archive**: Shareable end-of-day poster combining Winning Squad, Award Winners, Top Soundtrack Tracks, Overheard Quotes, and the Shared Google Drive Album link.

---

## Local Setup & Running in Demo Mode

When `NEXT_PUBLIC_SUPABASE_URL` is empty, the app automatically runs in **Local Demo Mode** using `.data/demo-state.json` (with automatic `/tmp` and in-memory fallback on read-only serverless filesystems) and Server-Sent Events (`/api/events/stream`).

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy environment template (optional for Demo Mode):
   ```bash
   cp .env.example .env.local
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
4. Open:
   - Guest App: `http://localhost:3000`
   - Admin Control Room: `http://localhost:3000/admin/login`

### Demo Mode Test Credentials

- **Demo Organiser (`/admin/login`)**:
  - Email: `ayomide@fluxlogistix.com`
  - Password: `fluxadmin2026`
- **Sample Guests**:
  - **David**: `http://localhost:3000/join/DAV-404` or PIN `1234`
  - **Amuza**: `http://localhost:3000/join/AMU-777` or PIN `2468`
  - **AraOluwa**: `http://localhost:3000/join/ARA-318` or PIN `3579`
  - **Ayomide Aderotoye**: `http://localhost:3000/join/AYO-201` or PIN `2312`
- **Demo Park Gate QR URL**:
  - `http://localhost:3000/checkin?gate=NKPARK-2312` (open check-in or switch stage to `Park Check-In` in `/admin` first).

---

## Deploy Preview to Vercel (Quick Phone Testing)

You can push a live preview to Vercel immediately for 2–3 friends to test on their phones—even before setting up Supabase:

1. Push the repository to GitHub and import it in **Vercel**.
2. Add `SESSION_SECRET` (e.g. any random 32+ char string) in Vercel Environment Variables. Leave `NEXT_PUBLIC_SUPABASE_URL` empty to preview in **Demo Mode** (Vercel's read-only filesystem falls back safely to `/tmp` / memory).
3. Copy your deployed Vercel preview URL into `NEXT_PUBLIC_APP_URL` if desired, redeploy, and share `/join/DAV-404`, `/join/AMU-777`, etc.

---

## Optional: Spotify Auto-Sync Setup

If you want Admin's **"Auto-Sync & Shuffle to Spotify"** button to overwrite your premade Spotify playlist directly via the Spotify Web API:

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and grab `SPOTIFY_CLIENT_ID` & `SPOTIFY_CLIENT_SECRET`.
2. Obtain an OAuth `SPOTIFY_REFRESH_TOKEN` for your Spotify account with `playlist-modify-public` and `playlist-modify-private` scopes.
3. Add `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`, and `SPOTIFY_PLAYLIST_ID` to `.env.local` / Vercel.
4. No Spotify developer setup right now? Use Admin's **Copy Shuffled Spotify Links** button instead—it copies all approved Spotify track URLs in randomized order so you can press `Ctrl+V` straight inside Spotify Desktop.

---

## Production Setup (Supabase + Vercel)

1. **Create a Supabase Project** and run [`supabase-schema.sql`](./supabase-schema.sql) in the Supabase SQL Editor. This creates all Pass 1 + Pass 2 + Refinement tables, RLS policies, Realtime publications, and seeds the single `Flux Babies` event + 8 stages (without demo crew records).
2. **Create Organiser Account(s)** in Supabase Authentication (`Users` → `Add User`), then insert their user ID + email into `public.admin_users`:
   ```sql
   INSERT INTO public.admin_users (id, email, display_name, role)
   VALUES ('<auth-user-uuid>', 'ayomide@fluxlogistix.com', 'Ayomide Aderotoye', 'organiser');
   ```
3. **Configure Environment Variables** in `.env.local` and Vercel Project Settings:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only — never expose publicly)
   - `SESSION_SECRET` (generate with `openssl rand -hex 32`)
   - `NEXT_PUBLIC_APP_URL` (e.g. `https://fluxbabies.fluxlogistix.com`)
   - Optional: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN`, `SPOTIFY_PLAYLIST_ID`
4. **Deploy to Vercel** (`main` branch), sign into `/admin`, add your invited guests under **Guests & QR**, set your Aza / Dress Code under **Live Control**, and print the **Park Gate QR Code** for December 23!

---

## Verification Commands

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```
