"use client"

import { useThemeMode, type ThemeMode } from "@/components/theme-mode-provider";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUser } from "@/contexts/user-context";
import { useToast } from "@/hooks/use-toast";
import { resolveMediaUrl } from "@/lib/api-base";
import type { ClinicSetting } from "@/lib/auth-types";
import { changeUserPassword, hasAdminAccess, logout, updateUserAvatar } from "@/lib/auth-utils";
import {
    createClinicSetting,
    getClinicSettings,
    updateClinicSetting
} from "@/lib/clinic-utils";
import {
    AlertTriangle,
    Building2,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Palette,
    RefreshCcw,
    Save,
    User as UserIcon
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState, type ChangeEvent } from "react";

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

const THEME_OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: "Ikuti sistem", value: "system" },
  { label: "Terang", value: "light" },
  { label: "Gelap", value: "dark" },
]

export default function PengaturanPage() {
  const [settings, setSettings] = useState<ClinicSettingsPayload>(DEFAULT_SETTINGS)
  const [settingsId, setSettingsId] = useState<string | null>(null)
  const [settingsError, setSettingsError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const { currentUser, refetchUser } = useUser();
  const { theme, resolvedTheme, setTheme, isReady: isThemeReady } = useThemeMode()
  const { toast } = useToast();

  // State for password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // State for avatar change
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);

  useEffect(() => {
    if (!hasAdminAccess(currentUser)) return;

    let isMounted = true
    setIsLoading(true)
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
        console.error("Gagal memuat pengaturan klinik:", error)
        setSettingsError("Pengaturan klinik belum dapat dimuat. Muat ulang halaman atau coba beberapa saat lagi.")
      })
      .finally(() => {
        if (isMounted) {
          setIsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [currentUser])

  const handleSave = async () => {
    setIsSavingSettings(true)
    try {
      const saved = settingsId
        ? await updateClinicSetting(settingsId, settings)
        : await createClinicSetting(settings)
      setSettings(toPayload(saved))
      setSettingsId(saved.id)
      setSettingsError(null)
      toast({
        title: "Pengaturan Disimpan",
        description: "Informasi profil klinik telah berhasil diperbarui.",
      });
    } catch (error) {
      console.error("Gagal menyimpan pengaturan klinik:", error);
      toast({
        title: "Gagal Menyimpan",
        description: "Pengaturan klinik belum dapat disimpan. Periksa kembali isian lalu coba lagi.",
        variant: "destructive",
      });
    } finally {
      setIsSavingSettings(false)
    }
  }

  const executeReset = async () => {
    setIsSavingSettings(true)
    try {
      const saved = settingsId
        ? await updateClinicSetting(settingsId, DEFAULT_SETTINGS)
        : await createClinicSetting(DEFAULT_SETTINGS)
      setSettings(toPayload(saved))
      setSettingsId(saved.id)
      setSettingsError(null)
      toast({ title: "Pengaturan Direset", description: "Profil klinik telah dikembalikan ke pengaturan default." });
    } catch (error) {
      console.error("Gagal mengembalikan pengaturan default:", error);
      toast({
        title: "Gagal Reset",
        description: "Pengaturan default belum dapat diterapkan. Coba lagi beberapa saat.",
        variant: "destructive",
      });
    } finally {
      setIsSavingSettings(false)
      setIsResetDialogOpen(false);
    }
  }

  const handleAvatarFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        toast({ title: "Ukuran file terlalu besar", description: "Maksimal ukuran foto profil adalah 5MB.", variant: "destructive" });
        return;
      }
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleAvatarSave = async () => {
    if (!avatarFile) return;
    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', avatarFile);

      const updatedUser = await updateUserAvatar(formData);

      // Perbarui data pengguna di localStorage dan state dengan data terbaru dari server.
      // Ini memastikan bahwa cache di sisi klien sinkron dengan sumber kebenaran (backend),
      // dan tidak lagi menggabungkan dengan data lama yang mungkin sudah usang.
      localStorage.setItem('clinic_current_user', JSON.stringify(updatedUser));

      toast({ title: "Foto Profil Diperbarui", description: "Foto profil Anda berhasil diubah." });
      setAvatarFile(null);
      setAvatarPreview(null);
      // Panggil refetchUser untuk memperbarui state global tanpa me-refresh halaman.
      refetchUser();
    } catch (error) {
      console.error("Gagal mengubah foto profil:", error);
      toast({ title: "Gagal Mengubah Foto", description: "Foto profil belum dapat diunggah. Pastikan format dan ukuran file sesuai lalu coba lagi.", variant: "destructive" });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError(null);
    if (newPassword !== confirmPassword) {
      setPasswordError("Password baru dan konfirmasi tidak cocok.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("Password baru minimal harus 6 karakter.");
      return;
    }
    setIsChangingPassword(true);
    try {
      await changeUserPassword({ currentPassword, newPassword });

      toast({ title: "Password Berhasil Diubah", description: "Silakan login kembali dengan password baru Anda." });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      
      // Logout setelah ganti password untuk keamanan
      setTimeout(() => {
        logout();
      }, 2000);
    } catch (error) {
      console.error("Gagal mengubah password:", error);
      setPasswordError("Password belum dapat diubah. Pastikan password saat ini benar lalu coba lagi.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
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

      <div className="grid gap-6">
        {/* User Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserIcon className="w-4 h-4" />
              Profil Pengguna
            </CardTitle>
            <CardDescription>Kelola foto profil dan informasi pribadi Anda.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
              <div className="relative">
                <Image
                  src={
                    avatarPreview
                    || resolveMediaUrl(currentUser?.avatarUrl, process.env.NEXT_PUBLIC_API_URL)
                    || `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUser.name)}&background=random`
                  }
                  alt="Foto Profil"
                  width={96}
                  height={96}
                  className="rounded-full w-24 h-24 object-cover border"
                />
              </div>
              <div className="space-y-2 grow">
                <Label htmlFor="avatar-upload">Ubah Foto Profil</Label>
                <Input id="avatar-upload" type="file" accept="image/png, image/jpeg" onChange={handleAvatarFileChange} className="max-w-xs" />
                <p className="text-xs text-muted-foreground">PNG atau JPG, maks 5MB.</p>
                {avatarFile && (
                  <div className="flex items-center gap-4 pt-2">
                    <Button size="sm" onClick={handleAvatarSave} disabled={isUploadingAvatar}>
                      {isUploadingAvatar ? "Mengunggah..." : "Simpan Foto"}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => { setAvatarFile(null); setAvatarPreview(null); }}>
                      Batal
                    </Button>
                  </div>
                )}
              </div>
            </div>
            <div className="grid gap-4">
              <div className="space-y-1">
                <Label>Nama</Label>
                <p className="text-sm font-medium p-2 border rounded-md bg-muted/50">{currentUser.name}</p>
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <p className="text-sm font-medium p-2 border rounded-md bg-muted/50">{currentUser.email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Account Security */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <KeyRound className="w-4 h-4" />
              Keamanan Akun
            </CardTitle>
            <CardDescription>Ubah password Anda secara berkala untuk menjaga keamanan.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {passwordError && <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{passwordError}</AlertDescription>
            </Alert>}
            <div className="space-y-2 relative">
              <Label htmlFor="currentPassword">Password Saat Ini</Label>
              <Input id="currentPassword" type={showCurrentPassword ? "text" : "password"} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
              <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-6 h-8 w-8 text-muted-foreground" onClick={() => setShowCurrentPassword(!showCurrentPassword)}>
                {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
            <div className="grid gap-4">
              <div className="space-y-2 relative">
                <Label htmlFor="newPassword">Password Baru</Label>
                <Input id="newPassword" type={showNewPassword ? "text" : "password"} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-6 h-8 w-8 text-muted-foreground" onClick={() => setShowNewPassword(!showNewPassword)}>
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Konfirmasi Password Baru</Label>
                <Input id="confirmPassword" type={showNewPassword ? "text" : "password"} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </div>
            </div>
            <Button onClick={handleChangePassword} disabled={isChangingPassword || !currentPassword || !newPassword}>
              <Save className="w-4 h-4 mr-2" />
              {isChangingPassword ? "Menyimpan..." : "Ubah Password"}
            </Button>
          </CardContent>
        </Card>

        {hasAdminAccess(currentUser) && (
          <>
            {/* Clinic Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Profil Klinik
            </CardTitle>
            <CardDescription>Informasi dasar tentang klinik Anda (hanya dapat diakses Admin).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {isLoading ? (
              <div className="flex items-center gap-3 py-6 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Memuat pengaturan klinik...
              </div>
            ) : (
            <>
            <div className="grid gap-4">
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
              <Button onClick={handleSave} disabled={isLoading || isSavingSettings}>
                <Save className="w-4 h-4 mr-2" />
                {isSavingSettings ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setIsResetDialogOpen(true)}
                disabled={isLoading || isSavingSettings}
              >
                <RefreshCcw className="w-4 h-4 mr-2" />
                Reset ke Default
              </Button>
            </div>
            </>
            )}
          </CardContent>
        </Card>
          </>
        )}

        {/* Theme */}
        <Card>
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

        {hasAdminAccess(currentUser) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Informasi Sistem</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y text-sm">
                <div className="flex items-center justify-between gap-4 py-3 first:pt-0">
                  <p className="text-muted-foreground">Versi Aplikasi</p>
                  <p className="font-medium">1.0.0</p>
                </div>
                <div className="flex items-center justify-between gap-4 py-3">
                  <p className="text-muted-foreground">Framework</p>
                  <p className="font-medium">Next.js 14</p>
                </div>
                <div className="flex items-center justify-between gap-4 py-3 last:pb-0">
                  <p className="text-muted-foreground">UI Library</p>
                  <p className="font-medium">shadcn/ui</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Reset Pengaturan Klinik?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan mengembalikan semua informasi profil klinik ke pengaturan default. Apakah Anda yakin ingin melanjutkan?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={executeReset}>Ya, Reset</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
