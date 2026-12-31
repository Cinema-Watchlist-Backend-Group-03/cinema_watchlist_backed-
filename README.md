# Cinema Watchlist Backend

A REST API for the Cinema Watchlist application. The backend uses JavaScript (CommonJS), Node.js, Express, PostgreSQL, Prisma, JWT, and bcryptjs. The frontend is a separate project.

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL 14 or newer
- Postman (optional, for manual API requests)

## 1. Install the project

Open PowerShell in the `backend` directory:

```powershell
npm install
Copy-Item .env.example .env
```

If your terminal is already in the repository root, first run `cd backend`.

## 2. Configure environment variables

Edit `backend/.env` and set the PostgreSQL connection string and a private JWT secret:

```dotenv
NODE_ENV=development
PORT=5000
DATABASE_URL="postgresql://postgres:chantrea9933!%40%23123@localhost:5432/cinema_watchlist"
JWT_SECRET=replace_with_a_random_secret_of_at_least_32_characters
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
```

Replace `your_password` with the password for your PostgreSQL user. URL-encode special characters in the username or password. Keep `.env` private; it is ignored by Git.

To generate a random secret, run this in PowerShell and copy the output into `JWT_SECRET`:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Create the database if it does not exist:

```sql
CREATE DATABASE cinema_watchlist;
```

## 3. Set up Prisma and the database

From the `backend` directory, run:

```powershell
npm run db:generate
npx prisma migrate deploy
npm run db:seed
```

`db:generate` creates the CommonJS Prisma Client. `migrate deploy` applies migrations. `db:seed` inserts sample movies, genres, and showtimes; it can be run repeatedly without duplicating those records.

The repository includes an initial schema migration and later additive migrations. The current development database has been baselined, so later migrations can be deployed without resetting its existing data. If you point this project at another non-empty database that has no Prisma migration history, do not run `prisma migrate reset`; baseline that database before applying migrations.

### Optional demo admin and cinema owner accounts

The seed script creates privileged demo accounts only when you configure credentials in `.env`:

```dotenv
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=choose-a-unique-password-at-least-12-chars
SEED_CINEMA_OWNER_EMAIL=owner@example.com
SEED_CINEMA_OWNER_PASSWORD=choose-another-unique-password
```

Run `npm run db:seed` after setting these variables. The script hashes the passwords before saving them. Do not use these example values as real credentials.

## 4. Start the API

```powershell
npm start
```

## Admin notifications

The admin workspace can read and update notifications through these authenticated endpoints:

- `GET /api/admin/notifications?limit=20` returns the current administrator's recent notifications and unread count.
- `PATCH /api/admin/notifications/:notificationId/read` marks one notification as read.
- `PATCH /api/admin/notifications/read-all` marks all notifications as read.

Customer sign-ins and completed bookings create notifications for administrator accounts. Notification records use the existing `notifications` table and do not include customer passwords or phone numbers.

The server listens at `http://localhost:5000`. For development with automatic restart:

```powershell
npm run dev
```

Check that the API and database are available:

```text
GET http://localhost:5000/api/health
```

A healthy response has HTTP `200` and `data.database` set to `connected`. If PostgreSQL is unavailable, the endpoint returns HTTP `503`.

## 5. Run tests

```powershell
npm test
```

The test suite includes HTTP tests and PostgreSQL integration tests. Integration tests create temporary records and clean them up. Set `DATABASE_URL` before running the suite so the database tests are enabled.

## Authentication and user access

Register or log in through `/api/auth/register` and `/api/auth/login`. Login returns a JWT in `data.token`. Send it on protected requests as:

```http
Authorization: Bearer <token>
```

`GET /api/users` and user administration routes require an Admin token. Opening that URL directly in a browser does not send a Bearer token and therefore returns `401`. Use Postman or another HTTP client and add the token. Regular users can read or update their own profile at `/api/users/me`.

## Main API areas

- Health and authentication: `/api/health`, `/api/auth/*`
- User management: `/api/users/*`
- Movies and genres: `/api/movies/*`, `/api/genres/*`; `/api/movie` is also supported as a movie route alias
- Showtimes and seats: `/api/showtimes/*`, `/api/showtimes/:showtimeId/seats/*`
- Bookings and tickets: `/api/bookings/*`, `/api/tickets/*`
- Watchlists, ratings, reviews, and comments: `/api/watchlist/*`, `/api/movies/:movieId/ratings`, `/api/movies/:movieId/reviews`, `/api/movies/:movieId/comments`
- Feedback and resale: `/api/feedback/*`, `/api/resales/*`

See [docs/API.md](docs/API.md) for the complete endpoint table, request examples, permissions, and Postman workflow.

## Project structure

```text
backend/
├── prisma/
│   ├── migrations/
│   ├── schema.prisma
│   └── seed.js
├── src/
│   ├── config/       # Environment and Prisma client
│   ├── controllers/  # HTTP request and response handling
│   ├── middleware/   # Authentication, roles, validation, errors
│   ├── routes/       # REST endpoint definitions
│   ├── services/     # Business rules and Prisma queries
│   ├── validators/   # Request validation rules
│   ├── utils/        # Shared response and error helpers
│   ├── app.js
│   └── server.js
├── tests/
├── .env.example
└── package.json
```

## Database tables

The Prisma schema contains 16 models: `users`, `movies`, `genres`, `movie_genres`, `showtimes`, `seats`, `bookings`, `booking_seats`, `tickets`, `watchlists`, `ratings`, `comments`, `reviews`, `feedback`, `resales`, and `resale_transactions`.

Booking and resale purchase use a clearly labeled simulated payment flow for school demonstrations. No real payment provider is connected, and these responses do not confirm a real payment.

