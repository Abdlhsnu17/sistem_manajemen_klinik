import { beforeEach, describe, expect, it } from "vitest"

import {
  canRoleAccessPath,
  getDefaultRoleAccessSettings,
  loadRoleAccessSettings,
  ROLE_ACCESS_STORAGE_KEY,
  saveRoleAccessSettings,
} from "./role-access"

describe("role access settings", () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("menggunakan aturan modul bawaan untuk setiap role", () => {
    const defaults = getDefaultRoleAccessSettings()

    expect(defaults.admin).toContain("/pengguna")
    expect(defaults.dokter).toContain("/pemeriksaan")
    expect(defaults.dokter).not.toContain("/pengguna")
    expect(defaults.umum).not.toContain("/laboratorium")
  })

  it("menolak modul di luar batas role yang sudah diterapkan", () => {
    const saved = saveRoleAccessSettings({
      dokter: ["/dashboard", "/pengguna", "/farmasi"],
    })

    expect(saved.dokter).toEqual(["/dashboard"])
    expect(canRoleAccessPath("dokter", "/dashboard", saved)).toBe(true)
    expect(canRoleAccessPath("dokter", "/pengguna", saved)).toBe(false)
  })

  it("selalu mempertahankan akses admin ke pengelolaan pengguna", () => {
    const saved = saveRoleAccessSettings({ admin: [] })

    expect(saved.admin).toEqual(["/pengguna"])
    expect(canRoleAccessPath("admin", "/pengguna", saved)).toBe(true)
    expect(JSON.parse(window.localStorage.getItem(ROLE_ACCESS_STORAGE_KEY) ?? "{}")).toEqual(saved)
    expect(loadRoleAccessSettings()).toEqual(saved)
  })
})
