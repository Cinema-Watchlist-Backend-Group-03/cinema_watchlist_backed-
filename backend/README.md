# Cinema Watchlist — Backend

Cinema Watchlist is a web application designed to help users manage their movie activities in one place.

This repository contains the backend source code responsible for handling application logic, API operations, database communication, authentication, movie management, bookings, reviews, feedback, and ticket resale functionality.

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Technology Stack](#2-technology-stack)
3. [Core Modules](#3-core-modules)
4. [Project Structure](#4-project-structure)
5. [Architecture and Responsibilities](#5-architecture-and-responsibilities)
6. [Database](#6-database)
7. [API Documentation](#7-api-documentation)
8. [Authentication and Middleware](#8-authentication-and-middleware)
9. [Installation and Setup](#9-installation-and-setup)
10. [Environment Configuration](#10-environment-configuration)
11. [Testing](#11-testing)
12. [Project Team](#12-project-team)
13. [Related Repository](#13-related-repository)
14. [Project Status](#14-project-status)
15. [License](#15-license)

---

## 1. Project Overview

**Project Name:** Cinema Watchlist  
**Application Type:** Backend REST API  
**Project Group:** Group 03  
**Generation:** 2027

### Purpose

The backend provides application logic and data management for the Cinema Watchlist frontend.

It is designed to handle requests from the frontend, process application operations, communicate with the PostgreSQL database, and return responses to clients.

### Main Objectives

- Provide APIs for user authentication.
- Manage movie information.
- Manage cinema showtimes.
- Handle user watchlists.
- Process seat bookings.
- Manage movie reviews and ratings.
- Collect website feedback.
- Support ticket resale operations.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime for backend development. |
| Express.js | Backend web framework for handling HTTP requests and APIs. |
| PostgreSQL | Relational database for application data. |
| SQL | Database queries and schema management. |
| Postman | API testing and development. |
| Git & GitHub | Version control and team collaboration. |

**Note:** Specific dependency versions and additional libraries will be documented after the project's `package.json` is available.

---

## 3. Core Modules

The backend is organized into the following functional modules:

| Module | Responsibility |
|---|---|
| Authentication | Handle user registration and login. |
| Movies | Manage movie information. |
| Showtimes | Manage cinema showtimes. |
| Watchlist | Manage users' saved movies. |
| Bookings | Handle cinema seat bookings. |
| Reviews | Manage movie reviews and ratings. |
| Feedback | Handle website feedback submissions. |
| Resale | Support unused ticket resale operations. |

---

## 4. Project Structure

```text
cinema-watchlist-backend/
│
├── src/
│   │
│   ├── config/
│   │   └── database.js
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── movie.controller.js
│   │   ├── showtime.controller.js
│   │   ├── watchlist.controller.js
│   │   ├── booking.controller.js
│   │   ├── review.controller.js
│   │   ├── feedback.controller.js
│   │   └── resale.controller.js
│   │
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── movie.routes.js
│   │   ├── showtime.routes.js
│   │   ├── watchlist.routes.js
│   │   ├── booking.routes.js
│   │   ├── review.routes.js
│   │   ├── feedback.routes.js
│   │   └── resale.routes.js
│   │
│   ├── services/
│   │   ├── auth.service.js
│   │   ├── movie.service.js
│   │   ├── showtime.service.js
│   │   ├── watchlist.service.js
│   │   ├── booking.service.js
│   │   ├── review.service.js
│   │   ├── feedback.service.js
│   │   └── resale.service.js
│   │
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   └── error.middleware.js
│   │
│   ├── utils/
│   │   └── response.js
│   │
│   ├── app.js
│   └── server.js
│
├── database/
│   └── schema.sql
│
├── tests/
│   ├── auth.test.js
│   ├── movie.test.js
│   ├── booking.test.js
│   └── watchlist.test.js
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## 5. Architecture and Responsibilities

The backend follows a modular architecture to separate request handling, business logic, database operations, and application configuration.

### 5.1 Configuration

| File | Responsibility |
|---|---|
| `config/database.js` | Configure and manage the database connection. |

### 5.2 Controllers

Controllers handle incoming HTTP requests and coordinate application operations.

| File | Responsibility |
|---|---|
| `auth.controller.js` | Handle authentication requests. |
| `movie.controller.js` | Handle movie-related requests. |
| `showtime.controller.js` | Handle showtime-related requests. |
| `watchlist.controller.js` | Handle watchlist requests. |
| `booking.controller.js` | Handle booking requests. |
| `review.controller.js` | Handle review and rating requests. |
| `feedback.controller.js` | Handle website feedback requests. |
| `resale.controller.js` | Handle ticket resale requests. |

### 5.3 Routes

The routes directory defines the API route modules for different application features.

| File | Responsibility |
|---|---|
| `auth.routes.js` | Authentication routes. |
| `movie.routes.js` | Movie routes. |
| `showtime.routes.js` | Showtime routes. |
| `watchlist.routes.js` | Watchlist routes. |
| `booking.routes.js` | Booking routes. |
| `review.routes.js` | Review routes. |
| `feedback.routes.js` | Feedback routes. |
| `resale.routes.js` | Ticket resale routes. |

### 5.4 Services

Services contain the application logic and operations for each feature.

| File | Responsibility |
|---|---|
| `auth.service.js` | Authentication-related operations. |
| `movie.service.js` | Movie-related operations. |
| `showtime.service.js` | Showtime-related operations. |
| `watchlist.service.js` | Watchlist-related operations. |
| `booking.service.js` | Booking-related operations. |
| `review.service.js` | Review-related operations. |
| `feedback.service.js` | Feedback-related operations. |
| `resale.service.js` | Ticket resale-related operations. |

### 5.5 Middleware

| File | Responsibility |
|---|---|
| `auth.middleware.js` | Authentication-related request processing. |
| `error.middleware.js` | Centralized error handling. |

### 5.6 Utilities

| File | Responsibility |
|---|---|
| `utils/response.js` | Provide reusable response-related functionality. |

### 5.7 Application Entry Points

| File | Responsibility |
|---|---|
| `app.js` | Configure the Express application. |
| `server.js` | Start the backend server. |

### 5.8 Database

| File | Responsibility |
|---|---|
| `database/schema.sql` | Define the database schema using SQL. |

### Architecture Principles

- **Separation of Concerns:** Separate request handling, business logic, and database operations.
- **Modularity:** Organize application functionality into independent modules.
- **Reusability:** Share common logic across different modules.
- **Maintainability:** Keep the codebase organized and easier to maintain.
- **Scalability:** Support future application features and improvements.

---

## 6. Database

Cinema Watchlist uses PostgreSQL as its relational database.

### Database Configuration

The database connection is managed through:

```text
src/config/database.js
```

### Database Schema

The database schema file is located at:

```text
database/schema.sql
```

This file is intended to define the database tables, columns, constraints, and relationships.

**Database details:** The actual database name, table definitions, and relationships will be documented after the schema has been finalized.

---

## 7. API Documentation

The backend is designed to provide API endpoints for the following modules:

| Module | Route File |
|---|---|
| Authentication | `auth.routes.js` |
| Movies | `movie.routes.js` |
| Showtimes | `showtime.routes.js` |
| Watchlist | `watchlist.routes.js` |
| Bookings | `booking.routes.js` |
| Reviews | `review.routes.js` |
| Feedback | `feedback.routes.js` |
| Ticket Resale | `resale.routes.js` |

### API Endpoint Reference

Detailed API documentation is pending.

The following information will be added when the routes are implemented:

- HTTP Method (GET, POST, PUT, DELETE).
- API Endpoint.
- Request Parameters.
- Request Body.
- Response Format.
- Authentication Requirements.
- HTTP Status Codes.

Postman will be used to test and verify API behavior.

---

## 8. Authentication and Middleware

The backend includes dedicated authentication and error-handling middleware.

| Component | File | Responsibility |
|---|---|---|
| Authentication Middleware | `auth.middleware.js` | Handle authentication-related request processing. |
| Error Middleware | `error.middleware.js` | Handle application errors consistently. |

The exact authentication method and security implementation will be documented after the relevant code is finalized.

---

## 9. Installation and Setup

### Prerequisites

Before starting backend development, prepare the following software:

| Software | Purpose |
|---|---|
| Node.js | Run the backend application. |
| npm | Manage Node.js dependencies. |
| PostgreSQL | Store application data. |
| Git | Clone and manage the repository. |
| Visual Studio Code | Edit and manage source code. |
| Postman | Test API endpoints. |

### Step 1: Clone the Repository

```bash
git clone https://github.com/Cinema-Watchlist-Backend-Group-03/cinema_watchlist_backed-.git
```

### Step 2: Navigate to the Project Directory

```bash
cd cinema-watchlist-backend
```

### Step 3: Install Dependencies

Dependency installation instructions will be finalized after the project's `package.json` is available.

### Step 4: Configure Environment Variables

Create a local `.env` file based on `.env.example` and configure the required values.

### Step 5: Run the Backend Server

The exact server start command will be documented after the npm scripts in `package.json` are available.

---

## 10. Environment Configuration

The project includes an environment configuration template:

```text
.env.example
```

Environment variables are used to manage application configuration without hardcoding sensitive information into source code.

The actual environment variable names and required values will be documented after reviewing `.env.example`.

**Security:** Never commit your actual `.env` file, database passwords, or secret keys to GitHub.

---

## 11. Testing

The project includes a dedicated test directory:

```text
tests/
│
├── auth.test.js
├── movie.test.js
├── booking.test.js
└── watchlist.test.js
```

### Test Modules

| Test File | Testing Area |
|---|---|
| `auth.test.js` | Authentication-related functionality. |
| `movie.test.js` | Movie-related functionality. |
| `booking.test.js` | Booking-related functionality. |
| `watchlist.test.js` | Watchlist-related functionality. |

Postman is also intended for API testing during development.

The testing framework and test execution commands will be documented after the project dependencies and scripts are available.

---

## 12. Project Team

| Name | Role | Responsibilities |
|---|---|---|
| David Ya | Front-end Developer | Develop Home, Movie List, Search, Movie Details, Watchlist, Rating, and resale ticket pages. Create a mobile-friendly design. |
| Somaly Ren | Back-end Developer | Develop the Express server, manage the PostgreSQL database, build Movie, Watch-list, and Rating APIs, and develop resale APIs and ticket ownership management. |
| Chantrea Ny | Team Leader | Manage GitHub Project Board, organize team meetings, conduct API testing using Postman, prepare project documents and presentation slides, and test booking and resale transactions. |

All team members contribute to JavaScript development and GitHub collaboration.

---

## 13. Related Repository

| Repository | Description |
|---|---|
| [Cinema Watchlist Backend](https://github.com/Cinema-Watchlist-Backend-Group-03) | Backend project repository. |
| [Cinema Watchlist Frontend](https://github.com/Cinema-Watchlist-frontend) | Frontend project repository. |

---

## 14. Project Status

Cinema Watchlist is being developed as part of the PNC coursework.

Backend modules are organized according to the project's planned application architecture.

API implementations, database details, dependencies, and configuration instructions will be updated as development progresses.

The presence of a module or test file in this README does not necessarily mean that its functionality is already implemented or tested.

---

## 15. License

No project license has been specified yet.

License information will be added after the team selects an appropriate license.