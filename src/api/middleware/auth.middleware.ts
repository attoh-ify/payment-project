import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../../config";
import { AppError } from "@payme/shared-lib";
import { USER_ROLE } from "../../types/dtos";

interface JwtPayload {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export const authMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError("Unauthorized: No token provided", 401));
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, config.jwt.secret) as JwtPayload;
    req.user = {
      id: decoded.id,
      email: decoded.email,
      name: `${decoded.firstName} ${decoded.lastName}`,
      role: decoded.role as USER_ROLE
    };
    next();
  } catch (error) {
    return next(new AppError("Unauthorized: Invalid token", 401));
  }
};