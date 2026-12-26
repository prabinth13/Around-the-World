# Around the World — 3D Social Driving World

A browser-based 3D hangout world. Drive a colourful kart around a central plaza, meet friends in shared rooms, and explore destination portals.

## Stack
- Next.js 15 / React 19 / TypeScript
- React Three Fiber + Three.js for the real-time 3D scene
- Supabase Realtime Presence + Broadcast for shared rooms and player movement
- Vercel Hobby for hosting

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Multiplayer setup

1. Create a free project at https://supabase.com.
2. In Project Settings → API, copy the Project URL and anon/public key.
3. Put them in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

4. Restart the dev server. Create a room and share its invite link. Friends open the same link in another browser/device.
5. Realtime Presence and Broadcast must be enabled for the project. The app uses ephemeral room channels; no database tables are required for the current prototype.

**Security note:** only the public anon key belongs in the browser. Never add a Supabase service-role key to `NEXT_PUBLIC_` variables.

## Controls
- W / Up: accelerate
- S / Down: reverse
- A / Left and D / Right: steer
- Space: drift
- Mobile: on-screen directional controls

## Deploy free to Vercel

1. Push this folder to a GitHub repository.
2. Import the repository at https://vercel.com/new.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel → Project Settings → Environment Variables.
4. Deploy. Vercel assigns a public `*.vercel.app` address.

The Vercel Hobby plan and Supabase free tier have usage limits and are suitable for a small prototype/community, not unlimited traffic. Test multiplayer from separate browsers/devices after configuring Supabase.

## Current scope

This revision replaces the flat board-like interface with a real-time 3D scene rendered by Three.js through React Three Fiber. It includes a drivable kart, third-person follow camera, 3D plaza, looping plaza road, decorative buildings and trees, destination portals, remote-player kart rendering, room invites, presence, movement broadcast, and shared chat. The three portals are visual destinations in this prototype; separate fully modelled country maps and competitive kart-race modes are the next development phase.
