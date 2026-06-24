import type { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import { JWT_EXPIRES_IN, JWT_SECRET } from "../config/appConfig"
import type { User } from "../types"

export interface AuthTokenPayload {
  id: string
  username: string
  role: User["role"]
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload
    }
  }
}

export function signAuthToken(user: Pick<User, "id" | "username" | "role">): string {
  const payload: AuthTokenPayload = { id: user.id, username: user.username, role: user.role }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN } as jwt.SignOptions)
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined
  if (!token) {
    return res.status(401).json({ message: "Token akses diperlukan" })
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET) as AuthTokenPayload
    next()
  } catch {
    return res.status(401).json({ message: "Token akses tidak valid atau sudah kedaluwarsa" })
  }
}

export function requireRole(...roles: User["role"][]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Anda tidak memiliki akses untuk aksi ini" })
    }
    next()
  }
}
