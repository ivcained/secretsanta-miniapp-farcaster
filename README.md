# 🎁 Secret Santa Chain

An anonymous gifting network for the Farcaster community, built as a Mini App using Base MiniKit.

## Overview

Secret Santa Chain allows Farcaster users to participate in anonymous gift exchanges. Users can create or join gift chains, get matched with random recipients, send anonymous gifts, and discover their Secret Santa when the reveal date arrives.

### Key Features

- **🔐 Farcaster Authentication**: Sign in with your Farcaster account
- **📊 Quality Filtering**: Only users with Neynar score ≥ 0.7 can participate (ensures quality community)
- **🔗 Gift Chains**: Create themed gift chains with customizable budgets and deadlines
- **🎲 Random Matching**: Fair circular matching algorithm ensures everyone gives and receives
- **🎁 Anonymous Gifting**: Send gifts and messages without revealing your identity
- **🎉 Timed Reveals**: Identities are revealed on the scheduled reveal date
- **📱 Mini App**: Runs natively in Farcaster clients (Warpcast, etc.)

## Tech Stack

- **Framework**: Next.js 16.0.7 with App Router
- **Mini App SDK**: @coinbase/onchainkit/minikit + @farcaster/miniapp-sdk
- **Database**: Supabase (PostgreSQL)
- **User Validation**: Neynar API
- **Styling**: Tailwind CSS
- **Language**: TypeScript

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account
- Neynar API key

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd p2p-ivc
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env.local
```

4. Configure your `.env.local`:
```env
# Neynar API
NEYNAR_API_KEY=your_neynar_api_key

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# App URL
NEXT_PUBLIC_URL=http://localhost:3000

# Score threshold (0.7 = ~27.5k eligible users)
NEYNAR_SCORE_THRESHOLD=0.7
```

5. Set up the database:
   - Create a new Supabase project
   - Run the migration in `supabase/migrations/001_initial_schema.sql`

6. Start the development server:
```bash
npm run dev
```

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/           # Authentication endpoints
│   │   ├── chains/         # Gift chain CRUD + matching
│   │   ├── gifts/          # Gift sending/receiving
│   │   └── user/           # User validation
│   ├── app.tsx             # Main app component
│   ├── page.tsx            # Home page with metadata
│   └── providers.tsx       # App providers
├── components/
│   ├── auth/               # Authentication components
│   ├── chains/             # Chain-related components
│   ├── gifts/              # Gift-related components
│   ├── providers/          # Context providers
│   └── ui/                 # Reusable UI components
├── lib/
│   ├── auth.ts             # Auth utilities
│   ├── matching.ts         # Matching algorithm
│   ├── neynar.ts           # Neynar API client
│   ├── notifications.ts    # Notification utilities
│   ├── share.ts            # Sharing utilities
│   ├── supabase.ts         # Supabase client
│   └── utils.ts            # General utilities
└── types/
    └── database.ts         # TypeScript types
```

## Database Schema

### Tables

- **users**: Farcaster user profiles with Neynar scores
- **gift_chains**: Gift exchange groups with settings
- **chain_participants**: Users participating in chains
- **gifts**: Gift assignments and status
- **thank_you_messages**: Anonymous thank you notes

## API Endpoints

### Authentication
- `GET /api/auth` - Verify user authentication
- `POST /api/user/validate` - Validate user with Neynar score

### Chains
- `GET /api/chains` - List all chains
- `POST /api/chains` - Create a new chain
- `GET /api/chains/[id]` - Get chain details
- `POST /api/chains/[id]` - Join chain or trigger matching
- `POST /api/chains/[id]/reveal` - Trigger reveal

### Gifts
- `GET /api/gifts` - Get user's gifts
- `POST /api/gifts` - Send gift or mark received

## Matching Algorithm

The app uses a circular matching algorithm (Fisher-Yates shuffle) to ensure:
- Everyone gives exactly one gift
- Everyone receives exactly one gift
- No one is matched with themselves
- Fair random distribution

## Neynar Score Filtering

Users must have a Neynar quality score of 0.7 or higher to participate. This:
- Filters out bots and spam accounts
- Ensures ~27,500 eligible users from the Farcaster community
- Maintains gift exchange quality

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy

### Environment Variables for Production

```env
NEYNAR_API_KEY=your_production_key
NEXT_PUBLIC_SUPABASE_URL=your_production_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_production_service_key
NEXT_PUBLIC_URL=https://your-domain.vercel.app
NEYNAR_SCORE_THRESHOLD=0.7
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details.

## Acknowledgments

- Built with [Base MiniKit](https://docs.base.org/builderkits/minikit/overview)
- User validation powered by [Neynar](https://neynar.com)
- Database hosted on [Supabase](https://supabase.com)
---

## Self-hosted deploy (secretsanta.ivc.lol)

Live on the LC VPS at `https://secretsanta.ivc.lol` (nginx → `127.0.0.1:3310`,
systemd unit `secretsanta`).

- **Database**: local Postgres (`secretsanta-pg`, docker) with PostgREST
  (`secretsanta-postgrest` on `127.0.0.1:3016`) behind a tiny nginx proxy on
  `127.0.0.1:3017` that maps `/rest/v1/*` → PostgREST. Run both migrations in
  `supabase/migrations/` (001, 002, 003) in order.
- **Farcaster data**: without `NEYNAR_API_KEY`, `src/lib/neynar.ts` falls back
  to the public Warpcast API (`src/lib/farcaster-public.ts`) and reports score
  1. Set `NEYNAR_API_KEY` to restore score gating and push notifications.
- **NS IRL mode**: a switch in the header ("NS IRL mode") filters to NS chains;
  the create form has an "NS IRL only" switch (`gift_chains.is_ns`). It is
  self-declared — no badge verification. NS membership is only a hint:
  `src/lib/ns-members.ts` unions `NS_ALLOWLIST_FIDS` and
  `data/ns-members.json` (`{"fids":[...]}`) and `POST /api/user/validate`
  returns `nsMember`.
- **Manifest**: `accountAssociation` was removed from
  `public/.well-known/farcaster.json` because the old one was signed for
  `secretsanta.quest`. Sign a new one for `secretsanta.ivc.lol` with the FID
  that owns the app.
- **Env** (`/root/secretsanta-orig/.env.local`): `NEXT_PUBLIC_URL`,
  `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `NS_ALLOWLIST_FIDS`, `NS_MEMBERS_FILE`,
  `NEYNAR_MIN_USER_SCORE`, `NEYNAR_API_KEY` (optional).

### NS branding

Logos come from the official NS brand kit at
`https://assets.ns.com/static/about/network-state-and-network-school-logos.zip`
(linked from https://ns.com/about#brand) and live in `public/brand/`:
`ns-plus-flag-{black,white}.svg` (the "+" flag mark), `ns-plus-flag-avatar-*`,
`ns-school-{black,white}.svg` (wordmark), `ns-com-*`. Use black on light
backgrounds and white on dark; do not recolor. The mark is used on the sign-in
screen, the NS IRL switch, the NS IRL-only switch in the create form, the
`NS IRL` chain badge, and the footer wordmark.

### Splash image

`public/splash.png` (200x200, shown by Farcaster clients while the mini app
loads) and `public/splash-1024.png` (source) are generated with the Surplus
images API (`scripts/gen-splash.py`, model `venice-gpt-image-2`): the Network
School plus-flag in black with a red Santa hat on the corner, on white. The
manifest's `splashImageUrl` points at `/splash.png` with
`splashBackgroundColor: #ffffff`.

### No wallet

Wallet integration (wagmi, onchainkit, Base Pay, USDC tipping, send-token /
swap-token actions, SIWF via auth-client) was removed. Auth now runs on
`@farcaster/miniapp-sdk` only: host context gives the FID, and
`sdk.actions.signIn` covers the fallback. Gifts are messages only, no token
transfers. The manifest no longer lists wallet capabilities or required chains.

### Generate buttons

Every main text field has a ✨ Generate button (chain name + description in the
create form, gift message, thank-you message). They call `POST /api/generate`,
which asks the Surplus chat API (`SURPLUS_INTELLIGENCE_API_KEY`, model
`SURPLUS_TEXT_MODEL`, default `gemini-3.1-flash-lite`) for JSON and falls back
to built-in copy if the call fails. "NS IRL only" in the create form is on by
default.
