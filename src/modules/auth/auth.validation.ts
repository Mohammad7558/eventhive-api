import { FieldError } from "../../utils/AppError";
import { isNonEmptyString } from "../../utils/helpers";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateSignup = (body: any) => {
  const errors: FieldError[] = [];

  if (!isNonEmptyString(body.name)) {
    errors.push({ field: "name", message: "Name is required" });
  }

  if (!isNonEmptyString(body.email) || !emailPattern.test(body.email.trim())) {
    errors.push({ field: "email", message: "A valid email is required" });
  }

  if (typeof body.password !== "string" || body.password.length < 6) {
    errors.push({
      field: "password",
      message: "Password must be at least 6 characters",
    });
  }

  // role is optional, but if it is sent it must be one of these two
  if (body.role !== undefined) {
    if (body.role !== "attendee" && body.role !== "organizer") {
      errors.push({
        field: "role",
        message: "Role must be attendee or organizer",
      });
    }
  }

  return errors;
};

export const validateLogin = (body: any) => {
  const errors: FieldError[] = [];

  if (!isNonEmptyString(body.email)) {
    errors.push({ field: "email", message: "Email is required" });
  }

  if (!isNonEmptyString(body.password)) {
    errors.push({ field: "password", message: "Password is required" });
  }

  return errors;
};
