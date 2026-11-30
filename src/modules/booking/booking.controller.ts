import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { parseId } from "../../utils/helpers";
import { sendResponse } from "../../utils/sendResponse";
import { bookingServices } from "./booking.service";

const createBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body || {};
    const userId = req.user!.id;

    const booking = await bookingServices.createBooking(userId, body);

    sendResponse(res, 201, "Tickets booked successfully", booking);
  } catch (error) {
    next(error);
  }
};

const getMyBookings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;

    const bookings = await bookingServices.getMyBookings(userId);

    sendResponse(res, 200, "Bookings retrieved successfully", bookings);
  } catch (error) {
    next(error);
  }
};

const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const bookingId = parseId(req.params.id);
    if (bookingId === null) {
      throw new AppError("Invalid booking id", 400);
    }

    const userId = req.user!.id;

    const booking = await bookingServices.cancelBooking(bookingId, userId);

    sendResponse(res, 200, "Booking cancelled successfully", booking);
  } catch (error) {
    next(error);
  }
};

export const bookingControllers = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
