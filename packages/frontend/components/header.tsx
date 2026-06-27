"use client"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { getCurrentUser } from "@/lib/auth-utils"
import { getMedicines, getTodayAppointments } from "@/lib/clinic-utils"
import { Bell, Clock3, Menu, UserRound, X } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"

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
}

export default function Header({
  onToggleMobileSidebar,
  isMobileSidebarOpen,
}: HeaderProps) {
  const [currentTime, setCurrentTime] = useState(new Date())
  const user = getCurrentUser()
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
        const appointments = await getTodayAppointments()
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

        const lowStockMedicines = (await getMedicines()).filter(
          (medicine) => medicine.stock <= medicine.minStock
        )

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
  }, [])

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

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
  }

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
  const getGreeting = (hours: number) => {
    if (hours < 12) return "Pagi"
    if (hours < 15) return "Siang"
    if (hours < 18) return "Sore"
    return "Malam"
  }
  const greetingLabel = getGreeting(currentTime.getHours())

  const mobileToggleLabel = isMobileSidebarOpen ? "Tutup menu" : "Buka menu"
  const notificationCount = visibleNotifications.length
  const userName = user?.name || "Pengguna"
  const userInitial = userName.charAt(0).toUpperCase()

  return (
    <header className="neumorphic-surface relative z-30 flex w-full shrink-0 flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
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
        <div className="flex h-16 min-w-[15rem] items-center gap-3 rounded-[1rem] border border-sidebar-border bg-sidebar-accent px-4 shadow-[inset_2px_2px_8px_rgba(24,30,91,0.08),inset_-2px_-2px_8px_rgba(255,255,255,0.65)]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.875rem] bg-sidebar-primary text-sidebar-primary-foreground">
            <Clock3 className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-[0.6rem] font-semibold uppercase tracking-[0.3em] text-muted-foreground">
              Waktu
            </span>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
              <span className="font-mono text-lg font-semibold tracking-tight text-foreground">
                {formatTime(currentTime)}
              </span>
              <span className="text-xs text-muted-foreground">
                {dayName}, {day} {month} {year}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden h-16 min-w-[18rem] max-w-[28rem] items-center gap-3 rounded-[1rem] border border-sidebar-border bg-sidebar-accent px-4 shadow-[inset_2px_2px_8px_rgba(24,30,91,0.08),inset_-2px_-2px_8px_rgba(255,255,255,0.65)] sm:flex">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[0.875rem] bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
            {userInitial || <UserRound className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              Selamat {greetingLabel}, {userName}
            </p>
            <p className="truncate text-xs text-muted-foreground capitalize">
              {(user?.role && `Sebagai ${user.role}`) || "Akses penuh sistem"}
            </p>
          </div>
        </div>
        <Popover open={isNotificationOpen} onOpenChange={setIsNotificationOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative h-16 w-16 rounded-[1rem] border border-sidebar-border bg-sidebar-accent text-foreground shadow-[inset_2px_2px_8px_rgba(24,30,91,0.08),inset_-2px_-2px_8px_rgba(255,255,255,0.65)] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              aria-label="Notifikasi"
            >
              <Bell className="h-5 w-5" />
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
            className="w-80 space-y-3 rounded-3xl border border-border/30 bg-surface p-4 shadow-[0_25px_60px_rgba(15,23,42,0.25)]"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Notifikasi</p>
              <span className="text-xs text-muted-foreground">{notificationCount} baru</span>
            </div>
            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {visibleNotifications.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Tidak ada notifikasi terbaru saat ini.
                </p>
              ) : (
                visibleNotifications.map((notification) => (
                  <div
                    key={notification.id}
                    className={cn(
                      'rounded-2xl border px-3 py-2 shadow-[inset_2px_2px_10px_rgba(24,30,91,0.1)]',
                      notification.severity === 'warning'
                        ? 'border-destructive/60 bg-destructive/10 text-destructive-foreground'
                        : 'border-border/40 bg-surface text-foreground'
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
