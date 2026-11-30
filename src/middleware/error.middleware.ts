import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

// when no route matches
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
};

// all errors of the app come here (it has 4 parameters)
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // errors that we threw ourselves
  if (err instanceof AppError) {
    const body: any = {
      success: false,
      message: err.message,
    };

    if (err.errors) {
      body.errors = err.errors;
    }

    return res.status(err.statusCode).json(body);
  }

  // wrong json in the request body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON in request body",
    });
  }

  // duplicate value in database
  if (err.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "This value already exists",
    });
  }

  // anything else is our fault. we only print it in the terminal
  console.error(err);

  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
};
