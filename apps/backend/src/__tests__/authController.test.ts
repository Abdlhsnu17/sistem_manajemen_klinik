import request from "supertest"
import bcrypt from "bcryptjs"
import { createApp } from "../index"
import { AuthService } from "../services/authService"

jest.mock("../services/authService")

const mockedAuthService = AuthService as jest.Mocked<typeof AuthService>

describe("Auth routes", () => {
  const app = createApp()

  describe("POST /api/auth/login", () => {
    it("menolak request tanpa NIP/password", async () => {
      const res = await request(app).post("/api/auth/login").send({})
      expect(res.status).toBe(400)
      expect(res.body.error.message).toBeDefined()
    })

    it("menolak kredensial yang tidak valid", async () => {
      mockedAuthService.findUserByLogin.mockResolvedValue(null)
      const res = await request(app)
        .post("/api/auth/login")
        .send({ nip: "PGW-999", password: "secret123" })
      expect(res.status).toBe(401)
    })

    it("berhasil login dengan password bcrypt", async () => {
      const hashedPassword = await bcrypt.hash("secret123", 10)
      mockedAuthService.findUserByLogin.mockResolvedValue({
        id: "user-1",
        nip: "ADM-001",
        name: "Admin",
        email: "admin@example.com",
        role: "admin",
        password: hashedPassword,
        createdAt: new Date().toISOString(),
      })

      const res = await request(app)
        .post("/api/auth/login")
        .send({ nip: "ADM-001", password: "secret123" })

      expect(res.status).toBe(200)
      expect(res.body.data.user.nip).toBe("ADM-001")
      expect(res.body.data.user.password).toBeUndefined()
      expect(mockedAuthService.updateUserPassword).not.toHaveBeenCalled()
    })

    it("menerima email sebagai identitas login", async () => {
      const hashedPassword = await bcrypt.hash("secret123", 10)
      mockedAuthService.findUserByLogin.mockResolvedValue({
        id: "user-email",
        nip: "ADM-001",
        name: "Admin",
        email: "admin@example.com",
        role: "admin",
        password: hashedPassword,
        createdAt: new Date().toISOString(),
      })

      const res = await request(app)
        .post("/api/auth/login")
        .send({ nip: " admin@example.com ", password: "secret123" })

      expect(res.status).toBe(200)
      expect(mockedAuthService.findUserByLogin).toHaveBeenCalledWith("admin@example.com")
      expect(res.body.data.user.email).toBe("admin@example.com")
    })

    it("migrasi password plaintext lama setelah login berhasil", async () => {
      mockedAuthService.findUserByLogin.mockResolvedValue({
        id: "user-legacy",
        nip: "ADM-001",
        name: "Admin",
        email: "admin@example.com",
        role: "admin",
        password: "admin123",
        createdAt: new Date().toISOString(),
      })
      mockedAuthService.updateUserPassword.mockResolvedValue(undefined)

      const res = await request(app)
        .post("/api/auth/login")
        .send({ nip: "ADM-001", password: "admin123" })

      expect(res.status).toBe(200)
      expect(mockedAuthService.updateUserPassword).toHaveBeenCalledWith("user-legacy", expect.stringMatching(/^\$2/))
    })

    it("menolak login bila bcrypt hash tersimpan tidak cocok dengan password", async () => {
      // Hash bcrypt yang valid tetapi BUKAN untuk "admin123". Sistem tidak boleh
      // "memperbaiki" hash yang tidak cocok — itu akan membuka celah login dengan
      // password default terhadap akun yang hash-nya sudah berubah.
      mockedAuthService.findUserByLogin.mockResolvedValue({
        id: "usr-admin-001",
        nip: "ADM-001",
        name: "Admin Utama",
        email: "admin@klinik.com",
        role: "admin",
        password: "$2a$10$8.O3..p5.jP9P/Vn2AfA5.gY.xIS2iWJSLASGk5O02Yk5dI/fXGgG",
        createdAt: new Date().toISOString(),
      })
      mockedAuthService.updateUserPassword.mockResolvedValue(undefined)

      const res = await request(app)
        .post("/api/auth/login")
        .send({ nip: "ADM-001", password: "admin123" })

      expect(res.status).toBe(401)
      expect(mockedAuthService.updateUserPassword).not.toHaveBeenCalled()
    })
  })

  describe("POST /api/auth/register", () => {
    it("menolak password yang terlalu pendek", async () => {
      const res = await request(app).post("/api/auth/register").send({
        nip: "PGW-001",
        password: "123",
        name: "Budi",
        email: "budi@example.com",
        role: "umum",
      })
      expect(res.status).toBe(400)
    })

    it("menolak email yang tidak valid", async () => {
      const res = await request(app).post("/api/auth/register").send({
        nip: "PGW-001",
        password: "rahasia123",
        name: "Budi",
        email: "bukan-email",
        role: "umum",
      })
      expect(res.status).toBe(400)
    })

    it("berhasil registrasi dengan data valid", async () => {
      mockedAuthService.userExists.mockResolvedValue(false)
      mockedAuthService.createUser.mockResolvedValue(undefined)
      const res = await request(app).post("/api/auth/register").send({
        nip: "PGW-001",
        password: "rahasia123",
        name: "Budi",
        email: "budi@example.com",
        role: "umum",
      })
      expect(res.status).toBe(201)
      expect(res.body.data.user.nip).toBe("PGW-001")
      expect(res.body.data.user.role).toBe("umum")
      expect(res.body.data.user.password).toBeUndefined()
      expect(res.body.data.token).toBeUndefined()
      expect(res.headers["set-cookie"]?.[0]).toContain("clinic_auth_token=")
      expect(mockedAuthService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ nip: "PGW-001", role: "umum" })
      )
    })
  })
})
