"use client"

import { useMemo, useState } from "react"
import { Check, RotateCcw, Save, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import { moduleSections, type UserRole } from "@/lib/module-registry"
import {
  getDefaultRoleAccessSettings,
  loadRoleAccessSettings,
  MANAGED_ROLE_ORDER,
  saveRoleAccessSettings,
} from "@/lib/role-access"
import { cn } from "@/lib/utils"

const ROLE_DETAILS: Record<UserRole, { label: string; description: string }> = {
  admin: {
    label: "Administrator",
    description: "Mengelola pengguna, konfigurasi, dan seluruh operasional sistem.",
  },
  dokter: {
    label: "Dokter",
    description: "Akses pelayanan medis, pemeriksaan, dan rekam medis pasien.",
  },
  perawat: {
    label: "Perawat",
    description: "Akses pelayanan keperawatan dan operasional pasien.",
  },
  bidan: {
    label: "Bidan",
    description: "Akses pelayanan kebidanan dan data medis terkait.",
  },
  teknis: {
    label: "Teknis",
    description: "Akses laboratorium, farmasi, serta operasional teknis.",
  },
  umum: {
    label: "Umum",
    description: "Akses administrasi dan pelayanan umum klinik.",
  },
}

const REQUIRED_ADMIN_MODULE = "/pengguna"

export function RoleAccessManager() {
  const { toast } = useToast()
  const [selectedRole, setSelectedRole] = useState<UserRole>("admin")
  const [savedSettings, setSavedSettings] = useState(loadRoleAccessSettings)
  const [draftSettings, setDraftSettings] = useState(loadRoleAccessSettings)

  const availableModules = useMemo(
    () =>
      moduleSections.flatMap((section) =>
        section.items.filter((item) => item.roles.includes(selectedRole))
      ),
    [selectedRole]
  )

  const selectedAccess = useMemo(
    () => new Set(draftSettings[selectedRole] ?? []),
    [draftSettings, selectedRole]
  )

  const hasChanges = JSON.stringify(draftSettings) !== JSON.stringify(savedSettings)

  const toggleModule = (href: string, checked: boolean) => {
    if (selectedRole === "admin" && href === REQUIRED_ADMIN_MODULE) return

    setDraftSettings((current) => {
      const nextRoleAccess = new Set(current[selectedRole] ?? [])
      if (checked) {
        nextRoleAccess.add(href)
      } else {
        nextRoleAccess.delete(href)
      }

      return {
        ...current,
        [selectedRole]: Array.from(nextRoleAccess),
      }
    })
  }

  const handleSave = () => {
    const normalized = saveRoleAccessSettings(draftSettings)
    setDraftSettings(normalized)
    setSavedSettings(normalized)
    toast({
      title: "Hak akses disimpan",
      description: `Menu untuk role ${ROLE_DETAILS[selectedRole].label} berhasil diperbarui.`,
    })
  }

  const handleReset = () => {
    const defaults = getDefaultRoleAccessSettings()
    setDraftSettings((current) => ({
      ...current,
      [selectedRole]: defaults[selectedRole],
    }))
    toast({
      title: "Aturan bawaan dipulihkan",
      description: `Aturan bawaan ${ROLE_DETAILS[selectedRole].label} dipilih. Klik Simpan Hak Akses untuk menerapkannya.`,
    })
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <Card className="h-fit px-4 py-5">
        <CardHeader className="px-1">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Role
          </CardTitle>
          <CardDescription>Pilih role yang ingin diatur.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 px-0">
          {MANAGED_ROLE_ORDER.map((role) => {
            const isSelected = selectedRole === role
            const allowedCount = draftSettings[role]?.length ?? 0

            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={cn(
                  "w-full rounded-2xl px-4 py-3 text-left transition-colors",
                  isSelected
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "hover:bg-primary/10"
                )}
                aria-pressed={isSelected}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="font-semibold">{ROLE_DETAILS[role].label}</span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs",
                      isSelected
                        ? "bg-primary-foreground/15 text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {allowedCount} menu
                  </span>
                </span>
                <span
                  className={cn(
                    "mt-1 block text-xs leading-relaxed",
                    isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                  )}
                >
                  {ROLE_DETAILS[role].description}
                </span>
              </button>
            )
          })}
        </CardContent>
      </Card>

      <Card className="min-w-0">
        <CardHeader className="gap-4 sm:grid-cols-[1fr_auto]">
          <div>
            <CardTitle className="text-xl">Menu yang Diizinkan</CardTitle>
            <CardDescription className="mt-1">
              Centang menu yang boleh tampil dan diakses oleh role{" "}
              <span className="font-medium text-foreground">
                {ROLE_DETAILS[selectedRole].label}
              </span>
              . Pilihan dibatasi oleh aturan role aplikasi.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Button type="button" variant="outline" onClick={handleReset}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Pulihkan Bawaan
            </Button>
            <Button type="button" onClick={handleSave} disabled={!hasChanges}>
              {hasChanges ? <Save className="mr-2 h-4 w-4" /> : <Check className="mr-2 h-4 w-4" />}
              Simpan Hak Akses
            </Button>
          </div>
        </CardHeader>

        <CardContent className="grid gap-3 px-0 md:grid-cols-2 xl:grid-cols-3">
          {availableModules.map((item) => {
            const checkboxId = `role-access-${selectedRole}-${item.href.replaceAll("/", "-")}`
            const isRequired =
              selectedRole === "admin" && item.href === REQUIRED_ADMIN_MODULE

            return (
              <label
                key={item.href}
                htmlFor={checkboxId}
                className={cn(
                  "flex min-h-14 items-center gap-3 rounded-2xl border border-border/60 bg-background/45 px-4 py-3 transition-colors",
                  isRequired
                    ? "cursor-not-allowed opacity-80"
                    : "cursor-pointer hover:border-primary/40 hover:bg-primary/5"
                )}
              >
                <Checkbox
                  id={checkboxId}
                  checked={selectedAccess.has(item.href)}
                  disabled={isRequired}
                  onCheckedChange={(checked) => toggleModule(item.href, checked === true)}
                  aria-label={`Izinkan menu ${item.title}`}
                />
                <span className="flex min-w-0 items-center gap-2 font-medium leading-tight">
                  <span className="truncate">{item.title}</span>
                  {isRequired && (
                    <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[0.65rem] font-medium text-primary">
                      Wajib
                    </span>
                  )}
                </span>
              </label>
            )
          })}
        </CardContent>
      </Card>
    </div>
  )
}
