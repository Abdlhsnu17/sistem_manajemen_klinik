import type { NextFunction, Request, Response } from "express";
import { error as logError } from "../config/logger";

interface AppError extends Error {
  statusCode?: number;
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ message: "Endpoint tidak ditemukan" })
}

export function errorHandler(err: AppError, req: Request, res: Response, _next: NextFunction) {
  const statusCode = err.statusCode || 500;
  const message = err.message || "Terjadi kesalahan internal pada server.";

  logError(`[${req.method}] ${req.path} >> StatusCode: ${statusCode}, Message: ${message}`, err.stack);

  res.status(statusCode).json({ message });
}
