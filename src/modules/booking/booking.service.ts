import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { isDatePassed } from "../../utils/helpers";
import { validateBooking } from "./booking.validation";

const createBooking = async (userId: number, body: any) => {
  const errors = validateBooking(body);
  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const eventId = body.event_id;
  const ticketsBooked = body.tickets_booked;

  // we use a transaction here, because we change two tables
  // (if one fails, nothing is saved)
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // FOR UPDATE locks the row, so two people can not take the last seat together
    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      throw new AppError("Event not found", 404);
    }

    const event = eventResult.rows[0];

    if (event.organizer_id === userId) {
      throw new AppError("Organizers cannot book tickets for their own event", 403);
    }

    if (isDatePassed(event.date)) {
      throw new AppError("This event has already passed", 400);
    }

    if (event.available_seats < ticketsBooked) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    const totalPrice = (Number(event.price) * ticketsBooked).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [ticketsBooked, eventId]
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [eventId, userId, ticketsBooked, totalPrice]
    );

    await client.query("COMMIT");

    return bookingResult.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

const getMyBookings = async (userId: number) => {
  const result = await pool.query(
    `SELECT
       bookings.id,
       bookings.tickets_booked,
       bookings.total_price,
       bookings.status,
       bookings.created_at,
       events.id AS event_id,
       events.title AS event_title,
       events.date AS event_date,
       events.location AS event_location
     FROM bookings
     JOIN events ON bookings.event_id = events.id
     WHERE bookings.attendee_id = $1
     ORDER BY bookings.created_at DESC, bookings.id DESC`,
    [userId]
  );

  // put the event details inside an "event" object
  const bookings = [];

  for (const row of result.rows) {
    bookings.push({
      id: row.id,
      event: {
        id: row.event_id,
        title: row.event_title,
        date: row.event_date,
        location: row.event_location,
      },
      tickets_booked: row.tickets_booked,
      total_price: row.total_price,
      status: row.status,
      created_at: row.created_at,
    });
  }

  return bookings;
};

const cancelBooking = async (bookingId: number, userId: number) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );

    if (bookingResult.rows.length === 0) {
      throw new AppError("Booking not found", 404);
    }

    const booking = bookingResult.rows[0];

    if (booking.attendee_id !== userId) {
      throw new AppError("You can only cancel your own bookings", 403);
    }

    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 409);
    }

    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [booking.event_id]
    );

    const event = eventResult.rows[0];

    if (isDatePassed(event.date)) {
      throw new AppError("Cannot cancel a booking after the event has started", 400);
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [bookingId]
    );

    // give the seats back to the event
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );

    await client.query("COMMIT");

    return updatedBooking.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

export const bookingServices = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
