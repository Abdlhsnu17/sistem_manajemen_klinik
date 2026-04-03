import bcrypt from "bcryptjs"
import type { Request, Response } from "express"
import { AuthService } from "../services/authService"
import { generateId, now, sanitizeUser } from "../utils"
import type { User } from "../types"

export class AuthController {
  static async login(req: Request, res: Response) {
    const { username, password } = req.body as { username?: string; password?: string }
    if (!username || !password) {
      return res.status(400).json({ message: "Username dan password dibutuhkan" })
    }

    try {
      const found = await AuthService.findUserByUsername(username)
      if (!found) return res.status(401).json({ message: "Kredensial tidak valid" })

      const passwordMatch = await bcrypt.compare(password, found.password)
      if (!passwordMatch) return res.status(401).json({ message: "Kredensial tidak valid" })

      return res.json(sanitizeUser(found))
    } catch (error) {
      console.error("/auth/login error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async register(req: Request, res: Response) {
    const { username, password, name, email, role } = req.body as Partial<User>
    if (!username || !password || !name || !email || !role) {
      return res.status(400).json({ message: "Lengkapi semua data pengguna" })
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter" })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Email tidak valid" })
    }
    try {
      const exists = await AuthService.userExists(username, email)
      if (exists) {
        return res.status(409).json({ message: "Username atau email sudah terdaftar" })
      }
      const id = generateId()
      const createdAt = now()
      const hashedPassword = await bcrypt.hash(password, 10)
      const newUser: User = { id, username, password: hashedPassword, name, email, role: role as User["role"], createdAt }
      await AuthService.createUser(newUser)
      return res.status(201).json(sanitizeUser(newUser))
    } catch (error) {
      console.error("/auth/register error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async requestPasswordReset(req: Request, res: Response) {
    const { email } = req.body as { email?: string }
    if (!email) {
      return res.status(400).json({ message: "Email dibutuhkan" })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Email tidak valid" })
    }
    try {
      const userRow = await AuthService.findUserByEmail(email)
      if (!userRow) return res.status(404).json({ message: "Email tidak ditemukan" })

      const payload = await AuthService.createPasswordResetRequest(userRow)
      return res.status(201).json({ token: payload.token })
    } catch (error) {
      console.error("/auth/request-password-reset error", error)
      return res.status(500).json({ message: "Internal server error" })
    }
  }

  static async resetPassword(req: Request, res: Response) {
    const { token, password } = req.body as { token?: string; password?: string }
    if (!token || !password) {
      return res.status(400).json({ message: "Token dan password dibutuhkan" })
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter" })
    }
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
}
