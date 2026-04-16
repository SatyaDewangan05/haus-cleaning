# 🏠 Haus Cleaning

A mobile-friendly monthly house cleaning rotation tracker built with Next.js (App Router), TypeScript, Tailwind CSS, and SQLite via Prisma.

## Features

- **Monthly rotation** – Automatically assigns 3 people across Bathroom, Kitchen, Common Area using a round-robin rotation
- **Per-user PIN login** – Each person has their own 4-digit PIN (defaults: Person A=1111, Person B=2222, Person C=3333)
- **Your assignment highlighted** – Your card is highlighted with a ring after login
- **Completion tracking** – Toggle each area as done with a single tap
- **Notes** – Add short notes to each area assignment
- **Progress bar** – Visual indicator of monthly completion
- **6-month history** – The app keeps the last 6 months of data; older months are pruned automatically
- **Download schedule** – One-click CSV download of all stored months (up to 6)
- **Rate limiting** – Max 5 failed login attempts per IP per 15 minutes

---

## Quick Start (Local)

### 1. Clone and install
```bash
git clone https://github.com/SatyaDewangan05/haus-cleaning
cd haus-cleaning
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```

Edit `.env` and set:
- `SESSION_SECRET` – any long random string
- `PEOPLE_NAMES` – comma-separated names of the 3 people (e.g. `Alice,Bob,Charlie`)
- `PIN_HASH_A` / `PIN_HASH_B` / `PIN_HASH_C` – bcrypt hashes of each person's PIN

**Default PINs** (already set in `.env.example` for quick start):
| Person | Default PIN |
|--------|-------------|
| Person A | `1111` |
| Person B | `2222` |
| Person C | `3333` |

### 3. Change PINs (recommended)
Generate a bcrypt hash for any 4-digit PIN:
```bash
node -e "const b=require('bcryptjs');console.log(b.hashSync('YOUR_PIN',10))"
```
Put the output in `PIN_HASH_A`, `PIN_HASH_B`, or `PIN_HASH_C` in your `.env`.

### 4. Set up the database
```bash
npx prisma migrate dev
```

### 5. Run the app
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000), select your name, and enter your PIN.

---

## Deploy with Docker (recommended for self-hosting)

```bash
# Copy and configure env file
cp .env.example .env
# Edit .env with your SESSION_SECRET and optional custom PINs

# Start
docker compose up -d
```

The app runs on port 3000. SQLite data is persisted in a named Docker volume (`db_data`).

---

## Deploy to a VPS / Server

```bash
npm install
npm run build
npx prisma migrate deploy
npm start
```

Set environment variables from `.env.example` in your server environment.

---

## Rotation Logic

For month index `m` (= `year × 12 + month`), area `i` is assigned to `people[(i + m) % 3]`.

Areas: `Bathroom`, `Kitchen`, `Common Area`  
People: configured via `PEOPLE_NAMES` env var (defaults to `Person A`, `Person B`, `Person C`)

---

## 6-Month Retention

The database automatically keeps the last **6 months** of data. When a new month is created (on first visit), the oldest month is deleted if there are more than 6 stored.

Use the **Download Schedule** button on the main page to export all stored months as a CSV file.

---

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | SQLite file path, e.g. `file:./dev.db` | Yes |
| `PIN_HASH_A` | bcrypt hash of Person A's 4-digit PIN | Yes |
| `PIN_HASH_B` | bcrypt hash of Person B's 4-digit PIN | Yes |
| `PIN_HASH_C` | bcrypt hash of Person C's 4-digit PIN | Yes |
| `SESSION_SECRET` | Secret for signing session tokens | Yes |
| `PEOPLE_NAMES` | Comma-separated names for the 3 people | No (defaults to Person A/B/C) |

---

## Tech Stack

- [Next.js 16](https://nextjs.org/) (App Router)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Prisma ORM](https://www.prisma.io/) with SQLite
- [bcryptjs](https://www.npmjs.com/package/bcryptjs) for PIN hashing
- Docker / docker-compose for deployment

