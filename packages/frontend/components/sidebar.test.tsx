import { describe, expect, it, vi, beforeEach, afterEach } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"
import Sidebar from "./sidebar"

afterEach(() => {
  cleanup()
})

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock("next/image", () => ({
  default: (props: any) => <img {...props} />,
}))

const mockGetCurrentUser = vi.fn()
vi.mock("@/lib/auth-utils", () => ({
  getCurrentUser: () => mockGetCurrentUser(),
  logout: vi.fn(),
}))

describe("Sidebar", () => {
  beforeEach(() => {
    mockGetCurrentUser.mockReset()
  })

  it("menampilkan menu sesuai role admin (akses penuh)", () => {
    mockGetCurrentUser.mockReturnValue({ name: "Admin Klinik", role: "admin" })
    render(<Sidebar />)
    expect(screen.getByText("Dashboard")).toBeInTheDocument()
    expect(screen.getByText("Dokter")).toBeInTheDocument()
    expect(screen.getByText("Pengguna")).toBeInTheDocument()
  })

  it("menyembunyikan menu yang tidak diizinkan untuk role apoteker", () => {
    mockGetCurrentUser.mockReturnValue({ name: "Apoteker", role: "apoteker" })
    render(<Sidebar />)
    expect(screen.getByText("Farmasi")).toBeInTheDocument()
    expect(screen.queryByText("Dokter")).not.toBeInTheDocument()
    expect(screen.queryByText("Pengguna")).not.toBeInTheDocument()
  })

  it("menampilkan fitur dasar untuk role pasien", () => {
    mockGetCurrentUser.mockReturnValue({ name: "Pasien", role: "pasien" })
    render(<Sidebar />)
    expect(screen.getByText("Dashboard")).toBeInTheDocument()
    expect(screen.getByText("Dokter")).toBeInTheDocument()
    expect(screen.getByText("Layanan")).toBeInTheDocument()
    expect(screen.queryByText("Pengguna")).not.toBeInTheDocument()
  })

  it("tidak menampilkan menu apa pun jika user null", () => {
    mockGetCurrentUser.mockReturnValue(null)
    render(<Sidebar />)
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument()
  })

  it("meminimize panel user dan menyisakan tombol keluar berbentuk ikon saat collapsed", () => {
    mockGetCurrentUser.mockReturnValue({ name: "Admin Klinik", role: "admin" })
    render(<Sidebar collapsed />)

    expect(screen.queryByText("Admin Klinik")).not.toBeInTheDocument()

    const logoutButton = screen.getByRole("button", { name: "Keluar" })
    expect(logoutButton).toHaveClass("md:w-11")
    expect(logoutButton).toHaveClass("md:h-11")
  })
})
