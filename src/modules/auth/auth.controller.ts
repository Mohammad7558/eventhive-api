import { NextFunction, Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse";
import { authServices } from "./auth.service";

const signup = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body || {};
    const user = await authServices.signup(body);

    sendResponse(res, 201, "User registered successfully", user);
  } catch (error) {
    next(error);
  }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body || {};
    const result = await authServices.login(body);

    sendResponse(res, 200, "Login successful", result);
  } catch (error) {
    next(error);
  }
};

export const authControllers = {
  signup,
  login,
};
