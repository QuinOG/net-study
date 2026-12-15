<div align="center">

# Net Study (NetQuest)

[Practice as a guest](https://netquest-quinog.vercel.app/) ? No account required. Progress stays in this browser.

[Certification roadmap and Supabase migration plan](docs/certification-sdlc.md)

**Full-stack interactive computer networking platform with 8 games, certification courses, XP progression, achievements, and leaderboards.**

![React 19](https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8.1-646CFF?style=flat-square&logo=vite&logoColor=white)
![Express 4](https://img.shields.io/badge/Express-4.22-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?style=flat-square&logo=mongodb&logoColor=white)
![License](https://img.shields.io/badge/License-BSD--4--Clause-blue?style=flat-square)

[Games and lessons](#games-and-lessons) · [Architecture](#architecture) · [Local setup](#local-setup) · [API endpoints](#api-endpoints)

</div>

---

<div align="center">
  <img src="docs/redesign/phase-0/reference-screenshots/dark/1280/dashboard.png" alt="Net Study dashboard in dark theme" width="760" />
</div>

Net Study (branded in the interface as NetQuest) teaches networking concepts through 331 lessons across A+, Network+ and Security+, 8 practice games and 7 extra labs. Players can practice offline as guests or sign in to sync XP, streaks, achievements, daily challenges, and leaderboard rankings to MongoDB.

## Games and lessons

### Interactive games (`/dashboard/<game>`)

| Game | Route | Focus |
| --- | --- | --- |
| Protocol Game | `/dashboard/protocol` | Matches common network protocols to their roles and OSI layers. |
| Port Game | `/dashboard/port` | Drills TCP and UDP port numbers for standard services. |
| Subnetting Challenge | `/dashboard/subnet` | Practices CIDR notation, subnet masks, and host ranges. |
| Tech Acronym Quiz | `/dashboard/acronym` | Tests IT and networking abbreviations. |
| Command Line Challenge | `/dashboard/command` | Practices networking CLI diagnostics and syntax. |
| Network Topology Game | `/dashboard/network-topology` | Identifies and builds network topologies. |
| Firewall Rules Game | `/dashboard/firewall-rules` | Evaluates packet filtering and firewall rule order. |
| Encryption Challenge | `/dashboard/encryption-challenge` | Covers symmetric, asymmetric, and hashing concepts. |

### Learning paths and progression

- **Network+ N10-009.** The app loads each objective from docs/curriculum/network-lessons/ using the order in docs/curriculum/network.json. After editing, run node docs/curriculum/build-reader.mjs and node docs/curriculum/check-reader.cjs to refresh and verify the standalone reader.
- **Extra labs.** Seven lesson files under `public/modules/` render with `react-markdown`, `remark-gfm`, and syntax highlighting at `/dashboard/learning/module/:moduleId/lesson/:lessonId`.
- **Guest and account modes.** `GuestUser.js` supports local play without registration. JWT authentication syncs progress to MongoDB.
- **Audio and themes.** Howler plays sound effects from `public/sounds/`, and `useTheme.js` switches between light and dark themes.

## Architecture

```mermaid
flowchart LR
  subgraph Client["React 19 + Vite 8 Frontend (:5173)"]
    Pages["Landing, Dashboard, 8 Games, Learning Paths, Stats"]
    State["UserContext + GuestUser fallback"]
    Axios["src/services/api.js"]
  end

  subgraph Backend["Express 4 API (:5000)"]
    Auth["JWT Auth + Helmet + Rate Limit"]
    Routes["/api/auth, /api/users, /api/games, /api/leaderboards"]
    Models["Mongoose Models (User, UserStats, Game, GameContent, Achievement)"]
  end

  DB["MongoDB"]

  Pages --> State
  State --> Axios
  Axios --> Auth
  Auth --> Routes
  Routes --> Models
  Models --> DB
```

## Local setup

### Prerequisites

- Node.js `>=20.19.0` for the frontend (`>=18.0.0` for the backend)
- MongoDB running locally or accessible via connection URI

### 1. Start the backend

```bash
git clone https://github.com/QuinOG/net-study.git
cd net-study/backend
npm install
cp .env.example .env
npm run dev
```

The backend runs on `http://localhost:5000` by default.

### 2. Start the frontend

In a second terminal from the repository root:

```bash
npm install
cp .env.example .env
npm start
```

Open `http://localhost:5173`. For testing across devices on a local network, run `npm run network-setup` and see [NETWORK_SETUP.md](NETWORK_SETUP.md).

## Environment variables

### Frontend (`.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000/api` | Base URL for backend API requests. |
| `VITE_ENABLE_ANALYTICS` | `false` | Toggles optional analytics hooks. |
| `VITE_DEBUG_MODE` | `false` | Enables client-side debug logging. |

### Backend (`backend/.env`)

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | Express server port. |
| `HOST` | `0.0.0.0` | Network interface to bind. |
| `MONGODB_URI` | `mongodb://localhost:27017/net-study` | MongoDB connection string. |
| `JWT_SECRET` | None | Secret used to sign JWT tokens. |
| `JWT_EXPIRES_IN` | `30d` | Token expiration window. |
| `ALLOWED_ORIGINS` | Local dev origin | Comma-separated CORS allowed origins. |
| `NODE_ENV` | `development` | Runtime environment. |
| `LOG_LEVEL` | `dev` | Morgan request logging format. |

## Scripts

| Location | Command | Action |
| --- | --- | --- |
| Root | `npm start` | Starts Vite dev server on port `5173` (`0.0.0.0`). |
| Root | `npm run build` | Builds the production frontend bundle. |
| Root | `npm test` | Runs Vitest tests (`vitest run --passWithNoTests`). |
| Root | `npm run network-setup` | Configures LAN environment values via `setup-env.js`. |
| `backend/` | `npm run dev` | Starts Express with `nodemon`. |
| `backend/` | `npm start` | Starts Express with `node src/server.js`. |
| `backend/` | `npm test` | Runs Node test runner suites (`node --test`). |

<details>
<summary>API endpoints</summary>

| Group | Endpoints |
| --- | --- |
| Health | `GET /` |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Users | `GET /api/users/:id`, `PATCH /api/users/:id`, `GET /api/users/:id/stats`, `PATCH /api/users/:id/stats`, `GET /api/users/:id/achievements`, `POST /api/users/xp` |
| Games | `GET /api/games`, `GET /api/games/:id`, `GET /api/games/:id/content`, `POST /api/games/:id/results` (plus admin `POST` and `PATCH` routes) |
| Leaderboards | `GET /api/leaderboards/global`, `GET /api/leaderboards/games/:id` |

</details>

<details>
<summary>Project structure</summary>

```text
net-study/
├── backend/src/
│   ├── config/db.js          MongoDB connection setup
│   ├── controllers/          Route handlers
│   ├── middleware/           Auth and validation middleware
│   ├── models/               User, UserStats, Game, GameContent, Achievement
│   ├── routes/               auth, users, games, leaderboards
│   └── server.js             Express entrypoint
├── public/
│   ├── avatars/              6 user avatar images
│   ├── modules/              7 Markdown lesson files
│   └── sounds/               5 audio effect files
├── src/
│   ├── components/           dashboard, foundations, games, layout, ui
│   ├── context/              UserContext.jsx
│   ├── routes/               AppRoutes.jsx
│   ├── services/             api.js
│   └── utils/                GuestUser, SoundManager, gamification, progression
└── docs/redesign/            Wireframes, design tokens, and reference screenshots
```

</details>

## License

Licensed under the [BSD-4-Clause License](LICENSE).


### Guest demo build

Run `npx vite build --mode guest` with `VITE_GUEST_DEMO=true` in `.env.guest.local`. Deploy the contents of `dist` with the client route rewrites from `vercel.json`. The guest landing page offers a direct start for subnetting and a link to the full dashboard. The default build retains account access for installations with a backend.
