import type { NextFunction, Request, Response } from "express";
import { error as logError, warn as logWarn } from "../config/logger";
import { sendError } from "../utils/apiResponse";

interface AppError extends Error {
  statusCode?: number;
}

function getPublicErrorMessage(err: AppError, statusCode: number): string {
  const message = err.message?.trim()

  if (statusCode >= 500) {
    return "Terjadi kesalahan internal pada server. Silakan coba lagi.";
  }

  if (message) {
    return message;
  }

  if (statusCode === 404) return "Data yang diminta tidak ditemukan.";
  if (statusCode === 401) return "Sesi Anda telah berakhir. Silakan masuk kembali.";
  if (statusCode === 403) return "Anda tidak memiliki izin untuk melakukan aksi ini.";
  if (statusCode === 409) return "Data sudah ada atau terjadi konflik. Muat ulang lalu coba lagi.";
  if (statusCode === 422 || statusCode === 400) return "Data belum valid. Periksa kembali isian Anda.";

  return "Terjadi kesalahan. Silakan coba lagi.";
}

export function notFoundHandler(req: Request, res: Response) {
  sendError(res, 404, { code: "NOT_FOUND", message: "Endpoint tidak ditemukan" })
}

export function errorHandler(err: AppError, req: Request, res: Response, _next: NextFunction) {
  const statusCode = err.statusCode || 500;
  const message = getPublicErrorMessage(err, statusCode);
  const requestId = req.requestId ?? req.headers["x-request-id"] ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  const logContext = {
    requestId,
    method: req.method,
    path: req.originalUrl || req.path,
    statusCode,
    userId: req.user?.id ?? null,
    role: req.user?.role ?? null,
  }

  if (statusCode >= 500) {
    logError("Request gagal diproses", err, logContext)
  } else {
    // Penolakan 4xx adalah hasil request yang sudah diperkirakan (misalnya sesi
    // belum ada/kedaluwarsa), bukan kegagalan proses backend. Catat tanpa stack
    // trace dan tanpa mengirimnya ke stderr sebagai error merah.
    logWarn("Request ditolak", { ...logContext, message: err.message })
  }

  const errorCode = statusCode >= 500 ? "INTERNAL_SERVER_ERROR" : `HTTP_${statusCode}`
  sendError(res, statusCode, { code: errorCode, message })
}
