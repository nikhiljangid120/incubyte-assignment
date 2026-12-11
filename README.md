# StagePass: Event Ticket Booking System (Incubyte TDD Kata)

A full-stack **Event Ticket Booking System** built with **NestJS**, **TypeORM**, **PostgreSQL**, **React**, **TypeScript**, and **Tailwind CSS**, developed following strict **Test-Driven Development (Red-Green-Refactor)**, SOLID design principles, and transactional concurrency safety.

---

## Tech Stack

- **Backend:** NestJS 11, TypeScript, TypeORM, PostgreSQL 16, Passport JWT, `bcrypt`, `class-validator`
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Axios, Lucide Icons
- **Testing:** Vitest + SWC (Backend unit tests), Vitest + React Testing Library + jsdom (Frontend component tests)
- **CI/CD & Infra:** Docker Compose (PostgreSQL 16), GitHub Actions (`.github/workflows/ci.yml`)

---

## Key Features & Business Rules

1. **Authentication & RBAC**
   - `POST /api/auth/register` & `POST /api/auth/login` with `bcrypt` password hashing and JWT bearer tokens.
   - Role-based guards (`user` and `admin`) protecting Admin-only operations.
2. **Events Management & Search**
   - Unique `eventCode` enforcement across creation and updates.
   - Upcoming events listing (`GET /api/events`) and multi-filter search (`GET /api/events/search`) by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice`.
   - Admin CRUD (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`).
3. **Transactional Ticket Booking & Cancellation**
   - `POST /api/events/:id/book` runs inside a TypeORM transaction with a `pessimistic_write` row lock to prevent overselling under concurrent requests.
   - Enforces whole-number ticket count `>= 1`, `<= seatsAvailable`, and blocks booking past events.
   - `POST /api/events/:id/add-seats` (Admin only) atomically increments available seats.
   - `GET /api/bookings/me` lists user bookings with event details and total price snapshot.
   - `POST /api/bookings/:id/cancel` verifies booking ownership, prevents double cancellation, blocks cancellation after the event starts, and restores seats atomically.

---

## Local Setup & Running

### 1. Start PostgreSQL (via Docker Compose)
```bash
docker compose up -d
```

### 2. Backend (`http://localhost:3000/api`)
```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

### 3. Frontend (`http://localhost:5173`)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

---

## Screenshots

### Events Dashboard (Admin & User Side-by-Side + Sold Out Guard)
![Events Dashboard and Sold Out Guard](docs/screenshots/events-soldout.jpg)

### Overbooking Validation Guard
![Overbooking Guard](docs/screenshots/overbooking-guard.jpg)

### My Bookings & Seat Restoration on Cancellation
![My Bookings and Cancellation](docs/screenshots/bookings-cancellation.jpg)

---

## Test Report

Run tests locally:
```bash
# Backend (24 tests across 4 suites)
cd backend && npm test

# Frontend (1 component suite)
cd frontend && npm test
```

Latest verified results:
- **Backend:** 4 test files passed, **24/24 tests passed** (`app.controller.spec.ts`, `auth.service.spec.ts`, `events.service.spec.ts`, `bookings.service.spec.ts`).
- **Frontend:** 1 test file passed, **1/1 test passed** (`EventsDashboard.test.tsx`).

---

## My AI Usage

### AI Tools Used
- **Antigravity (Google DeepMind coding assistant)**

### How I Used AI
- **Architecture & Scaffolding:** Used Antigravity to scaffold the NestJS + TypeORM + PostgreSQL backend, Docker Compose setup, and React + Tailwind CSS frontend structure.
- **TDD Workflow (Red-Green-Refactor):** Directed the assistant to write failing unit tests first for Auth, Events, and Bookings (`test(...)` commits), then implement the service/controller logic (`feat(...)` commits), and refactor shared code like `numericTransformer` (`refactor(...)` commits).
- **Debugging & Config:** Used AI assistance to resolve Jest ESM compatibility with `@nestjs/typeorm` v11 by migrating backend tests to Vitest with `unplugin-swc` so TypeScript decorator metadata works cleanly.
- **Verification:** Reviewed all generated TypeORM transaction locks, validation DTOs, and component behaviors, and verified builds and test suites after each stage.

### Reflection
Using AI in a strict Red-Green-Refactor loop kept the architecture modular and forced every business rule (atomic seat locking, duplicate `eventCode` rejection, cancellation guards) to be backed by unit tests before implementation. Raw, unedited conversation logs are included in the `prompts/` directory.
