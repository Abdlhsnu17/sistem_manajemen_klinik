import request from "supertest"
import { createApp } from "../index"
import { AuthService } from "../services/authService"

jest.mock("../services/authService")

const mockedAuthService = AuthService as jest.Mocked<typeof AuthService>

describe("Auth routes", () => {
  const app = createApp()

  describe("POST /api/auth/login", () => {
    it("menolak request tanpa username/password", async () => {
      const res = await request(app).post("/api/auth/login").send({})
      expect(res.status).toBe(400)
      expect(res.body.message).toBeDefined()
    })

    it("menolak kredensial yang tidak valid", async () => {
      mockedAuthService.findUserByUsername.mockResolvedValue(null)
      const res = await request(app)
        .post("/api/auth/login")
        .send({ username: "unknown", password: "secret123" })
      expect(res.status).toBe(401)
    })
  })

  describe("POST /api/auth/register", () => {
    it("menolak password yang terlalu pendek", async () => {
      const res = await request(app).post("/api/auth/register").send({
        username: "budi",
        password: "123",
        name: "Budi",
        email: "budi@example.com",
        role: "resepsionis",
      })
      expect(res.status).toBe(400)
    })

    it("menolak email yang tidak valid", async () => {
      const res = await request(app).post("/api/auth/register").send({
        username: "budi",
        password: "rahasia123",
        name: "Budi",
        email: "bukan-email",
        role: "resepsionis",
      })
      expect(res.status).toBe(400)
    })

    it("berhasil registrasi dengan data valid", async () => {
      mockedAuthService.userExists.mockResolvedValue(false)
      mockedAuthService.createUser.mockResolvedValue(undefined)
      const res = await request(app).post("/api/auth/register").send({
        username: "budi",
        password: "rahasia123",
        name: "Budi",
        email: "budi@example.com",
        role: "resepsionis",
      })
      expect(res.status).toBe(201)
      expect(res.body.user.username).toBe("budi")
      expect(res.body.user.role).toBe("pasien")
      expect(res.body.user.password).toBeUndefined()
      expect(res.body.token).toBeUndefined()
      expect(res.headers["set-cookie"]?.[0]).toContain("clinic_auth_token=")
      expect(mockedAuthService.createUser).toHaveBeenCalledWith(
        expect.objectContaining({ username: "budi", role: "pasien" })
      )
    })
  })
})
