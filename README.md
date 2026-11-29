# EventHive API 🐝

A scalable, modular backend platform for managing community events, ticket reservations with seat-count inventory, and role-based event organization.

Built with **Node.js + TypeScript (strict) + Express 5 + PostgreSQL (native pg)** following a feature-based layered architecture (route → controller → service → repository).

---

## 🌐 Live Deployment

- **Live API URL:** https://eventhive-api.onrender.com
- **GitHub Repository:** https://github.com/yourusername/eventhive-api
- **Interview Video:** https://drive.google.com/your-video-link (or https://youtu.be/your-video-id)

---

## 🛠️ Tech Stack

| Technology | Version / Note |
|---|---|
| Node.js | 22.x / 24.x LTS |
| TypeScript | Strict mode (`strict: true`) |
| Express.js | 5.x |
| PostgreSQL | Native `pg` Pool driver (no ORM) |
| bcrypt | Password hashing (salt rounds 10) |
| jsonwebtoken | JWT generation & verification |
| Zod | Request validation |
| dotenv | Environment variables |

---

## ✨ Features

- 🔐 JWT-based stateless authentication (Bearer + plain token supported)
- 👥 Role-based access control (`attendee` / `organizer`)
- 🎉 Full event CRUD with ownership checks
- 🎟️ Ticket booking with automatic seat inventory management
- 🔍 Case-insensitive event search (ILIKE on title / description)
- 🧮 Automatic price calculation and seat recalculation on update
- 🛡️ 100% parameterized SQL queries (SQL injection safe)
- 🧱 Centralized error handling with a custom `AppError` class
- ✅ Zod validation on request body / params / query
- 🗃️ Database-level constraints (CHECK, UNIQUE, NOT NULL, FK)

---

## 👥 User Roles

| Role | Allowed Actions |
|---|---|
| **attendee** | Register, log in, browse events, book tickets, view & cancel own bookings |
| **organizer** | All attendee permissions (except booking own events), create / update / delete own events |

---

## 📂 Project Structure

```
eventhive-api/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   └── validate.middleware.ts
    ├── utils/
    │   ├── AppError.ts
    │   └── catchAsync.ts
    ├── types/
    │   └── express.d.ts
    └── modules/
        ├── auth/
        │   ├── auth.route.ts
        │   ├── auth.controller.ts
        │   ├── auth.service.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.route.ts
        │   ├── event.controller.ts
        │   ├── event.service.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.route.ts
            ├── booking.controller.ts
            ├── booking.service.ts
            └── booking.validation.ts
```

---

## ⚙️ Setup Instructions

### 1. Clone the repository

```bash
git clone https://github.com/yourusername/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

### 4. Set up the database

Create a PostgreSQL database (NeonDB / Supabase / Aiven) and run the schema below in the SQL editor:

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'attendee'
    CHECK (role IN ('attendee', 'organizer')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  date TIMESTAMP NOT NULL,
  location VARCHAR(255) NOT NULL,
  total_seats INT NOT NULL CHECK (total_seats > 0),
  available_seats INT NOT NULL
    CHECK (available_seats >= 0 AND available_seats <= total_seats),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  organizer_id INT NOT NULL REFERENCES users(id),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  attendee_id INT NOT NULL REFERENCES users(id),
  tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
  total_price NUMERIC(10,2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('confirmed', 'cancelled')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 5. Run the server

```bash
# Development
npm run dev

# Production build
npm run build
npm start
```

The API will be available at `http://localhost:5000`.

---

## 🔑 Environment Variables

See `.env.example`:

```env
DATABASE_URL=postgresql://user:password@host:5432/eventhive
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=7d
PORT=5000
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret key used to sign JWT tokens |
| `JWT_EXPIRES_IN` | JWT expiration (e.g., `7d`, `1h`) |
| `PORT` | Port the server listens on |

---

## 🔐 Authentication

- Every protected endpoint expects a token in the `Authorization` header.
- Both formats are accepted:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- **401** → missing / malformed / expired / invalid token
- **403** → valid token but insufficient role / not the owner

---

## 🚨 Response Format

### Success

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Error

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    { "field": "tickets_booked", "message": "Must be at least 1" }
  ]
}
```

---

## 🌐 API Endpoints

### Base URL

```
https://eventhive-api.onrender.com/api/v1
```

---

### 🔹 Authentication Module

#### 1. User Registration

- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public

**Request Body:**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

> `role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

**Success Response (201 Created):**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Error Cases:**

- `400` — validation failure
- `409` — email already registered

---

#### 2. User Login

- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public

**Request Body:**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response (200 OK):**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Error Cases:**

- `400` — validation failure
- `401` — invalid email or password

---

### 🔹 Events Module

#### 3. Create Event

- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (organizer only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Request Body:**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success Response (201 Created):**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Cases:**

- `400` — validation failure
- `401` — missing / invalid token
- `403` — caller is not an organizer

---

#### 4. Get All Events

- **Endpoint:** `GET /api/v1/events` (or `GET /api/v1/events?search=TypeScript`)
- **Access:** Public

**Query Parameters:**

| Param | Type | Description |
|---|---|---|
| `search` | string (optional) | Case-insensitive partial match on `title` or `description` |

**Success Response (200 OK):**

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
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

> Empty result returns `200` with `"data": []`. Ordered by `created_at DESC`.

---

#### 5. Get Single Event

- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public

**Success Response (200 OK):**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Cases:**

- `400` — invalid id
- `404` — event not found

---

#### 6. Update Event

- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (owner organizer only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Updatable Fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required)

**Request Body (example):**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Business Rules:**

- Only provided fields are updated.
- When `total_seats` is updated: `available_seats = new_total_seats - sold_tickets`
- If new total is lower than sold tickets → `400 Bad Request`
- Changing `price` affects only future bookings.

**Success Response (200 OK):**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Error Cases:**

- `400` — validation failure / empty body / `total_seats` below tickets sold
- `401` — missing / invalid token
- `403` — not the owner
- `404` — event not found

---

#### 7. Delete Event

- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (owner organizer only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Business Rule:** Cannot delete an event with confirmed bookings (`400`). Cancelled bookings are cascade deleted.

**Success Response (200 OK):**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Error Cases:**

- `400` — event has confirmed bookings
- `401` — missing / invalid token
- `403` — not the owner
- `404` — event not found

---

### 🔹 Bookings Module

#### 8. Book Event Tickets

- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (attendee or organizer)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Request Body:**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Success Response (201 Created):**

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
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Error Cases:**

- `400` — validation failure / insufficient seats / event already passed
- `401` — missing / invalid token
- `403` — organizer booking own event
- `404` — event not found

---

#### 9. Get User Bookings

- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (any authenticated user — returns only the current user's bookings, newest first)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Success Response (200 OK):**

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
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

> Empty list returns `200` with `"data": []`.

**Error Cases:**

- `401` — missing / invalid token

---

#### 10. Cancel Booking

- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (owner of the booking)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>`

**Success Response (200 OK):**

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
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Error Cases:**

- `400` — invalid id / event already passed
- `401` — missing / invalid token
- `403` — booking belongs to another user
- `404` — booking not found
- `409` — already cancelled

---

## 🚦 HTTP Status Codes

| Code | Meaning |
|---|---|
| `200` | Successful GET / PATCH / DELETE |
| `201` | Successful POST creating a resource |
| `400` | Validation failure, sold out, invalid input, deletion blocked |
| `401` | Missing / expired / invalid JWT |
| `403` | Insufficient role, not the owner, organizer booking own event |
| `404` | Resource not found |
| `409` | Duplicate email, conflicting state (already cancelled) |
| `500` | Unexpected server or DB failure |

---

## 🎤 Interview Video

Answered questions from the assignment list:

1. **JWT Authentication Flow** — How JWTs work for stateless auth and how they are securely verified in Express middleware.
2. **Database Connection Pooling** — Why `pg.Pool` is preferred over opening a new single client per request.

📺 **Watch here:** [Interview Video Link](https://drive.google.com/your-video-link)

> Replace the link above with your actual interview video URL (Google Drive "Anyone with the link" or YouTube Unlisted).

---

## 🧪 Testing (Optional)

A Postman collection is included (or you can test manually). Recommended flow:

1. Signup organizer → 2. Login → 3. Create event → 4. Signup attendee → 5. Login → 6. Book tickets → 7. View bookings → 8. Cancel booking → 9. Update event seats → 10. Delete event (only if no confirmed bookings).

---

## 📌 Notes

- All prices in responses are strings with 2 decimal places (e.g., `"1500.00"`) because PostgreSQL `NUMERIC` maps to string in `pg`.
- All database queries are fully parameterized (`$1, $2, ...`) — no string concatenation of user input.
- `updated_at` is refreshed on every update (event update, booking cancel, seat changes).

---

## 👨‍💻 Author

- **Your Name** — [GitHub](https://github.com/yourusername) · [LinkedIn](https://linkedin.com/in/yourprofile)

---

## 📜 License

This project is submitted as part of **EventHive – Assignment 2 (Programming Hero)**.