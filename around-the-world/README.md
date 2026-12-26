# Around the World

A browser-based, friend-first exploration game starter built with Next.js, TypeScript and Supabase Realtime.

## What's working in this Phase 1 starter

- Guest nickname and avatar/colour selection.
- Create a six-character private room or join with a room code/link.
- Central plaza and Nepal, Thailand and Switzerland destination scenes.
- Keyboard movement (WASD / arrow keys) and basic touch-friendly navigation.
- Three playable mini-game prototypes: Mountain Treasure Hunt, Surf & Race and Alpine Kart Sprint.
- Coins, chat, invite-link copying and a local crew panel.
- Supabase Realtime room presence, movement broadcasts, travel notices and chat when configured.
- Responsive desktop/mobile layout.

## Important multiplayer note

Without Supabase credentials, the app runs in local/demo mode. It does not invent online friends. Configure Supabase to enable shared room presence and broadcasts across browsers/devices. This starter uses Supabase Realtime Presence/Broadcast for lightweight social state; it is not yet an authoritative competitive game server. The racing prototypes are currently individual playable prototypes, not synchronised competitive races. Do not present them as finished real-time multiplayer competitions.

## Run locally

1. Install Node.js 20.9+.
2. In this folder run:

   ```bash
   npm install
   cp .env.example .env.local
   npm run dev
   ```

3. Open http://localhost:3000.

You can explore locally without Supabase. To enable multiplayer, fill in `.env.local` as described below and restart the dev server.

## Supabase setup

1. Create a project at https://supabase.com.
2. Open **Project Settings → API**.
3. Copy the Project URL and anon/public key into `.env.local`:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   ```
4. In Supabase **Database → Replication / Realtime**, ensure Realtime is enabled for the project. This app uses Realtime channels and does not require a database table for its temporary room presence.
5. Restart the app. Open two separate browser sessions and create/join the same room code to test presence, movement and chat.

The anon key is intended for browser use. Never put a Supabase service-role key in a `NEXT_PUBLIC_` variable or in client-side code.

## Deploy free to Vercel

1. Create a GitHub repository and push this project.
2. Sign in at https://vercel.com with GitHub and choose **Add New → Project**.
3. Import the repository. Vercel should detect Next.js automatically.
4. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under Project → Settings → Environment Variables if you want online rooms.
5. Deploy. Vercel assigns a public `*.vercel.app` URL.
6. After changing environment variables, redeploy.

Vercel Hobby and Supabase Free have usage limits and eligibility/usage terms. Check current plan limits before sharing widely.

## Suggested next engineering milestones

- Move room creation, room membership and reward validation to server-controlled functions/RPCs with rate limits.
- Add reconnection handling and explicit host/ready/lobby state.
- Add an authoritative realtime game server for fair competitive races; Vercel serverless functions are not a permanently running WebSocket host.
- Replace emoji scene art with original commissioned/created sprites and licensed sound.
- Add persistent guest profiles, achievements and validated leaderboards.
- Add automated tests and cross-device multiplayer testing.

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm start` — serve production build
