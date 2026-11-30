import { FieldError } from "../../utils/AppError";
import { isPositiveInteger } from "../../utils/helpers";

export const validateBooking = (body: any) => {
  const errors: FieldError[] = [];

  if (!isPositiveInteger(body.event_id)) {
    errors.push({
      field: "event_id",
      message: "event_id must be a positive whole number",
    });
  }

  if (!isPositiveInteger(body.tickets_booked)) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }

  return errors;
};
