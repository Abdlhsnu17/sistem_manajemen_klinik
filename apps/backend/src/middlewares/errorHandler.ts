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
  const requestId = req.headers["x-request-id"] ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  logError("Request gagal diproses", err, {
    requestId,
    method: req.method,
    path: req.originalUrl || req.path,
    statusCode,
    userId: req.user?.id ?? null,
    role: req.user?.role ?? null,
  });

  res.status(statusCode).json({ message, requestId });
}
