import { NextFunction, Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { parseId } from "../../utils/helpers";
import { sendResponse } from "../../utils/sendResponse";
import { eventServices } from "./event.service";

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body || {};
    const organizerId = req.user!.id;

    const event = await eventServices.createEvent(organizerId, body);

    sendResponse(res, 201, "Event created successfully", event);
  } catch (error) {
    next(error);
  }
};

const getAllEvents = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = req.query.search;

    const events = await eventServices.getAllEvents(search);

    sendResponse(res, 200, "Events retrieved successfully", events);
  } catch (error) {
    next(error);
  }
};

const getEventById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const eventId = parseId(req.params.id);
    if (eventId === null) {
      throw new AppError("Invalid event id", 400);
    }

    const event = await eventServices.getEventById(eventId);

    sendResponse(res, 200, "Event retrieved successfully", event);
  } catch (error) {
    next(error);
  }
};

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const eventId = parseId(req.params.id);
    if (eventId === null) {
      throw new AppError("Invalid event id", 400);
    }

    const body = req.body || {};
    const userId = req.user!.id;

    const event = await eventServices.updateEvent(eventId, userId, body);

    sendResponse(res, 200, "Event updated successfully", event);
  } catch (error) {
    next(error);
  }
};

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const eventId = parseId(req.params.id);
    if (eventId === null) {
      throw new AppError("Invalid event id", 400);
    }

    const userId = req.user!.id;

    await eventServices.deleteEvent(eventId, userId);

    sendResponse(res, 200, "Event deleted successfully", null);
  } catch (error) {
    next(error);
  }
};

export const eventControllers = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
