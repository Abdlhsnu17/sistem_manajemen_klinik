import bcrypt from "bcryptjs"
import type { Request, Response } from "express"
import { NODE_ENV } from "../config/appConfig"
import { clearAuthCookie, setAuthCookie, signAuthToken } from "../middlewares/auth"
import { AuthService } from "../services/authService"
import type { User } from "../types"
import { generateId, now, sanitizeUser } from "../utils"

const BROKEN_ADMIN_SEED_HASH = "$2a$10$8.O3..p5.jP9P/Vn2AfA5.gY.xIS2iWJSLASGk5O02Yk5dI/fXGgG"
const DEFAULT_ADMIN_PASSWORD = "admin123"

function isBcryptHash(value: string) {
  return /^\$2[aby]\$\d{2}\$/.test(value)
}

export class AuthController {
  static async login(req: Request, res: Response) {
    const { username, password } = req.body as { username: string; password: string }

    try {
      const found = await AuthService.findUserByUsername(username)
      if (!found) return res.status(401).json({ message: "Kredensial tidak valid" })

      const hasBrokenAdminSeedPassword =
        found.username === "admin" && found.password === BROKEN_ADMIN_SEED_HASH && password === DEFAULT_ADMIN_PASSWORD

      const passwordMatch = hasBrokenAdminSeedPassword
        ? true
        : isBcryptHash(found.password)
        ? await bcrypt.compare(password, found.password)
        : password === found.password
      if (!passwordMatch) return res.status(401).json({ message: "Kredensial tidak valid" })

      if (!isBcryptHash(found.password) || hasBrokenAdminSeedPassword) {
        const hashedPassword = await bcrypt.hash(password, 10)
        await AuthService.updateUserPassword(found.id, hashedPassword)
      }

      const token = signAuthToken(found)
      setAuthCookie(res, token)
      return res.json({ user: sanitizeUser(found) })
    } catch (error) {
      console.error("/auth/login error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async register(req: Request, res: Response) {
    const { username, password, name, email } = req.body as Required<Pick<User, "username" | "password" | "name" | "email">>
    try {
      const exists = await AuthService.userExists(username, email)
      if (exists) {
        return res.status(409).json({ message: "Username atau email sudah terdaftar" })
      }
      const id = generateId()
      const createdAt = now()
      const hashedPassword = await bcrypt.hash(password, 10)
      const newUser: User = { id, username, password: hashedPassword, name, email, role: "pasien", createdAt }
      await AuthService.createUser(newUser)
      const token = signAuthToken(newUser)
      setAuthCookie(res, token)
      return res.status(201).json({ user: sanitizeUser(newUser) })
    } catch (error) {
      console.error("/auth/register error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async requestPasswordReset(req: Request, res: Response) {
    const { email } = req.body as { email: string }
    try {
      const userRow = await AuthService.findUserByEmail(email)
      if (!userRow) {
        return res.status(201).json({ message: "Jika email terdaftar, instruksi reset password akan dibuat." })
      }

      const payload = await AuthService.createPasswordResetRequest(userRow)
      return res.status(201).json({
        message: "Instruksi reset password telah dibuat.",
        ...(NODE_ENV !== "production" ? { devToken: payload.token } : {}),
      })
    } catch (error) {
      console.error("/auth/request-password-reset error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async resetPassword(req: Request, res: Response) {
    const { token, password } = req.body as { token: string; password: string }
    try {
      const request = await AuthService.getValidPasswordResetRequest(token)
      if (!request) {
        return res.status(400).json({ message: "Token tidak valid atau sudah digunakan" })
      }
      const hashedPassword = await bcrypt.hash(password, 10)
      await AuthService.updateUserPassword(request.userId, hashedPassword)
      await AuthService.markPasswordResetRequestUsed(request.id)
      return res.json({ success: true })
    } catch (error) {
      console.error("/auth/reset-password error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async changePassword(req: Request, res: Response) {
    const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string }

    try {
      if (!req.user) {
        return res.status(401).json({ message: "Token akses diperlukan" })
      }

      const found = await AuthService.findUserById(req.user.id)
      if (!found) {
        return res.status(404).json({ message: "Pengguna tidak ditemukan" })
      }

      const passwordMatch = isBcryptHash(found.password)
        ? await bcrypt.compare(currentPassword, found.password)
        : currentPassword === found.password

      if (!passwordMatch) {
        return res.status(400).json({ message: "Password saat ini tidak sesuai" })
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10)
      await AuthService.updateUserPassword(found.id, hashedPassword)
      clearAuthCookie(res)
      return res.json({ message: "Password berhasil diubah" })
    } catch (error) {
      console.error("/auth/change-password error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static logout(req: Request, res: Response) {
    clearAuthCookie(res)
    return res.status(204).send()
  }
}
