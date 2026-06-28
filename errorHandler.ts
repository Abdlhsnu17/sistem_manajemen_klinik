import { type NextFunction, type Request, type Response } from "express";
import { logger } from "../config/logger";

interface AppError extends Error {
  statusCode?: number;
}

/**
 * Global error handling middleware.
 * Catches errors and sends a standardized JSON response.
 */
export const errorHandler = (
  err: AppError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Terjadi kesalahan internal pada server.";

  logger.error(`[${req.method}] ${req.path} >> StatusCode: ${statusCode}, Message: ${message}`);

  res.status(statusCode).json({ message });
};