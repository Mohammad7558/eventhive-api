import { FieldError } from "../../utils/AppError";
import { isNonEmptyString, isPositiveInteger, isValidDate } from "../../utils/helpers";

// the biggest price that NUMERIC(10, 2) can store
const MAX_PRICE = 99999999.99;

// isUpdate = false -> every field is required (create event)
// isUpdate = true  -> only check the fields that were sent (update event)
export const validateEvent = (body: any, isUpdate: boolean) => {
  const errors: FieldError[] = [];

  // in update, we skip the fields that are not sent
  const needCheck = (value: any) => {
    if (isUpdate === false) {
      return true;
    }
    return value !== undefined;
  };

  if (isUpdate) {
    const fieldNames = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];

    let hasAtLeastOneField = false;
    for (const name of fieldNames) {
      if (body[name] !== undefined) {
        hasAtLeastOneField = true;
      }
    }

    if (hasAtLeastOneField === false) {
      errors.push({
        field: "body",
        message: "At least one field is required to update",
      });
      return errors;
    }
  }

  if (needCheck(body.title) && !isNonEmptyString(body.title)) {
    errors.push({ field: "title", message: "Title is required" });
  }

  if (needCheck(body.description) && !isNonEmptyString(body.description)) {
    errors.push({ field: "description", message: "Description is required" });
  }

  if (needCheck(body.category) && !isNonEmptyString(body.category)) {
    errors.push({ field: "category", message: "Category is required" });
  }

  if (needCheck(body.date) && !isValidDate(body.date)) {
    errors.push({ field: "date", message: "Date must be a valid date" });
  }

  if (needCheck(body.location) && !isNonEmptyString(body.location)) {
    errors.push({ field: "location", message: "Location is required" });
  }

  if (needCheck(body.total_seats) && !isPositiveInteger(body.total_seats)) {
    errors.push({
      field: "total_seats",
      message: "Total seats must be a whole number greater than 0",
    });
  }

  if (needCheck(body.price)) {
    if (typeof body.price !== "number" || body.price < 0 || body.price > MAX_PRICE) {
      errors.push({
        field: "price",
        message: "Price must be a number and 0 or greater",
      });
    }
  }

  return errors;
};
