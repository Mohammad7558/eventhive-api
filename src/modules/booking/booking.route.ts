import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { bookingControllers } from "./booking.controller";

const router = Router();

// any logged in user (attendee or organizer) can use these
router.post("/", authenticate, bookingControllers.createBooking);
router.get("/", authenticate, bookingControllers.getMyBookings);
router.patch("/:id/cancel", authenticate, bookingControllers.cancelBooking);

export const bookingRoutes = router;
