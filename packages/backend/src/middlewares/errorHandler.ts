import type { NextFunction, Request, Response } from "express"

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ message: "Endpoint tidak ditemukan" })
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  const statusCode = "statusCode" in err && typeof err.statusCode === "number" ? err.statusCode : 500
  const message = statusCode === 500 ? "Internal server error" : err.message

  console.error("[errorHandler]", err)
  res.status(statusCode).json({ message })
}
