
-- =============================================
-- CINEMA WATCHLIST DATABASE SCHEMA
-- PostgreSQL
-- =============================================


-- =============================================
-- 1. USERS TABLE
-- =============================================

CREATE TABLE users (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


-- =============================================
-- 2. MOVIES TABLE
-- =============================================

CREATE TABLE movies (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    genre VARCHAR(100),
    duration INTEGER,
    poster_url TEXT,
    release_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


-- =============================================
-- 3. SHOWTIMES TABLE
-- =============================================

CREATE TABLE showtimes (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    movie_id INTEGER NOT NULL,
    show_date DATE NOT NULL,
    start_time TIME NOT NULL,
    ticket_price NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_showtimes_movie
        FOREIGN KEY (movie_id)
        REFERENCES movies(id)
        ON DELETE CASCADE
);


-- =============================================
-- 4. SEATS TABLE
-- =============================================

CREATE TABLE seats (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    showtime_id INTEGER NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_seats_showtime
        FOREIGN KEY (showtime_id)
        REFERENCES showtimes(id)
        ON DELETE CASCADE,

    CONSTRAINT unique_seat_per_showtime
        UNIQUE (showtime_id, seat_number)
);


-- =============================================
-- 5. BOOKINGS TABLE
-- =============================================

CREATE TABLE bookings (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL,
    showtime_id INTEGER NOT NULL,
    booking_code VARCHAR(30) NOT NULL UNIQUE,
    customer_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    booking_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_bookings_user
        FOREIGN KEY (user_id)
        REFERENCES users(id),

    CONSTRAINT fk_bookings_showtime
        FOREIGN KEY (showtime_id)
        REFERENCES showtimes(id)
);


-- =============================================
-- 6. BOOKING_SEATS TABLE
-- =============================================

CREATE TABLE booking_seats (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id INTEGER NOT NULL,
    seat_id INTEGER NOT NULL,

    CONSTRAINT fk_booking_seats_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_booking_seats_seat
        FOREIGN KEY (seat_id)
        REFERENCES seats(id),

    CONSTRAINT unique_booking_seat
        UNIQUE (booking_id, seat_id)
);


-- =============================================
-- 7. WATCHLISTS TABLE
-- =============================================

CREATE TABLE watchlists (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL,
    movie_id INTEGER NOT NULL,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_watchlists_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_watchlists_movie
        FOREIGN KEY (movie_id)
        REFERENCES movies(id)
        ON DELETE CASCADE,

    CONSTRAINT unique_user_movie
        UNIQUE (user_id, movie_id)
);


-- =============================================
-- 8. RATINGS TABLE
-- =============================================

CREATE TABLE ratings (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL,
    movie_id INTEGER NOT NULL,
    rating INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ratings_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_ratings_movie
        FOREIGN KEY (movie_id)
        REFERENCES movies(id)
        ON DELETE CASCADE,

    CONSTRAINT check_rating_range
        CHECK (rating >= 1 AND rating <= 5),

    CONSTRAINT unique_user_movie_rating
        UNIQUE (user_id, movie_id)
);


-- =============================================
-- 9. COMMENTS TABLE
-- =============================================

CREATE TABLE comments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL,
    movie_id INTEGER NOT NULL,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_comments_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comments_movie
        FOREIGN KEY (movie_id)
        REFERENCES movies(id)
        ON DELETE CASCADE
);


-- =============================================
-- 10. REVIEWS TABLE
-- =============================================

CREATE TABLE reviews (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL,
    movie_id INTEGER NOT NULL,
    review_title VARCHAR(200),
    review_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_reviews_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_reviews_movie
        FOREIGN KEY (movie_id)
        REFERENCES movies(id)
        ON DELETE CASCADE
);


-- =============================================
-- 11. FEEDBACK TABLE
-- =============================================

CREATE TABLE feedback (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id INTEGER NOT NULL,
    subject VARCHAR(200),
    message TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_feedback_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- =============================================
-- 12. TICKETS TABLE
-- =============================================

CREATE TABLE tickets (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id INTEGER NOT NULL,
    seat_id INTEGER NOT NULL,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    ticket_status VARCHAR(20) NOT NULL DEFAULT 'valid',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_tickets_booking
        FOREIGN KEY (booking_id)
        REFERENCES bookings(id),

    CONSTRAINT fk_tickets_seat
        FOREIGN KEY (seat_id)
        REFERENCES seats(id),

    CONSTRAINT unique_ticket_booking_seat
        UNIQUE (booking_id, seat_id),

    CONSTRAINT unique_ticket_per_seat
        UNIQUE (seat_id)
);


-- =============================================
-- 13. RESALES TABLE
-- =============================================

CREATE TABLE resales (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id INTEGER NOT NULL,
    seller_id INTEGER NOT NULL,
    resale_price NUMERIC(10, 2) NOT NULL,
    resale_status VARCHAR(20) NOT NULL DEFAULT 'available',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_resales_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES tickets(id),

    CONSTRAINT fk_resales_seller
        FOREIGN KEY (seller_id)
        REFERENCES users(id),

    CONSTRAINT unique_ticket_resale
        UNIQUE (ticket_id),

    CONSTRAINT check_resale_price
        CHECK (resale_price > 0)
);


-- =============================================
-- 14. RESALE_TRANSACTIONS TABLE
-- =============================================

CREATE TABLE resale_transactions (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    resale_id INTEGER NOT NULL,
    buyer_id INTEGER NOT NULL,
    seller_id INTEGER NOT NULL,
    sale_price NUMERIC(10, 2) NOT NULL,
    commission NUMERIC(10, 2) NOT NULL,
    seller_amount NUMERIC(10, 2) NOT NULL,
    transaction_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_transactions_resale
        FOREIGN KEY (resale_id)
        REFERENCES resales(id),

    CONSTRAINT fk_transactions_buyer
        FOREIGN KEY (buyer_id)
        REFERENCES users(id),

    CONSTRAINT fk_transactions_seller
        FOREIGN KEY (seller_id)
        REFERENCES users(id),

    CONSTRAINT check_sale_price
        CHECK (sale_price > 0),

    CONSTRAINT check_commission
        CHECK (commission >= 0),

    CONSTRAINT check_seller_amount
        CHECK (seller_amount >= 0),

    CONSTRAINT check_commission_rate
        CHECK (commission = ROUND(sale_price * 0.05, 2)),

    CONSTRAINT check_seller_amount_rate
        CHECK (seller_amount = ROUND(sale_price * 0.95, 2)),

    CONSTRAINT unique_resale_transaction
        UNIQUE (resale_id)
);
