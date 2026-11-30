import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { validateLogin, validateSignup } from "./auth.validation";

const signup = async (body: any) => {
  const errors = validateSignup(body);
  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const name = body.name.trim();
  const email = body.email.trim();
  const role = body.role === undefined ? "attendee" : body.role;

  // check if the email is already used
  const existingUser = await pool.query(
    "SELECT id FROM users WHERE LOWER(email) = LOWER($1)",
    [email]
  );

  if (existingUser.rows.length > 0) {
    throw new AppError("Email is already registered", 409);
  }

  // never save the plain password
  const hashedPassword = await bcrypt.hash(body.password, 10);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role]
  );

  return result.rows[0];
};

const login = async (body: any) => {
  const errors = validateLogin(body);
  if (errors.length > 0) {
    throw new AppError("Validation Error", 400, errors);
  }

  const result = await pool.query(
    "SELECT * FROM users WHERE LOWER(email) = LOWER($1)",
    [body.email.trim()]
  );

  // same message for wrong email and wrong password
  if (result.rows.length === 0) {
    throw new AppError("Invalid email or password", 401);
  }

  const user = result.rows[0];

  const isPasswordCorrect = await bcrypt.compare(body.password, user.password);
  if (!isPasswordCorrect) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions["expiresIn"],
  });

  return {
    token: token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authServices = {
  signup,
  login,
};
