import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { validateEvent } from "./event.validation";

const createEvent = async (organizerId: number, body: any) => {
  const errors = validateEvent(body, false);
  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  // available_seats starts the same as total_seats
  const result = await pool.query(
    `INSERT INTO events
      (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      body.title.trim(),
      body.description.trim(),
      body.category.trim(),
      body.date,
      body.location.trim(),
      body.total_seats,
      body.price,
      organizerId,
    ]
  );

  return result.rows[0];
};

const getAllEvents = async (search: any) => {
  // no search -> send all events
  if (typeof search !== "string" || search.trim() === "") {
    const result = await pool.query(
      "SELECT * FROM events ORDER BY created_at DESC, id DESC"
    );
    return result.rows;
  }

  const searchText = "%" + search.trim() + "%";

  const result = await pool.query(
    `SELECT * FROM events
     WHERE title ILIKE $1 OR description ILIKE $1
     ORDER BY created_at DESC, id DESC`,
    [searchText]
  );

  return result.rows;
};

const getEventById = async (eventId: number) => {
  const result = await pool.query(
    `SELECT events.*, users.name AS organizer_name, users.email AS organizer_email
     FROM events
     JOIN users ON events.organizer_id = users.id
     WHERE events.id = $1`,
    [eventId]
  );

  if (result.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }

  const row = result.rows[0];

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const updateEvent = async (eventId: number, userId: number, body: any) => {
  // 1. does the event exist?
  const eventResult = await pool.query("SELECT * FROM events WHERE id = $1", [
    eventId,
  ]);

  if (eventResult.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }

  const event = eventResult.rows[0];

  // 2. is this user the owner?
  if (event.organizer_id !== userId) {
    throw new AppError("You can only update your own events", 403);
  }

  // 3. check the body
  const errors = validateEvent(body, true);
  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  // 4. build the SET part of the query
  // the column names come from this fixed list (not from the user), so it is safe
  // the values always go through $1, $2, ... so SQL injection is not possible
  const allowedFields = [
    "title",
    "description",
    "category",
    "date",
    "location",
    "total_seats",
    "price",
  ];

  const setParts: string[] = [];
  const values: any[] = [];

  for (const field of allowedFields) {
    if (body[field] !== undefined) {
      let value = body[field];

      if (typeof value === "string") {
        value = value.trim();
      }

      values.push(value);
      setParts.push(field + " = $" + values.length);
    }
  }

  // 5. if total_seats changed, we need to calculate available_seats again
  if (body.total_seats !== undefined) {
    const soldResult = await pool.query(
      `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
       FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'`,
      [eventId]
    );

    const sold = soldResult.rows[0].sold;
    const newAvailableSeats = body.total_seats - sold;

    if (newAvailableSeats < 0) {
      throw new AppError(
        "Total seats cannot be less than the tickets already sold",
        400
      );
    }

    values.push(newAvailableSeats);
    setParts.push("available_seats = $" + values.length);
  }

  setParts.push("updated_at = NOW()");

  // the last value is the event id
  values.push(eventId);

  const query =
    "UPDATE events SET " +
    setParts.join(", ") +
    " WHERE id = $" +
    values.length +
    " RETURNING *";

  const result = await pool.query(query, values);

  return result.rows[0];
};

const deleteEvent = async (eventId: number, userId: number) => {
  const eventResult = await pool.query("SELECT * FROM events WHERE id = $1", [
    eventId,
  ]);

  if (eventResult.rows.length === 0) {
    throw new AppError("Event not found", 404);
  }

  const event = eventResult.rows[0];

  if (event.organizer_id !== userId) {
    throw new AppError("You can only delete your own events", 403);
  }

  // we can not delete an event if somebody has a confirmed booking
  const bookingResult = await pool.query(
    `SELECT COUNT(*)::int AS total
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );

  if (bookingResult.rows[0].total > 0) {
    throw new AppError("Cannot delete an event that has confirmed bookings", 400);
  }

  // cancelled bookings are deleted automatically (ON DELETE CASCADE)
  await pool.query("DELETE FROM events WHERE id = $1", [eventId]);

  return null;
};

export const eventServices = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
