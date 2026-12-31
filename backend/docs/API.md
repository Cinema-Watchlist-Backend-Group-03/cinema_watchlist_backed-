# API Reference and Postman

## Base URL and response format

Base URL: `http://localhost:5000`

Private routes require the `Authorization: Bearer <token>` header. Admin routes require a user whose database role is `admin`. Showtime and seat administration also allow the `cinema_owner` role.

Successful responses contain `success`, `message`, and `data`. Error responses contain `success: false` and `message`; validation errors may also contain an `errors` array.

## Health and authentication

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| GET | `/api/health` | None | Checks the API and PostgreSQL connection |
| POST | `/api/auth/register` | None | `{"full_name":"Demo User","email":"demo@example.com","password":"StrongPassword123"}` |
| POST | `/api/auth/login` | None | `{"email":"demo@example.com","password":"StrongPassword123"}`; save `data.token` |
| GET | `/api/auth/me` | User | Returns the current user without a password hash |

Health returns HTTP `200` with `data.status = "ok"` and `data.database = "connected"`. If PostgreSQL is unavailable, it returns HTTP `503`.

## Admin dashboard

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| GET | `/api/admin/summary` | Admin | Aggregated booking, ticket, movie, rating, and user counts for the dashboard; booking value is simulated and is not collected revenue |
| GET | `/api/admin/notifications?limit=20` | Admin | Recent notifications for the current administrator and unread count |
| PATCH | `/api/admin/notifications/:notificationId/read` | Admin | Marks one notification as read |
| PATCH | `/api/admin/notifications/read-all` | Admin | Marks all current administrator notifications as read |

The summary is read-only. Branch comparisons are omitted because the current database schema does not store cinema locations. Customer sign-ins and created bookings add notifications to each administrator's inbox. Notification messages exclude passwords and phone numbers.

## Users

User list and administration require an Admin token. Regular users can read and edit their own profile. Password hashes are never returned.

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| GET | `/api/users?search=&role=&page=1&limit=20` | Admin | Optional search and pagination filters |
| POST | `/api/users` | Admin | `{"full_name":"Demo User","email":"demo@example.com","password":"StrongPassword123","role":"user"}` |
| GET | `/api/users/me` | User | Current user's profile |
| PATCH | `/api/users/me` | User | `{"full_name":"New Name"}` or `{"email":"new@example.com"}` |
| GET | `/api/users/:id` | Admin | User profile without password hash |
| PATCH | `/api/users/:id` | Admin | Update `full_name`, `email`, `password`, or `role` |
| DELETE | `/api/users/:id` | Admin | Deletes a user; an admin cannot delete their own account here |

## Movies and genres

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| GET | `/api/movies?search=inception&genre=Science%20Fiction&page=1&limit=20` | None | Search and filter; all query values are optional. `/api/movie` is also supported as an alias. |
| GET | `/api/movies/:id` | None | Movie details, genres, and showtimes |
| POST | `/api/movies` | Admin | `{"title":"Example Movie","description":"...","genre_ids":[1],"duration":110,"release_date":"2026-12-23","poster_url":"https://example.test/poster.jpg"}` |
| PATCH | `/api/movies/:id` | Admin | Send only the fields to update |
| DELETE | `/api/movies/:id` | Admin | Deletes a movie |
| GET | `/api/genres` | None | Lists genres |
| POST | `/api/genres` | Admin | `{"name":"Science Fiction"}` |
| PATCH | `/api/genres/:id` | Admin | `{"name":"Drama"}` |
| DELETE | `/api/genres/:id` | Admin | Deletes a genre and its movie links |

## Showtimes and seats

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| GET | `/api/showtimes?movie_id=1&from=2026-12-24` | None | Optional filters |
| GET | `/api/showtimes/:id` | None | Showtime, movie, and seats |
| POST | `/api/showtimes` | Admin/Owner | `{"movie_id":1,"show_date":"2026-12-24","start_time":"18:30","ticket_price":250,"seat_numbers":["A1","A2"]}` |
| PATCH | `/api/showtimes/:id` | Admin/Owner | Send only the fields to update |
| DELETE | `/api/showtimes/:id` | Admin/Owner | Deletes a showtime when related records allow it |
| GET | `/api/showtimes/:showtimeId/seats` | None | Lists seats and availability |
| PATCH | `/api/showtimes/:showtimeId/seats/:seatId` | Admin/Owner | `{"is_available":false}` |

## Bookings and tickets

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| POST | `/api/bookings` | User | `{"showtime_id":1,"seat_ids":[1,2],"customer_name":"Demo User","phone":"012345678"}` |
| GET | `/api/bookings/mine` | User | Current user's booking history |
| GET | `/api/bookings/:id` | Owner | Only the booking owner can view it |
| PATCH | `/api/bookings/:id/cancel` | Owner | Cancels the booking and releases seats |
| GET | `/api/tickets/mine` | User | Current user's tickets |
| GET | `/api/tickets/:id` | Owner | Ticket details with ownership check |
| PATCH | `/api/tickets/:id/status` | Admin/Owner | `{"ticket_status":"used"}` |

The server calculates booking totals from the database ticket price. Booking uses a **demo simulated payment**; it does not process or confirm a real payment.

## Watchlists, ratings, reviews, and comments

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| GET | `/api/watchlist` | User | Current user's watchlist |
| POST | `/api/watchlist/:movieId` | User | Adds a movie; duplicate returns `409` |
| DELETE | `/api/watchlist/:movieId` | User | Removes a movie |
| GET | `/api/movies/:movieId/ratings` | None | Ratings and average |
| POST | `/api/movies/:movieId/ratings` | User | `{"rating":5}`; integer from 1 to 5 |
| PUT | `/api/movies/:movieId/ratings` | User | Updates the current user's rating |
| GET | `/api/ratings/mine` | User | Current user's ratings |
| GET | `/api/movies/:movieId/reviews` | None | Reviews for a movie |
| POST | `/api/movies/:movieId/reviews` | User | `{"review_title":"Good film","review_text":"My review..."}` |
| PATCH | `/api/reviews/:reviewId` | Owner | Updates the current user's review |
| DELETE | `/api/reviews/:reviewId` | Owner | Deletes the current user's review |
| GET | `/api/movies/:movieId/comments` | None | Comments for a movie |
| POST | `/api/movies/:movieId/comments` | User | `{"comment_text":"My comment"}` |
| PATCH | `/api/comments/:commentId` | Owner | Updates the current user's comment |
| DELETE | `/api/comments/:commentId` | Owner | Deletes the current user's comment |

## Feedback and resale

| Method | Endpoint | Auth | Request |
|---|---|---|---|
| POST | `/api/feedback` | User | `{"subject":"Suggestion","message":"Feedback text"}` |
| GET | `/api/feedback/mine` | User | Current user's feedback |
| GET | `/api/feedback` | Admin | Lists all feedback |
| GET | `/api/feedback/:id` | Admin | Feedback details |
| DELETE | `/api/feedback/:id` | Admin | Deletes feedback |
| GET | `/api/resales` | None | Available listings |
| GET | `/api/resales/:id` | None | Resale details |
| POST | `/api/resales` | Ticket owner | `{"ticket_id":1,"resale_price":300}` |
| GET | `/api/resales/mine` | User | Current user's listings |
| PATCH | `/api/resales/:id/cancel` | Seller | Cancels the seller's available listing |
| POST | `/api/resales/:id/purchase` | User | `{"phone":"012345678"}` |
| GET | `/api/resales/transactions/mine` | Buyer/Seller | Current user's transactions |

Resale purchase also uses a simulated payment. The commission is 5% of the resale price; the seller receives 95%.

## Testing with Postman

1. Start the API with `npm start`. Create a Postman environment variable `baseUrl` with value `http://localhost:5000`.
2. Send `GET {{baseUrl}}/api/health`. Expect HTTP `200`, `data.status` = `ok`, and `data.database` = `connected`.
3. Send `POST {{baseUrl}}/api/auth/register`, then `POST {{baseUrl}}/api/auth/login`. Save `data.token` as the Postman environment variable `token`.
4. For private requests, select **Authorization → Bearer Token** and enter `{{token}}`. For admin requests, log in using the admin credentials configured by `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`.
5. Test in this order: movies and genres; showtimes and seats; bookings and tickets; watchlist, ratings, reviews, and comments; feedback; resale.
6. Check validation (`400`), duplicate actions (`409`), missing authentication (`401`), and missing role or ownership (`403` or `404`).
