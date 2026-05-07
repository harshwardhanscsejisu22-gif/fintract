# ForesightX

> AI-powered **forecast intelligence platform** for India — a legal-safe collective forecasting
> network where users trade probability shares on real-world events using **virtual Forecast
> Points (FP)**. No real money, no withdrawals, no betting language. Bloomberg-terminal
> aesthetic meets prediction-market mechanics, augmented with on-platform AI.

ForesightX is an MVP scaffold inspired by Kalshi and Polymarket, but redesigned for the Indian
forecasting ecosystem. The product positions itself as a **Forecast Intelligence Platform /
Prediction Intelligence Exchange**, not a gambling product.

> Markets are settled in virtual currency only. The platform is structured to remain a
> forecasting / sentiment intelligence product. Always consult Indian counsel before public
> launch — this README is not legal advice.

---

## Monorepo layout

```
fintract/
├── apps/
│   ├── api/          # Node.js + Express + Prisma + Socket.IO + AMM trading engine
│   ├── web/          # Next.js 14 (App Router) + Tailwind + ShadCN-style + Framer Motion + Recharts
│   └── ai/           # Python FastAPI microservice (keywords, sentiment, summary, probability, anomalies)
├── legacy/
│   └── fintract/     # Previous fintract dashboard (preserved as reference)
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Features

### Core
- **Markets** — title, description, category, expiry, resolution criteria, tags, AI confidence
- **AMM trading engine** — constant-product `x · y = k` over YES / NO probability shares
- **Real-time** — Socket.IO rooms per market: live prices, trade ticker, leaderboard
- **Portfolio** — open positions, mark-to-market PnL, realized PnL, win rate
- **Leaderboard** — reputation, win rate, total Forecast Points, accuracy
- **Notifications** — market resolutions, admin actions, AI insights, in-app + websocket
- **Comments & reactions** — threaded discussion per market with reactions
- **Admin dashboard** — approve / reject / feature / resolve markets, ban users, audit log
- **Analytics** — overview, category heatmap, 14-day activity trend
- **AI insights** — market summaries, sentiment, keyword extraction, probability hints, speech analysis

### Auth
- JWT-based sessions (stateless)
- Email + password signup
- Email-OTP login + email verification (dev mode prints OTP to stdout; SMTP transport ready)
- Role-based access: `USER`, `MOD`, `ADMIN`
- Admin emails are seeded automatically from `ADMIN_EMAILS` (default `admin@foresightx.local`,
  password `admin1234` — **change for production**)

### Legal-safe by design
- Virtual `Forecast Points` only — no rupees, no crypto, no withdrawal flow
- Resolution criteria explicit on every market (verifiable public sources)
- No "wager / bet / casino" language anywhere in copy

---

## Tech stack

| Layer       | Stack                                                                              |
|-------------|------------------------------------------------------------------------------------|
| Web         | Next.js 14 (App Router), React 18, TypeScript, TailwindCSS, ShadCN-style UI, Framer Motion, Recharts, socket.io-client |
| API         | Node.js 20, Express, TypeScript, Prisma 5, PostgreSQL 16, Socket.IO, Zod, Helmet, argon2, JWT |
| AI          | Python 3.12, FastAPI, Pydantic v2, lexicon-based NLP (optional spaCy / transformers backends) |
| Infra       | Docker, docker-compose, multi-stage builds, health-checked Postgres                |
| Deployment  | Vercel (web), Railway / Render / Fly.io (api + ai), any Postgres host (Neon / RDS / Supabase) |

---

## Quick start

### 1. Prerequisites
- Docker & docker compose v2
- Node.js 20.x (only if running services outside Docker)
- Python 3.12 (only if running the AI service outside Docker)

### 2. Clone + configure
```bash
git clone https://github.com/harshwardhanscsejisu22-gif/fintract.git
cd fintract
cp .env.example .env
# Edit .env — at minimum set a real JWT_SECRET in production
```

### 3. Boot everything
```bash
docker compose up --build
```

This brings up four services:

| Service       | URL                       | Notes                            |
|---------------|---------------------------|----------------------------------|
| Web           | http://localhost:3000     | Next.js production server        |
| API           | http://localhost:4000     | Express + Socket.IO              |
| AI service    | http://localhost:8000     | FastAPI (Swagger at `/docs`)     |
| Postgres      | localhost:5432            | foresight / foresight / foresightx |

On first boot the API container runs `prisma db push` (schema sync) and seeds:
- 10 categories
- 8 sample markets across categories
- 1 admin user (`admin@foresightx.local` / `admin1234`)
- 4 demo users (`alice|rohan|neha|kabir@demo.local` / `demo1234`)

Open <http://localhost:3000> and sign in.

> **Dev OTP**: with `OTP_TRANSPORT=console` the OTP is printed to the API container's stdout
> (`docker compose logs -f api`). Switch `OTP_TRANSPORT=smtp` and supply `SMTP_*` to send real
> email.

---

## Running locally without Docker

### API
```bash
cd apps/api
npm install
cp ../../.env.example .env
# point DATABASE_URL at a local postgres, then:
npx prisma db push
npx tsx prisma/seed.ts
npm run dev
```

### AI
```bash
cd apps/ai
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Web
```bash
cd apps/web
npm install
NEXT_PUBLIC_API_URL=http://localhost:4000 \
  NEXT_PUBLIC_SOCKET_URL=http://localhost:4000 \
  NEXT_PUBLIC_AI_URL=http://localhost:8000 \
  npm run dev
```

---

## API surface (selected)

```
POST   /api/auth/signup
POST   /api/auth/login
POST   /api/auth/otp/request
POST   /api/auth/otp/verify
GET    /api/auth/me
PATCH  /api/auth/profile

GET    /api/markets/categories
GET    /api/markets/trending
GET    /api/markets?status=ACTIVE&category=&search=&sort=trending
POST   /api/markets                       # propose (PENDING)
GET    /api/markets/:id                   # market + ticks + AI insights + your position
POST   /api/markets/:id/comments
POST   /api/markets/:id/comments/:cid/react
POST   /api/markets/:id/trades            # buy / sell with AMM
POST   /api/markets/:id/trades/quote      # preview without committing
GET    /api/markets/:id/trades

GET    /api/portfolio
GET    /api/leaderboard
GET    /api/notifications
POST   /api/notifications/read-all

POST   /api/admin/markets/:id/approve
POST   /api/admin/markets/:id/reject
POST   /api/admin/markets/:id/feature
POST   /api/admin/markets/:id/resolve
GET    /api/admin/markets/pending
POST   /api/admin/users/:id/ban
GET    /api/admin/analytics

GET    /api/analytics/overview
GET    /api/analytics/heatmap
GET    /api/analytics/trends

POST   /api/ai/summarize-market           # proxy to ai service
POST   /api/ai/sentiment
POST   /api/ai/keywords
POST   /api/ai/probability
POST   /api/ai/speech-analysis
```

### Socket.IO events
- `market:subscribe` / `market:unsubscribe` — join / leave a market room
- `market:update` — pushed when YES/NO pool changes
- `market:trade` — pushed for every executed trade in the room
- `leaderboard:update` — pushed when a market resolves
- `notification:new` — pushed to a user's private room

---

## AMM math

Each market is a constant-product market maker over YES / NO outcome shares with reserve
`(r_y, r_n)`. Implied probability of YES is `r_n / (r_y + r_n)`.

**Buying YES with `F` Forecast Points:**
- Reserves grow: `r_y' = r_y · r_n / (r_n + F)` and `r_n' = r_n + F`.
- Shares minted: `F + (r_y · F) / (r_n + F)`.
- The trader pays `F` FP and receives YES shares whose payoff is 1 FP each if the market
  resolves YES.

**Selling YES shares back to the AMM** is solved by inverting the curve so the new pool still
preserves `x · y = k`. Quadratic formula applies — see `apps/api/src/services/amm.ts`.

Trades execute under `Serializable` transaction isolation; price ticks and trade events fire
into Socket.IO rooms after commit.

---

## Resolution

When an admin resolves a market with outcome `YES` / `NO` / `INVALID`:
1. The market status flips to `RESOLVED`.
2. Each open position is settled — winning shares pay out 1 FP each; losing shares expire.
3. Realized PnL is recorded; reputation is adjusted (+ on accurate forecasts, − otherwise).
4. Notifications are pushed to every position holder.
5. `leaderboard:update` fires globally.

Automated keyword resolution scaffolding lives in `apps/api/src/services/resolution.ts` —
extend it to ingest PIB / IMD / RBI / IPL feeds and auto-resolve when keywords match.

---

## Security

- Helmet, strict CORS allow-list, JSON body size cap, gzip-aware transports.
- Rate limits on auth, trades, and global API surface (`apps/api/src/middleware/rateLimit.ts`).
- Argon2id password hashing.
- Zod validation on every request body / query.
- JWTs HS256-signed; rotate `JWT_SECRET` to invalidate all sessions.
- Trades use Postgres `Serializable` isolation to prevent race conditions on the AMM pool.

---

## Deployment

### Web — Vercel
```bash
cd apps/web
vercel
# Project settings → environment variables:
#   NEXT_PUBLIC_API_URL=https://<your-api-host>
#   NEXT_PUBLIC_SOCKET_URL=https://<your-api-host>
#   NEXT_PUBLIC_AI_URL=https://<your-ai-host>
```

### API + AI — Railway / Render / Fly.io
- Push `apps/api` and `apps/ai` as separate services.
- Provide their environment variables (see `.env.example`).
- Point `DATABASE_URL` at a managed Postgres (Neon, Supabase, RDS, Railway PG).
- Set `CORS_ORIGIN` to your Vercel URL.

### Postgres
Any managed Postgres ≥ v14 works. The schema is sync'd via `prisma db push` on first boot;
swap to `prisma migrate deploy` once you commit a migrations folder.

---

## Roadmap (post-MVP)

- Real-time orderbook upgrade (LMSR or sigmoid pricing) for tighter spreads
- Automated resolution oracles: IMD onset bulletins, RBI MPC press releases, PIB transcripts
- Speech analysis tournament: weekly streaks, badges, and prediction streak rewards
- Public API + webhook outputs for analyst integrations
- Mobile PWA + offline queue
- Programmatic market generation from news streams
- Anti-manipulation engine (anomaly detection on trade velocity)

---

## License

Source-available under PolyForm Noncommercial 1.0.0 — see `LICENSE` once added. (Prior to
licensing, treat as proprietary; do not redistribute.)
