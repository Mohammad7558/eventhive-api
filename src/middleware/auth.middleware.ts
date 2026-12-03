import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";


export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header) {
    return next(new AppError("Authentication token is missing", 401));
  }

  let token = header;
  if (header.startsWith("Bearer ")) {
    token = header.split(" ")[1] ?? "";
  }

  if (!token) {
    return next(new AppError("Authentication token is missing", 401));
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;

    if (typeof decoded.id !== "number" || typeof decoded.role !== "string") {
      return next(new AppError("Invalid token", 401));
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch (error) {
    return next(new AppError("Invalid or expired token", 401));
  }
};

export const authorizeRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new AppError("You do not have permission to perform this action", 403)
      );
    }

    next();
  };
};
