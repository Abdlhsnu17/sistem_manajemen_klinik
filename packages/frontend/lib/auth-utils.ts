import { buildApiBaseUrl } from "./api-base"
import type { SafeUser, User } from "./auth-types"

const CURRENT_USER_KEY = "clinic_current_user"
const AUTH_TOKEN_KEY = "clinic_auth_token"
const API_BASE = buildApiBaseUrl(process.env.NEXT_PUBLIC_API_URL)

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

function setAuthToken(token: string): void {
  if (typeof window === "undefined") return
  localStorage.setItem(AUTH_TOKEN_KEY, token)
}

function clearAuthToken(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(AUTH_TOKEN_KEY)
}

type RequestBody = Record<string, unknown> | unknown[]
type RequestOptions = Omit<RequestInit, "body"> & {
  body?: BodyInit | RequestBody | null
}

function shouldSerializeBody(body: RequestOptions["body"]): body is RequestBody {
  if (body == null) return false
  if (typeof body === "string") return false
  if (body instanceof FormData) return false
  if (body instanceof URLSearchParams) return false
  if (body instanceof Blob) return false
  if (body instanceof ArrayBuffer) return false
  if (ArrayBuffer.isView(body)) return false
  return true
}

function sanitizeUser(user: User): SafeUser {
  const { password, ...rest } = user
  return rest
}

async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
  const token = getAuthToken()
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(init.headers ?? {}),
  }

  const body = shouldSerializeBody(init.body) ? JSON.stringify(init.body) : init.body

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      body,
    })
  } catch (error) {
    throw new Error("Tidak dapat terhubung ke server. Periksa kembali koneksi backend.")
  }

  const contentType = response.headers.get("content-type") ?? ""
  const isJson = contentType.includes("application/json")
  const payload = isJson ? await response.json() : null

  if (!response.ok) {
    if (response.status === 401) clearAuthToken()
    const message = payload?.message || "Permintaan gagal. Coba lagi."
    throw new Error(message)
  }

  return payload as T
}

export type RegisterPayload = {
  username: string
  password: string
  name: string
  email: string
  role: User["role"]
}

export type UpdateUserPayload = Partial<RegisterPayload>

export async function login(username: string, password: string): Promise<SafeUser> {
  const { user, token } = await request<{ user: User; token: string }>("/auth/login", {
    method: "POST",
    body: { username, password },
  })
  const safeUser = sanitizeUser(user)
  if (typeof window !== "undefined") {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(safeUser))
  }
  setAuthToken(token)
  return safeUser
}

export function logout(): void {
  if (typeof window === "undefined") return
  localStorage.removeItem(CURRENT_USER_KEY)
  clearAuthToken()
}

export function getCurrentUser(): SafeUser | null {
  if (typeof window === "undefined") return null
  const user = localStorage.getItem(CURRENT_USER_KEY)
  return user ? (JSON.parse(user) as SafeUser) : null
}

export function isAuthenticated(): boolean {
  return getCurrentUser() !== null
}

export function hasRole(allowedRoles: SafeUser["role"][]): boolean {
  const user = getCurrentUser()
  if (!user) return false
  return allowedRoles.includes(user.role)
}

export async function registerUser(payload: RegisterPayload): Promise<SafeUser> {
  const { user } = await request<{ user: User; token: string }>("/auth/register", {
    method: "POST",
    body: payload,
  })
  return sanitizeUser(user)
}

export async function requestPasswordReset(
  email: string
): Promise<{ token: string; message?: string }> {
  return request("/auth/request-password-reset", {
    method: "POST",
    body: { email },
  })
}

export async function resetPassword(
  token: string,
  password: string
): Promise<{ success: true; message?: string }> {
  return request("/auth/reset-password", {
    method: "POST",
    body: { token, password },
  })
}

export async function fetchUsers(): Promise<SafeUser[]> {
  const users = await request<User[]>("/users")
  return users.map(sanitizeUser)
}

export async function updateUser(id: string, payload: UpdateUserPayload): Promise<SafeUser> {
  const user = await request<User>(`/users/${id}`, {
    method: "PUT",
    body: payload,
  })
  return sanitizeUser(user)
}

export async function deleteUser(id: string): Promise<void> {
  await request(`/users/${id}`, {
    method: "DELETE",
  })
}
