# EventHive API

A backend API for an event and ticket booking platform, built with Node.js, TypeScript, Express 5 and PostgreSQL.

- **Organizers** can create, update and delete their own events.
- **Attendees** can browse and search events, book tickets and cancel their bookings.
- Every event has a number of seats. When someone books tickets the seats go down, and when a booking is cancelled the seats come back. Nobody can book more tickets than the available seats.

## Live Links

| What | Link |
|------|------|
| Live API | https://eventhive-api-roan.vercel.app/ |
| GitHub Repository | https://github.com/Mohammad7558/eventhive-api |
| Interview Video | https://drive.google.com/drive/folders/1f6L5NNF8D92ON48c4SQjwK-90Q2s83vJ?usp=drive_link |

**Base URL for all endpoints:** `https://eventhive-api-roan.vercel.app/api/v1`

## Interview Video

Link: https://drive.google.com/drive/folders/1f6L5NNF8D92ON48c4SQjwK-90Q2s83vJ?usp=drive_link

Questions answered in the video:

1. JWT Authentication Flow
2. Role-Based Authorization

## Tech Stack

- Node.js (LTS)
- TypeScript (strict mode)
- Express.js 5
- PostgreSQL with the native `pg` driver (Pool). No ORM is used.
- JSON Web Token (`jsonwebtoken`) for login tokens
- `bcrypt` for password hashing
- Deployed on: Vercel
- Database hosted on: NeonDB

## Features

- Signup and login with JWT token
- Two roles: `attendee` and `organizer`
- Role based access (only organizers can create, update and delete events)
- Search events by title or description (case insensitive)
- Ticket booking with automatic seat check and price calculation
- Cancel booking and give the seats back to the event
- Organizers can not book tickets for their own events
- Events with confirmed bookings can not be deleted
- Centralized error handling with a custom `AppError` class
- All SQL queries are parameterized (`$1, $2`) so SQL injection is not possible
- Database constraints (CHECK, UNIQUE, NOT NULL, foreign keys)

## Folder Structure

```
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    │   └── express.d.ts
    ├── utils/
    │   ├── AppError.ts
    │   ├── helpers.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Each module (auth, event, booking) has its own route, controller, service and validation file.

A request goes like this: `route -> controller -> service -> database`

## Setup Instructions

**1. Clone the project and install packages**

```bash
git clone https://github.com/Mohammad7558/eventhive-api.git
cd eventhive-api
npm install
```

**2. Create the `.env` file**

Copy `.env.example`, rename it to `.env` and put your own values:

```bash
PORT=5000
DATABASE_URL=postgresql://username:password@host:5432/database_name
JWT_SECRET=put_a_long_random_secret_here
JWT_EXPIRES_IN=7d
```

**3. Run the project**

```bash
npm run dev
```

The three tables (`users`, `events`, `bookings`) are created automatically when the server starts. You will see `Tables are ready` in the terminal.

**4. Build and run for production**

```bash
npm run build
npm start
```

## Environment Variables

| Name | Meaning |
|------|---------|
| `PORT` | Port number of the server |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key used to sign tokens |
| `JWT_EXPIRES_IN` | How long a token is valid (example: `7d`) |

## Database Tables

**users**: id, name, email (unique), password (hashed), role (`attendee` or `organizer`, default `attendee`), created_at, updated_at

**events**: id, title, description, category, date, location, total_seats (> 0), available_seats (0 to total_seats), price (0 or more), organizer_id (references users), created_at, updated_at

**bookings**: id, event_id (references events, cascade delete), attendee_id (references users), tickets_booked (> 0), total_price, status (`confirmed` or `cancelled`, default `confirmed`), created_at, updated_at

## Authentication

Protected endpoints need the token in the `Authorization` header. Both ways work:

```
Authorization: Bearer <JWT_TOKEN>
Authorization: <JWT_TOKEN>
```

- Missing, wrong or expired token gives `401`
- Correct token but wrong role gives `403`

## Response Format

**Success:**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error:**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array is only sent for validation errors.

## API Endpoints

| # | Method | Endpoint | Access |
|---|--------|----------|--------|
| 1 | POST | `/api/v1/auth/signup` | Public |
| 2 | POST | `/api/v1/auth/login` | Public |
| 3 | POST | `/api/v1/events` | Organizer only |
| 4 | GET | `/api/v1/events` or `/api/v1/events?search=text` | Public |
| 5 | GET | `/api/v1/events/:id` | Public |
| 6 | PATCH | `/api/v1/events/:id` | Organizer who created the event |
| 7 | DELETE | `/api/v1/events/:id` | Organizer who created the event |
| 8 | POST | `/api/v1/bookings` | Any logged in user |
| 9 | GET | `/api/v1/bookings` | Any logged in user |
| 10 | PATCH | `/api/v1/bookings/:id/cancel` | Owner of the booking |

The request and response bodies below are examples that show the structure of the data.

---

### 1. User Registration

`POST https://eventhive-api-roan.vercel.app/api/v1/auth/signup` (Public)

**Request body:**

```json
{
  "name": "Example Organizer",
  "email": "organizer@example.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`role` is optional. If you do not send it, it will be `attendee`. Only `attendee` and `organizer` are accepted. Password must be at least 6 characters.

**Success (201):**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Example Organizer",
    "email": "organizer@example.com",
    "role": "organizer",
    "created_at": "2026-12-04T09:00:00.000Z",
    "updated_at": "2026-12-04T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failed, `409` email already registered

---

### 2. User Login

`POST https://eventhive-api-roan.vercel.app/api/v1/auth/login` (Public)

**Request body:**

```json
{
  "email": "organizer@example.com",
  "password": "securePassword123"
}
```

**Success (200):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Example Organizer",
      "email": "organizer@example.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failed, `401` invalid email or password (same message for both)

---

### 3. Create Event

`POST https://eventhive-api-roan.vercel.app/api/v1/events` (Organizer only)

**Header:** `Authorization: Bearer <JWT_TOKEN>`

**Request body:**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2027-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

The `organizer_id` is taken from the token, not from the body. `available_seats` starts equal to `total_seats`.

**Success (201):**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-12-04T10:30:00.000Z",
    "updated_at": "2026-12-04T10:30:00.000Z"
  }
}
```

**Errors:** `400` validation failed, `401` missing or invalid token, `403` user is not an organizer

---

### 4. Get All Events

`GET https://eventhive-api-roan.vercel.app/api/v1/events` (Public)

Search example: `GET https://eventhive-api-roan.vercel.app/api/v1/events?search=typescript`

- `search` is optional. It looks in title and description, and it ignores big or small letters.
- Without `search`, all events are returned, newest first.

**Success (200):**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2027-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-12-04T10:30:00.000Z",
      "updated_at": "2026-12-04T10:30:00.000Z"
    }
  ]
}
```

If nothing is found, it returns `200` with `"data": []`.

---

### 5. Get Single Event

`GET https://eventhive-api-roan.vercel.app/api/v1/events/1` (Public)

**Success (200):**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Example Organizer",
      "email": "organizer@example.com"
    },
    "created_at": "2026-12-04T10:30:00.000Z",
    "updated_at": "2026-12-04T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id, `404` event not found

---

### 6. Update Event

`PATCH https://eventhive-api-roan.vercel.app/api/v1/events/1` (Organizer who created the event)

**Header:** `Authorization: Bearer <JWT_TOKEN>`

You can send any of these fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is needed. Only the fields you send will change.

**Request body:**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat rule:** when `total_seats` changes, `available_seats = new total_seats - confirmed tickets already sold`. If this number is below 0, the request fails with `400`.

Example: an event has 50 seats and 10 are sold. If you change `total_seats` to 60, `available_seats` becomes 50.

Changing the price only affects new bookings. Old bookings keep their old `total_price`.

**Success (200):** (this example assumes no tickets were sold yet)

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2027-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-12-04T10:30:00.000Z",
    "updated_at": "2026-12-04T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failed / empty body / total_seats lower than sold tickets, `401`, `403` not the owner, `404` event not found

---

### 7. Delete Event

`DELETE https://eventhive-api-roan.vercel.app/api/v1/events/1` (Organizer who created the event)

**Header:** `Authorization: Bearer <JWT_TOKEN>`

If the event has any `confirmed` booking, it can not be deleted. Cancelled bookings of the event are deleted together with it.

**Success (200):**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings, `401`, `403` not the owner, `404` event not found

---

### 8. Book Event Tickets

`POST https://eventhive-api-roan.vercel.app/api/v1/bookings` (Any logged in user)

**Header:** `Authorization: Bearer <JWT_TOKEN>`

**Request body:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Rules:**
1. Event must exist, otherwise `404`
2. An organizer can not book his own event, `403`
3. The event date must not be passed, otherwise `400`
4. There must be enough available seats, otherwise `400`
5. `total_price = event price * tickets_booked`
6. Available seats go down and the booking is saved as `confirmed`

**Success (201):**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-12-04T11:15:00.000Z",
    "updated_at": "2026-12-04T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failed / not enough seats / event already passed, `401`, `403` organizer booking his own event, `404` event not found

---

### 9. Get My Bookings

`GET https://eventhive-api-roan.vercel.app/api/v1/bookings` (Any logged in user)

**Header:** `Authorization: Bearer <JWT_TOKEN>`

Returns only the bookings of the logged in user, newest first.

**Success (200):**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2027-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-12-04T11:15:00.000Z"
    }
  ]
}
```

If there is no booking, it returns `200` with `"data": []`.

**Errors:** `401` missing or invalid token

---

### 10. Cancel Booking

`PATCH https://eventhive-api-roan.vercel.app/api/v1/bookings/1/cancel` (Owner of the booking)

**Header:** `Authorization: Bearer <JWT_TOKEN>`

No request body is needed.

**Rules:**
1. Booking must exist, otherwise `404`
2. Booking must belong to the logged in user, otherwise `403`
3. If it is already cancelled, `409`
4. If the event date has passed, `400`
5. The status becomes `cancelled` and the tickets go back to the event's `available_seats`

**Success (200):**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-12-04T11:15:00.000Z",
    "updated_at": "2026-12-04T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed, `401`, `403` booking belongs to another user, `404` booking not found, `409` already cancelled

---

## Status Codes Used

| Code | Meaning |
|------|---------|
| 200 | OK (GET, PATCH, DELETE worked) |
| 201 | Created (POST worked) |
| 400 | Bad request (wrong data, not enough seats, event passed, etc.) |
| 401 | Token missing, wrong or expired |
| 403 | Not allowed (wrong role or not the owner) |
| 404 | Not found |
| 409 | Conflict (email already used, booking already cancelled) |
| 500 | Server error |

## Deployment Notes

- The backend is deployed on **Vercel** and the database is hosted on **NeonDB**.
- Add these environment variables in the Vercel project settings: `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`
- The database tables are created when the server starts locally (`npm run dev`), so run the project locally once with the NeonDB `DATABASE_URL` before using the live API.

## Author

Mohammod bin amin

GitHub: https://github.com/Mohammad7558