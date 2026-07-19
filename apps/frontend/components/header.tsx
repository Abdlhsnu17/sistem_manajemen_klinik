"use client"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { getMedicines, getReferrals, getTodayAppointments } from "@/lib/clinic-utils"
import { Bell, Clock3, Menu, X } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import type { SafeUser } from "@/lib/auth-types"

type NotificationItem = {
  id: string
  title: string
  description: string
  severity: "info" | "warning"
  signature: string
}

interface HeaderProps {
  onToggleMobileSidebar: () => void
  isMobileSidebarOpen: boolean
  userRole: SafeUser["role"]
}

const APPOINTMENT_NOTIFICATION_ROLES = new Set<SafeUser["role"]>([
  "admin", "umum", "dokter", "bidan", "perawat",
])

const MEDICINE_NOTIFICATION_ROLES = new Set<SafeUser["role"]>([
  "admin", "teknis", "dokter", "bidan", "perawat",
])

const REFERRAL_NOTIFICATION_ROLES = new Set<SafeUser["role"]>([
  "admin", "umum", "dokter", "bidan", "perawat",
])

export default function Header({
  onToggleMobileSidebar,
  isMobileSidebarOpen,
  userRole,
}: HeaderProps) {
  const [currentTime, setCurrentTime] = useState(new Date())
  const [rawNotifications, setRawNotifications] = useState<NotificationItem[]>([])
  const [dismissedSignatures, setDismissedSignatures] = useState<Record<string, string>>({})
  const [isNotificationOpen, setIsNotificationOpen] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date())
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let isMounted = true
    const normalizeTime = (time: string) => {
      const trimmed = time.trim()
      if (!trimmed) {
        return "00:00:00"
      }
      if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
        return `${trimmed}:00`
      }
      if (/^\d{1,2}:\d{2}:\d{2}$/.test(trimmed)) {
        return trimmed
      }
      return `${trimmed}:00`
    }

    const toDateTime = (appointment: { date: string; time: string }) => {
      return new Date(`${appointment.date}T${normalizeTime(appointment.time)}`)
    }

    const loadNotifications = async () => {
      try {
        const appointments = APPOINTMENT_NOTIFICATION_ROLES.has(userRole)
          ? await getTodayAppointments()
          : []
        const items: NotificationItem[] = []

        const waitingAppointments = appointments.filter((appointment) =>
          appointment.status === "Menunggu"
        )

        if (waitingAppointments.length > 0) {
          const queueNumbers = waitingAppointments.map((appointment) => appointment.queueNumber)
          const minQueue = Math.min(...queueNumbers)
          const maxQueue = Math.max(...queueNumbers)
          items.push({
            id: "queue-waiting",
            title: `${waitingAppointments.length} pasien menunggu`,
            description: `Antrean aktif ${minQueue}-${maxQueue}`,
            severity: "warning",
            signature: `${waitingAppointments.length}-${minQueue}-${maxQueue}`,
          })
        }

        const upcomingAppointments = [...appointments]
          .map((appointment) => ({
            appointment,
            timestamp: toDateTime(appointment),
          }))
          .filter((entry) => !Number.isNaN(entry.timestamp.getTime()))
          .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())

        const now = new Date()
        const nextAppointmentEntry = upcomingAppointments.find(
          (entry) => entry.timestamp.getTime() >= now.getTime()
        )

        if (nextAppointmentEntry) {
          const nextAppointment = nextAppointmentEntry.appointment
          const appointmentSignature = `${nextAppointment.id ?? nextAppointment.patientName}-${
            nextAppointment.time
          }`
          items.push({
            id: "next-appointment",
            title: `Janji berikutnya: ${nextAppointment.patientName}`,
            description: `${nextAppointment.time} dengan ${nextAppointment.doctorName}`,
            severity: "info",
            signature: appointmentSignature,
          })
        }

        const lowStockMedicines = MEDICINE_NOTIFICATION_ROLES.has(userRole)
          ? (await getMedicines()).filter((medicine) => medicine.stock <= medicine.minStock)
          : []

        lowStockMedicines.slice(0, 2).forEach((medicine) => {
          const medicineSignature = `${medicine.id}-${medicine.stock}-${medicine.minStock}`
          items.push({
            id: `low-stock-${medicine.id}`,
            title: `${medicine.stock === 0 ? "Stok habis" : "Stok rendah"}: ${medicine.name}`,
            description: `${medicine.stock} tersisa dari minimal ${medicine.minStock}`,
            severity: medicine.stock === 0 ? "warning" : "info",
            signature: medicineSignature,
          })
        })

        const pendingReferrals = REFERRAL_NOTIFICATION_ROLES.has(userRole)
          ? (await getReferrals()).filter((referral) => referral.status === "sent" || referral.status === "received")
          : []

        if (pendingReferrals.length > 0) {
          items.push({
            id: "referrals-pending",
            title: `${pendingReferrals.length} rujukan menunggu tindak lanjut`,
            description: "Buka halaman Rujukan untuk memperbarui status",
            severity: "info",
            signature: `referrals-${pendingReferrals.length}`,
          })
        }

        if (isMounted) {
          setRawNotifications(items.slice(0, 5))
        }
      } catch (error) {
        console.error("Gagal memuat notifikasi klinik", error)
      }
    }

    void loadNotifications()
    return () => {
      isMounted = false
    }
  }, [userRole])

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const saved = window.localStorage.getItem("klinik:notifications:dismissed")
      if (saved) {
        setDismissedSignatures(JSON.parse(saved))
      }
    } catch (error) {
      console.error("Gagal memuat preferensi notifikasi", error)
    }
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      window.localStorage.setItem(
        "klinik:notifications:dismissed",
        JSON.stringify(dismissedSignatures),
      )
    } catch (error) {
      console.error("Gagal menyimpan preferensi notifikasi", error)
    }
  }, [dismissedSignatures])

  const formatTime = (date: Date) => ({
    hours: String(date.getHours()).padStart(2, "0"),
    minutes: String(date.getMinutes()).padStart(2, "0"),
    seconds: String(date.getSeconds()).padStart(2, "0"),
  })

  const formatDate = (date: Date) => {
    const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"]
    const months = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ]
    
    const dayName = days[date.getDay()]
    const day = date.getDate()
    const month = months[date.getMonth()]
    const year = date.getFullYear()
    
    return { dayName, day, month, year }
  }

  const { dayName, day, month, year } = formatDate(currentTime)
  const { hours, minutes, seconds } = formatTime(currentTime)
  const visibleNotifications = useMemo(
    () =>
      rawNotifications.filter(
        (notification) => dismissedSignatures[notification.id] !== notification.signature,
      ),
    [rawNotifications, dismissedSignatures],
  )
  useEffect(() => {
    if (!isNotificationOpen || visibleNotifications.length === 0) {
      return
    }

    setDismissedSignatures((prev) => {
      const next = { ...prev }
      visibleNotifications.forEach((notification) => {
        next[notification.id] = notification.signature
      })
      return next
    })
  }, [isNotificationOpen, visibleNotifications])
  const mobileToggleLabel = isMobileSidebarOpen ? "Tutup menu" : "Buka menu"
  const notificationCount = visibleNotifications.length

  return (
    <header className="neumorphic-surface relative z-30 flex w-full shrink-0 items-center justify-between gap-3 px-4 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleMobileSidebar}
          className="h-11 w-11 rounded-[1rem] md:hidden"
          aria-label={mobileToggleLabel}
          aria-expanded={isMobileSidebarOpen}
        >
          {isMobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
        <div className="flex min-h-10 flex-1 items-center justify-between gap-4 px-1">
          <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/70 bg-linear-to-br from-white/90 via-white/65 to-primary/10 px-2.5 py-1.5 shadow-[0_10px_26px_rgba(31,35,64,0.10),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl dark:border-white/10 dark:from-white/10 dark:via-white/5 dark:to-primary/10 dark:shadow-[0_12px_30px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.08)] sm:px-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-primary to-secondary text-primary-foreground shadow-[0_6px_16px_rgba(13,148,136,0.28)]">
              <Clock3 className="h-4 w-4" strokeWidth={2.2} />
            </div>
            <div className="flex min-w-0 items-center gap-3 whitespace-nowrap">
              <span className="hidden text-[0.58rem] font-bold uppercase tracking-[0.28em] text-muted-foreground sm:inline">
                Waktu
              </span>
              <time
                dateTime={`${hours}:${minutes}:${seconds}`}
                aria-label={`Pukul ${hours} ${minutes} ${seconds}`}
                className="flex items-baseline font-mono text-base font-bold tabular-nums tracking-[-0.04em] text-foreground sm:text-lg"
              >
                <span>{hours}</span>
                <span className="mx-0.5 text-primary/65">:</span>
                <span>{minutes}</span>
                <span className="mx-0.5 text-primary/65">:</span>
                <span className="text-[0.78em] text-muted-foreground">{seconds}</span>
              </time>
            </div>
          </div>
          <div className="shrink-0 text-right text-xs font-medium text-muted-foreground sm:text-sm">
            {dayName}, {day} {month} {year}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center">
        <Popover open={isNotificationOpen} onOpenChange={setIsNotificationOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-10 w-10 rounded-[0.875rem] text-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label="Notifikasi"
            >
              <Bell className="h-4 w-4" />
              {notificationCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-semibold text-destructive-foreground">
                  {notificationCount}
                </span>
              )}
              <span className="sr-only">Notifikasi</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={10}
            className="w-72 space-y-3 rounded-xl border border-border/60 bg-popover p-3 shadow-[0_14px_32px_rgba(15,23,42,0.16)]"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Notifikasi</p>
              <span className="text-xs text-muted-foreground">{notificationCount} baru</span>
            </div>
            <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
              {visibleNotifications.length === 0 ? (
                <p className="rounded-lg bg-background px-3 py-2 text-xs text-muted-foreground">
                  Tidak ada notifikasi terbaru saat ini.
                </p>
              ) : (
                visibleNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={cn(
                      'rounded-lg border px-3 py-2',
                      notification.severity === 'warning'
                        ? 'border-destructive/40 bg-destructive/10 text-destructive-foreground'
                        : 'border-border/50 bg-background text-foreground'
                    )}
                  >
                    <p className="text-sm font-semibold text-foreground">{notification.title}</p>
                    <p className="text-xs text-muted-foreground">{notification.description}</p>
                  </div>
                ))
              )}
            </div>
          </PopoverContent>
        </Popover>
      </div>
    </header>
  )
}
