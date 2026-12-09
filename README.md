# NetQuest

[![BSD4 License](https://img.shields.io/badge/License-BSD4-blue.svg)](https://spdx.org/licenses/BSD-4-Clause)
[![React](https://img.shields.io/badge/React-19.2.8-blue.svg)](https://react.dev/)

NetQuest is an interactive networking education web app with eight practice games, structured learning paths, XP progression, and an optional Express and MongoDB backend for persistent accounts and leaderboards.

## Features

- Eight interactive networking games covering services, protocols, addressing, terminology, operations, architecture, and security
- Structured learning paths with markdown lessons
- Guest mode with local progress storage in the browser
- Optional backend API for user accounts, synced stats, achievements, and leaderboards
- Light, dark, and system theme modes

## Games

1. **Port Number Game**: Match common networking ports with their services.
2. **Protocol Matcher**: Connect networking protocols with their core functions.
3. **Subnetting Challenge**: Calculate network ranges, subnet masks, and broadcast addresses.
4. **Tech Acronym Quiz**: Practice common IT and networking acronyms.
5. **Command Line Challenge**: Practice essential networking commands across systems and devices.
6. **Network Topology**: Build and analyze common network arrangements.
7. **Firewall Rules**: Configure access control rules for traffic scenarios.
8. **Encryption Challenge**: Identify and work with common cryptographic methods.

## Getting started

### Prerequisites

- Node.js 20.19.0 or higher (Node 22 recommended)
- npm 10.0.0 or higher
- MongoDB (required only for full-stack mode with persistent accounts)

### Guest-only frontend startup

Run the frontend locally in guest mode without starting the backend or MongoDB:

```bash
npm install && npm start
```

Vite starts the dev server on `http://localhost:5173`. Set `VITE_HOST=0.0.0.0` if you want to expose the dev server on your local network.

### Full-stack setup

To enable user registration, login, and server-side leaderboards, run both the backend and frontend.

1. Configure and start the backend from `backend/`:

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with your `MONGODB_URI`, `JWT_SECRET`, and `ALLOWED_ORIGINS` (for example `http://localhost:5173`), then start the API server:

```bash
npm start
```

Use `npm run dev` inside `backend/` to run the API with `nodemon` during development. By default the backend listens on `http://localhost:5000`.

2. Configure and start the frontend from the repository root:

```bash
cp .env.example .env
npm install && npm start
```

`VITE_API_URL` in `.env` defaults to `http://localhost:5000/api`.

## Scripts

Run from the repository root:

- `npm start`: Start the Vite development server.
- `npm test`: Run the frontend test suite with Vitest.
- `npm run build`: Build the production bundle into `dist/`.
- `npm run network-setup`: Configure `.env` for local network access.

Run from `backend/`:

- `npm start`: Start the Express server.
- `npm run dev`: Start the Express server with `nodemon`.
- `npm test`: Run backend tests with `node --test`.

## Built with

- React 19 and Vite
- Express and Mongoose (optional backend)
- Vitest and Testing Library

## Contributing

1. Fork the repository.
2. Create a feature branch (`git checkout -b feature/your-feature`).
3. Commit your changes and push the branch.
4. Open a pull request against `main`.

## License

This project is licensed under the BSD 4-Clause License. See [LICENSE](LICENSE) for details.
