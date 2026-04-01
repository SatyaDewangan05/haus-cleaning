# 🏠 Haus Cleaning

A mobile-friendly house cleaning rotation tracker built with Next.js (App Router), TypeScript, Tailwind CSS, and SQLite via Prisma.

## Features

- **Monthly rotation**: Automatically assigns 3 people across 3 areas (Bathroom, Kitchen, Common Area) each month using a round-robin rotation
- **Completion tracking**: Toggle each area as done with a single tap
- **Notes**: Add short notes to each area assignment
- **Progress bar**: Visual indicator of monthly completion
- **PIN auth**: Secure 4-digit PIN login with httpOnly session cookie
- **Rate limiting**: Max 5 login attempts per IP per 15 minutes

## Quick Start

### 1. Clone and install

```bash
git clone <repo-url>
cd haus-cleaning
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="file:./dev.db"
PIN_HASH="..."          # See below
SESSION_SECRET="..."    # Long random string
PEOPLE_NAMES="Alice,Bob,Charlie"  # Optional, defaults to Person A/B/C
```

### 3. Generate a PIN hash

```bash
node -e "const b=require('bcryptjs');console.log(b.hashSync('YOUR_PIN',10))"
```

Copy the output hash into `PIN_HASH` in your `.env`.

### 4. Set up the database

```bash
npx prisma migrate dev
```

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and log in with your PIN.

## Rotation Logic

For month index `m` (= `year * 12 + month`), area `i` is assigned to `people[(i + m) % 3]`.

People and areas are fixed in order:
- Areas: Bathroom, Kitchen, Common Area
- People: configured via `PEOPLE_NAMES` env var

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | SQLite file path, e.g. `file:./dev.db` | Yes |
| `PIN_HASH` | bcrypt hash of the 4-digit PIN | Yes |
| `SESSION_SECRET` | Secret for signing session tokens | Yes |
| `PEOPLE_NAMES` | Comma-separated list of 3 names | No (defaults to Person A/B/C) |

## Production Build

```bash
npm run build
npm start
```

## Tech Stack

- [Next.js 16](https://nextjs.org/) (App Router)
- [TypeScript](https://www.typescriptlang.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Prisma ORM](https://www.prisma.io/) with SQLite
- [bcryptjs](https://www.npmjs.com/package/bcryptjs) for PIN hashing
