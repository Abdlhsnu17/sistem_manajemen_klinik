import type { NextFunction, Request, Response } from "express"

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ message: "Endpoint tidak ditemukan" })
}

export function errorHandler(err: Error, _req: Request, res: Response, _next: NextFunction) {
  console.error("[errorHandler]", err)
  res.status(500).json({ message: "Internal server error" })
}
