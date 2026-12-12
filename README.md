# Stubby: Event Ticket Booking System (MERN)

Full-stack event booking app. Users browse, search and book tickets; admins manage events and seats.

**Stack:** MongoDB + Mongoose, Express (Node.js), React (Vite), Tailwind CSS, JWT auth, Jest + Supertest.

## Run locally

Prerequisites: Node 18+, a running MongoDB (local or Atlas).

```bash
# Backend
cd server
cp .env.example .env      # set MONGO_URI, JWT_SECRET, ADMIN_CODE
npm install
npm run seed              # optional: demo admin (admin@example.com / admin123) + 4 events
npm run dev               # http://localhost:5000

# Frontend (new terminal)
cd client
npm install
npm run dev               # http://localhost:5173 (proxies /api to :5000)
```

To become an admin, register with the `ADMIN_CODE` from your `.env`, or use the seeded admin.

## API

| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | public |
| POST | /api/events | admin |
| GET | /api/events, /api/events/search | user |
| PUT / DELETE | /api/events/:id | admin |
| POST | /api/events/:id/book `{ "tickets": 2 }` | user |
| POST | /api/events/:id/add-seats `{ "seats": 50 }` | admin |
| GET | /api/bookings/me | user |
| POST | /api/bookings/:id/cancel | booking owner |

Search query params: `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice`.

## Business rules implemented

- Event codes are unique (case-insensitive); duplicates on create or update return `409`.
- Tickets must be a whole number >= 1 and <= seats available; otherwise `400` and seats stay unchanged.
- Past events cannot be booked. Seats are decremented atomically, so concurrent requests cannot oversell.
- Bookings store user, event, tickets, total (price at booking time x tickets), booking time and status.
- Only the owner can cancel, only before the event starts, never twice. Cancelling returns the seats.

## Tests

```bash
cd server && npm test
```

Uses `mongodb-memory-server` (downloads a MongoDB binary on first run). Paste your results below.

### Test report
_Paste the output of `npm test` here, including the coverage table._

## Screenshots
_Add screenshots of login, events, booking modal, My Bookings and admin pages._

## My AI Usage
_Fill this in honestly before submitting. Include:_
- **Tools used:** e.g. Claude
- **How I used them:** e.g. scaffolding the Express/React project, drafting tests, UI styling
- **Reflection:** what worked, what you changed or fixed yourself, what you learned

Chat history is in `prompts/`.
