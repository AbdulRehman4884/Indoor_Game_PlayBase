# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Indoor Games Booking Platform — a full-stack web application for booking indoor sports venues in Pakistan.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (artifacts/indoor-games)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: JWT (jsonwebtoken + bcryptjs)
- **State**: Zustand (frontend)
- **UI**: Tailwind CSS, Lucide React, Framer Motion, Recharts, React QR Code

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server
│   └── indoor-games/       # React + Vite frontend
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/
│   └── src/seed.ts         # DB seed script
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Database Schema

- `users` — User accounts (player, venue_manager, admin roles; en/ur language)
- `sports` — Sport categories (Cricket, Football, Badminton, etc.) with Urdu names
- `venues` — Venue listings with sports, amenities, pricing, hours
- `bookings` — Booking records with status, payment, QR code for check-in

## API Routes (`/api`)

- `POST /auth/register` — Register user
- `POST /auth/login` — Login user
- `GET /auth/me` — Get current user (requires auth)
- `PATCH /auth/me` — Update profile (requires auth)
- `GET /sports` — List sports
- `GET /venues` — Search/list venues (filter by sport, city, date)
- `POST /venues` — Create venue (admin/manager only)
- `GET /venues/:id` — Venue details
- `PUT /venues/:id` — Update venue
- `DELETE /venues/:id` — Delete venue
- `GET /venues/:id/availability` — Time slot availability for a date
- `GET /bookings` — My bookings (requires auth)
- `POST /bookings` — Create booking (requires auth)
- `GET /bookings/:id` — Booking details
- `PATCH /bookings/:id` — Cancel booking
- `POST /bookings/:id/checkin` — Check in with QR code
- `POST /payments/initiate` — Initiate payment
- `POST /payments/confirm` — Confirm payment
- `GET /admin/stats` — Admin dashboard stats
- `GET /admin/bookings` — All bookings (admin)
- `GET /admin/users` — All users (admin)

## Frontend Pages

- `/` — Landing page with hero search, featured venues, sports categories
- `/login` — Login page
- `/register` — Registration page
- `/venues` — Search & discovery with filters
- `/venues/:id` — Venue detail with time slot picker
- `/booking` — Booking confirmation flow
- `/payment` — Payment processing
- `/my-bookings` — User's booking history
- `/check-in` — Check-in with QR code
- `/profile` — User profile with English/Urdu toggle
- `/admin` — Admin dashboard (stats, charts, recent bookings)
- `/admin/venues` — Venue management CRUD
- `/admin/users` — User management

## Test Accounts (seeded)

- Admin:   `admin@indoorgames.pk` / `admin123`
- Player:  `ali@example.com` / `player123`
- Manager: `sarah@example.com` / `player123`

## Dev Commands

- `pnpm --filter @workspace/api-server run dev` — API server
- `pnpm --filter @workspace/indoor-games run dev` — Frontend
- `pnpm --filter @workspace/api-spec run codegen` — Regenerate API types
- `pnpm --filter @workspace/db run push` — Push DB schema
- `pnpm --filter @workspace/scripts run seed` — Seed demo data
