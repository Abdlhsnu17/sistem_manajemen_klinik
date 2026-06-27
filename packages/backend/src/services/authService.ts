import db from "../config/mysqlClient"
import { readCollection, writeCollection } from "../models/store"
import type { PasswordResetRequest, User } from "../types"
import { generateId, now } from "../utils"

type CreateUserPayload = Pick<User, "username" | "password" | "name" | "email" | "role">
type UpdateUserPayload = Partial<CreateUserPayload>

function toMysqlDatetime(value?: string) {
  return value
    ? new Date(value).toISOString().slice(0, 19).replace("T", " ")
    : new Date().toISOString().slice(0, 19).replace("T", " ")
}

export class AuthService {
  static async listUsers(): Promise<User[]> {
    try {
      const [rows] = await db.query("SELECT * FROM users ORDER BY createdAt DESC")
      return rows as User[]
    } catch (error) {
      console.warn("[AuthService] mysql users list failed", (error as Error)?.message ?? error)
    }

    return await readCollection("users")
  }

  static async findUserById(id: string): Promise<User | null> {
    try {
      const [rows] = await db.query("SELECT * FROM users WHERE id = ? LIMIT 1", [id])
      const found = (rows as User[])[0]
      if (found) return found
    } catch (error) {
      console.warn("[AuthService] mysql id lookup failed", (error as Error)?.message ?? error)
    }

    const users = await readCollection("users")
    return users.find((u) => u.id === id) || null
  }

  static async findUserByUsername(username: string): Promise<User | null> {
    try {
      const [rows] = await db.query("SELECT * FROM users WHERE username = ? LIMIT 1", [username])
      const found = (rows as any[])[0]
      if (found) return found
    } catch (error) {
      console.warn("[AuthService] mysql username lookup failed", (error as Error)?.message ?? error)
    }

    const users = await readCollection("users")
    return users.find((u) => u.username === username) || null
  }

  static async findUserByEmail(email: string): Promise<User | null> {
    try {
      const [rows] = await db.query("SELECT * FROM users WHERE email = ? LIMIT 1", [email])
      const found = (rows as any[])[0]
      if (found) return found
    } catch (error) {
      console.warn("[AuthService] mysql email lookup failed", (error as Error)?.message ?? error)
    }

    const users = await readCollection("users")
    return users.find((u) => u.email === email) || null
  }

  static async userExists(username: string, email: string): Promise<boolean> {
    try {
      const [rows] = await db.query("SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1", [username, email])
      if ((rows as any[]).length > 0) return true
    } catch (error) {
      console.warn("[AuthService] mysql user existence check failed", (error as Error)?.message ?? error)
    }

    const users = await readCollection("users")
    return users.some((u) => u.username === username || u.email === email)
  }

  static async createUser(user: User): Promise<void> {
    try {
      await db.query(
        "INSERT INTO users (id, username, name, email, role, password, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [user.id, user.username, user.name, user.email, user.role, user.password, toMysqlDatetime(user.createdAt)]
      )
    } catch (error) {
      console.warn("[AuthService] mysql create user failed", (error as Error)?.message ?? error)
    }

    await this.syncCollectionStore(user)
  }

  static async createUserWithPassword(payload: CreateUserPayload, hashedPassword: string): Promise<User> {
    const exists = await this.userExists(payload.username, payload.email)
    if (exists) {
      throw new Error("Username atau email sudah terdaftar")
    }

    const user: User = {
      id: generateId(),
      username: payload.username,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      password: hashedPassword,
      createdAt: now(),
    }
    await this.createUser(user)
    return user
  }

  static async updateUser(userId: string, payload: UpdateUserPayload): Promise<User | null> {
    const existing = await this.findUserById(userId)
    if (!existing) return null

    const updated: User = {
      ...existing,
      ...(payload.username !== undefined ? { username: payload.username } : {}),
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.email !== undefined ? { email: payload.email } : {}),
      ...(payload.role !== undefined ? { role: payload.role } : {}),
      ...(payload.password !== undefined ? { password: payload.password } : {}),
    }

    try {
      await db.query("UPDATE users SET username = ?, name = ?, email = ?, role = ?, password = ? WHERE id = ?", [
        updated.username,
        updated.name,
        updated.email,
        updated.role,
        updated.password,
        userId,
      ])
    } catch (error) {
      console.warn("[AuthService] mysql update user failed", (error as Error)?.message ?? error)
    }

    await this.syncCollectionStore(updated)
    return updated
  }

  static async deleteUser(userId: string): Promise<boolean> {
    const existing = await this.findUserById(userId)
    if (!existing) return false

    try {
      await db.query("DELETE FROM users WHERE id = ?", [userId])
    } catch (error) {
      console.warn("[AuthService] mysql delete user failed", (error as Error)?.message ?? error)
    }

    const users = await readCollection("users")
    await writeCollection(
      "users",
      users.filter((user) => user.id !== userId)
    )
    return true
  }

  static async updateUserPassword(userId: string, password: string): Promise<void> {
    try {
      await db.query("UPDATE users SET password = ? WHERE id = ?", [password, userId])
    } catch (error) {
      console.warn("[AuthService] mysql password update failed", (error as Error)?.message ?? error)
    }

    const users = await readCollection("users")
    const idx = users.findIndex((u) => u.id === userId)
    if (idx !== -1) {
      users[idx].password = password
      await writeCollection("users", users)
    }
  }

  static async createPasswordResetRequest(user: User): Promise<PasswordResetRequest> {
    const requests = await readCollection("passwordResetRequests")
    const payload: PasswordResetRequest = {
      id: generateId(),
      userId: user.id,
      email: user.email,
      token: generateId().slice(0, 12),
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      used: false,
      createdAt: now(),
    }
    await writeCollection("passwordResetRequests", [...requests, payload])
    return payload
  }

  static async getValidPasswordResetRequest(token: string): Promise<PasswordResetRequest | null> {
    const requests = await readCollection("passwordResetRequests")
    const entry = requests.find(
      (item) => item.token === token && !item.used && new Date(item.expiresAt) > new Date()
    )
    return entry || null
  }

  static async markPasswordResetRequestUsed(requestId: string): Promise<void> {
    const requests = await readCollection("passwordResetRequests")
    const idx = requests.findIndex((item) => item.id === requestId)
    if (idx === -1) return
    requests[idx].used = true
    await writeCollection("passwordResetRequests", requests)
  }

  private static async syncCollectionStore(user: User) {
    try {
      const users = await readCollection("users")
      const next = [...users.filter((entry) => entry.id !== user.id), user]
      await writeCollection("users", next)
    } catch (error) {
      console.warn(
        "[AuthService] syncing users collection failed",
        (error as Error)?.message ?? error
      )
    }
  }
}
