"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { useThemeMode } from "@/components/theme-mode-provider"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  Settings,
  Building2,
  Save,
  RefreshCcw,
  Palette,
  CheckCircle2,
  Shield,
  Banknote,
} from "lucide-react"
import { getCurrentUser } from "@/lib/auth-utils"
import type { ClinicSetting, Service } from "@/lib/auth-types"
import { formatCurrency, getClinicSettings, getServices, updateClinicSetting } from "@/lib/clinic-utils"

type ClinicSettingsPayload = Omit<ClinicSetting, "id" | "createdAt" | "updatedAt">

const DEFAULT_SETTINGS: ClinicSettingsPayload = {
  name: "Klinik Anda",
  address: "Jl. Kesehatan No. 123, Jakarta Selatan",
  phone: "021-12345678",
  email: "info@kliniksehat.com",
  operationalHours: "Senin - Sabtu: 08:00 - 20:00",
  description: "Klinik kesehatan terpercaya dengan layanan profesional dan peralatan modern.",
}

const toPayload = (record: ClinicSetting): ClinicSettingsPayload => ({
  name: record.name,
  address: record.address,
  phone: record.phone,
  email: record.email,
  operationalHours: record.operationalHours,
  description: record.description,
})

const PAYMENT_METHOD_OVERVIEW = [
  {
    id: "tunai",
    title: "Tunai / Cash",
    description:
      "Pembayaran langsung di loket tanpa tautan luar. Cocok untuk pasien umum yang membawa uang tunai.",
    badge: "Tunai",
    hint: "Pastikan layanan dan obat tercatat di rekam medis sebelum mencetak kwitansi.",
  },
  {
    id: "transfer",
    title: "Transfer Bank / HIMBARA",
    description:
      "Nomor rekening HIMBARA atau swasta (BSI, Mandiri, BRI, BNI, BCA) tersedia di meja kasir.",
    badge: "Elektronik",
    hint: "Simpan bukti transfer dan tambahkan ke catatan rekam medis pasien.",
  },
  {
    id: "qris",
    title: "QRIS Klinik",
    description:
      "Scan QRIS untuk pembayaran cepat lewat e-wallet yang terdaftar di sistem bank Indonesia.",
    badge: "Digital",
    hint: "Tampilkan QRIS pada layar kasir begitu total tagihan sudah muncul di rekam medis.",
  },
  {
    id: "asuransi-swasta",
    title: "Asuransi Swasta",
    description:
      "Terima klaim dari Allianz, Prudential, Manulife, Astra Life, AXA, dan mitra swasta lainnya.",
    badge: "Rekanan",
    hint: "Pastikan nomor polis dan diagnosa tercatat dengan lengkap saat membuat rekam medis.",
  },
  {
    id: "bpjs",
    title: "BPJS Kesehatan",
    description:
      "Verifikasi nomor peserta dan kepesertaan aktif sebelum memproses klaim BPJS.",
    badge: "Publik",
    hint: "Gunakan rujukan dan diagnosa resmi agar dana klaim dapat diproses lancar.",
  },
]

const THEME_OPTIONS = [
  { label: "Ikuti sistem", value: "system" },
  { label: "Terang", value: "light" },
  { label: "Gelap", value: "dark" },
]

export default function PengaturanPage() {
  const router = useRouter()
  const [settings, setSettings] = useState<ClinicSettingsPayload>(DEFAULT_SETTINGS)
  const [settingsId, setSettingsId] = useState<string | null>(null)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [isLoadingSettings, setIsLoadingSettings] = useState(true)
  const [isSaved, setIsSaved] = useState(false)
  const [services, setServices] = useState<Service[]>([])
  const currentUser = getCurrentUser()
  const { theme, resolvedTheme, setTheme, isReady: isThemeReady } = useThemeMode()

  useEffect(() => {
    if (!currentUser || currentUser.role !== "admin") {
      router.push("/dashboard")
    }
  }, [router, currentUser])

  useEffect(() => {
    let isMounted = true
    setIsLoadingSettings(true)
    setSettingsError(null)

    getClinicSettings()
      .then((data) => {
        if (!isMounted || data.length === 0) return
        const [record] = data
        setSettings(toPayload(record))
        setSettingsId(record.id)
      })
      .catch((error) => {
        if (!isMounted) return
        setSettingsError((error as Error).message || "Gagal memuat pengaturan klinik.")
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingSettings(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    let isMounted = true

    getServices().then((data) => {
      if (isMounted) {
        setServices(data)
      }
    })

    return () => {
      isMounted = false
    }
  }, [])

  const handleSave = async () => {
    if (!settingsId) {
      alert("Pengaturan belum siap. Coba lagi sebentar.")
      return
    }

    try {
      const updated = await updateClinicSetting(settingsId, settings)
      setSettings(toPayload(updated))
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 3000)
    } catch (error) {
      const message = (error as Error)?.message || "Gagal menyimpan pengaturan klinik."
      alert(message)
    }
  }

  const handleReset = async () => {
    if (!settingsId) return
    if (!confirm("Apakah Anda yakin ingin mengembalikan ke pengaturan default?")) return

    try {
      const updated = await updateClinicSetting(settingsId, DEFAULT_SETTINGS)
      setSettings(toPayload(updated))
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 3000)
    } catch (error) {
      const message = (error as Error)?.message || "Gagal mengembalikan pengaturan default."
      alert(message)
    }
  }

  const handleClearData = () => {
    if (confirm("PERINGATAN: Tindakan ini akan menghapus SEMUA data klinik. Lanjutkan?")) {
      if (confirm("Konfirmasi ulang: tindakan ini tidak dapat dibatalkan.")) {
        if (typeof window !== "undefined") {
          localStorage.removeItem("clinic_patients")
          localStorage.removeItem("clinic_appointments")
          localStorage.removeItem("clinic_medical_records")
        }
        alert("Semua data telah dihapus.")
        router.push("/dashboard")
      }
    }
  }

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Pengaturan</h1>
        <p className="text-muted-foreground text-sm">
          Konfigurasi sistem dan tema aplikasi
        </p>
      </div>

      {settingsError && (
        <Alert className="bg-destructive/10 border-destructive">
          <AlertDescription className="text-destructive">{settingsError}</AlertDescription>
        </Alert>
      )}

      {isSaved && (
        <Alert className="bg-chart-2/10 border-chart-2">
          <CheckCircle2 className="h-4 w-4 text-chart-2" />
          <AlertDescription className="text-chart-2">
            Pengaturan berhasil disimpan
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6">
        {/* Clinic Profile */}
        <Card className="bg-white text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Profil Klinik
            </CardTitle>
            <CardDescription>Informasi dasar tentang klinik Anda</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nama Klinik</Label>
                <Input
                  id="name"
                  value={settings.name}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">No. Telepon</Label>
                <Input
                  id="phone"
                  value={settings.phone}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={settings.email}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="operationalHours">Jam Operasional</Label>
                <Input
                  id="operationalHours"
                  value={settings.operationalHours}
                  onChange={(e) =>
                    setSettings({ ...settings, operationalHours: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Alamat</Label>
              <Textarea
                id="address"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Deskripsi</Label>
              <Textarea
                id="description"
                value={settings.description}
                onChange={(e) => setSettings({ ...settings, description: e.target.value })}
              />
            </div>
            <div className="flex gap-2 pt-4">
              <Button onClick={handleSave} disabled={isLoadingSettings || !settingsId}>
                <Save className="w-4 h-4 mr-2" />
                Simpan Perubahan
              </Button>
              <Button variant="outline" onClick={handleReset} disabled={isLoadingSettings || !settingsId}>
                <RefreshCcw className="w-4 h-4 mr-2" />
                Reset ke Default
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Theme */}
        <Card className="bg-white text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Tema Aplikasi
            </CardTitle>
            <CardDescription>
              Ikuti mode sistem atau pilih tema terang/gelap secara eksplisit.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">Mode sekarang</p>
              <Badge variant="secondary" className="uppercase">
                {isThemeReady ? resolvedTheme : "Memuat..."}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {THEME_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  size="sm"
                  variant={theme === option.value ? "secondary" : "outline"}
                  disabled={!isThemeReady}
                  onClick={() => isThemeReady && setTheme(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Mode sistem mengikuti pengaturan perangkat pengguna, sedangkan pilihan terang/gelap
              berlaku secara eksplisit untuk aplikasi.
            </p>
          </CardContent>
        </Card>

        {/* System Settings */}
        <Card className="bg-white text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Pengaturan Sistem
            </CardTitle>
            <CardDescription>Opsi pengelolaan data dan sistem</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 border border-destructive/20 rounded-lg bg-destructive/5">
              <h4 className="font-medium text-destructive mb-2">Zona Bahaya</h4>
              <p className="text-sm text-muted-foreground mb-4">
                Tindakan di bawah ini bersifat permanen dan tidak dapat dibatalkan.
              </p>
              <Button variant="destructive" onClick={handleClearData}>
                Hapus Semua Data Klinik
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card className="bg-white text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardHeader>
            <CardTitle className="text-base">Informasi Sistem</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Versi Aplikasi</p>
                <p className="font-medium">1.0.0</p>
              </div>
              <div>
                <p className="text-muted-foreground">Framework</p>
                <p className="font-medium">Next.js 16</p>
              </div>
              <div>
                <p className="text-muted-foreground">UI Library</p>
                <p className="font-medium">shadcn/ui</p>
              </div>
              <div>
                <p className="text-muted-foreground">Storage</p>
                <p className="font-medium">Local Storage</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="bg-white text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Banknote className="w-4 h-4" />
              Tarif & Rekam Medis
            </CardTitle>
            <CardDescription>
              Harga layanan yang tercatat akan digunakan untuk menyusun tagihan pada rekam medis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Pastikan setiap layanan dan resep klinik sudah dimasukkan ke rekam medis sebelum mencatat pembayaran.
            </p>
            {services.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-sm text-muted-foreground">
                Belum ada layanan tersimpan. Tambahkan layanan di halaman Layanan dan tetapkan tarifnya di sini.
              </div>
            ) : (
              <div className="space-y-3">
                {services.map((service) => (
                  <div
                    key={service.id}
                    className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-foreground">{service.name}</p>
                        <p className="text-xs text-muted-foreground">{service.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Harga</p>
                        <p className="text-lg font-semibold text-foreground">
                          {formatCurrency(service.price)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <Badge variant="secondary" className="uppercase px-2 py-0.5">
                        {service.category}
                      </Badge>
                      <span className="tracking-wide">{service.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" asChild>
                <a href="/layanan">Kelola Layanan</a>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.08)]">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Metode Pembayaran
            </CardTitle>
            <CardDescription>
              Rekam medis lengkap menjadi dasar untuk mencatat metode pembayaran yang dipilih pasien.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Setelah layanan dan obat selesai dicatat, pilih salah satu opsi di bawah untuk mencatat pembayaran.
            </p>
            <div className="space-y-3">
              {PAYMENT_METHOD_OVERVIEW.map((method) => (
                <div
                  key={method.id}
                  className="rounded-2xl border border-border bg-muted/40 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-foreground">{method.title}</p>
                      <p className="text-xs text-muted-foreground">{method.description}</p>
                    </div>
                    <Badge variant="outline" className="uppercase text-[10px] tracking-[0.3em]">
                      {method.badge}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{method.hint}</p>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button variant="ghost" size="sm" asChild>
                <a href="/pembayaran">Catat Pembayaran</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
