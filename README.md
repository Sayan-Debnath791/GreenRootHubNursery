# 🌿 GreenRootHub — React Edition

Full-stack plant nursery with **React frontend** + **Node.js/Express backend**.

---

## Project Structure

```
greenroothub_updated/
├── client/                   ← React frontend (NEW)
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── index.js          ← React entry point
│   │   ├── App.js            ← Routes: /admin → AdminApp, else ClientApp
│   │   ├── GreenRootHub.jsx  ← Client-facing React app
│   │   └── GreenRootHubAdmin.jsx ← Admin React app
│   └── package.json
├── controllers/              ← Express controllers (unchanged)
├── routes/                   ← Express routes (unchanged)
├── config/                   ← DB, mailer, AI config (unchanged)
├── middleware/               ← Auth & upload middleware (unchanged)
├── uploads/                  ← Plant image uploads (unchanged)
├── server.js                 ← Express server — now serves React build
├── package.json
└── .env
```

---

## Setup & Run

### 1. Install backend dependencies
```bash
npm install
```

### 2. Install & build React frontend
```bash
npm run client:install   # installs React deps inside /client
npm run client:build     # builds React app into /client/build
```

Or run both in one command:
```bash
npm run setup
```

### 3. Configure environment
Edit `.env` with your values (already present from original project).

### 4. Start the server
```bash
npm start          # production
npm run dev        # development with nodemon
```

Visit:
- **Client app:** `http://localhost:3000`
- **Admin panel:** `http://localhost:3000/admin`

---

## Development (hot reload)

Install concurrently if needed, then:
```bash
npm run dev:full
```

This runs:
- Express server on port 3000 with nodemon
- React dev server on port 3001 with hot reload (proxied to backend via `"proxy": "http://localhost:3000"` in client/package.json)

Visit the client at `http://localhost:3001` and admin at `http://localhost:3001/admin` during development.

---

## How Routing Works

`client/src/App.js` checks `window.location.pathname`:
- Starts with `/admin` → renders `<AdminApp />` (GreenRootHubAdmin.jsx)
- Anything else → renders `<App />` (GreenRootHub.jsx)

The Express server serves `client/build/index.html` for ALL non-API routes (SPA fallback), so React handles all client-side navigation.

---

## API Endpoints (unchanged)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/send-otp | — | Send OTP to email |
| POST | /api/auth/verify-otp | — | Verify OTP & login |
| GET | /api/auth/profile | User | Get profile |
| POST | /api/auth/logout | — | Logout |
| GET | /api/plants | — | List plants |
| GET | /api/plants/:id | — | Single plant |
| POST | /api/plants | Admin | Add plant |
| PUT | /api/plants/:id | Admin | Update plant |
| DELETE | /api/plants/:id | Admin | Delete plant |
| POST | /api/orders | User | Create order |
| GET | /api/orders/my-orders | User | My orders |
| GET | /api/admin/stats | Admin | Dashboard stats |
| GET | /api/admin/orders | Admin | All orders |
| PUT | /api/admin/orders/:id/status | Admin | Update order status |
| DELETE | /api/admin/orders/:id | Admin | Delete order |
| GET | /api/admin/users | Admin | All users |
| DELETE | /api/admin/users/:id | Admin | Delete user |
| POST | /api/ai/chat | User | AI chat |
| POST | /api/ai/identify | User | Identify plant from image |
| POST | /api/ai/estimate | User | Estimate plant from answers |
# GreenRootHub
