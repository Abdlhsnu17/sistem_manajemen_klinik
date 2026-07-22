"use client"

import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { getClinicNotifications, type ClinicNotification } from "@/lib/clinic-notifications"
import { CLINIC_DATA_CHANGED_EVENT } from "@/lib/clinic-utils"
import { Bell, Clock3, Menu, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { cn } from "@/lib/utils"
import type { SafeUser } from "@/lib/auth-types"

interface HeaderProps {
  onToggleMobileSidebar: () => void
  isMobileSidebarOpen: boolean
  userRole: SafeUser["role"]
}

const NOTIFICATION_REFRESH_INTERVAL_MS = 30_000

export default function Header({
  onToggleMobileSidebar,
  isMobileSidebarOpen,
  userRole,
}: HeaderProps) {
  const pathname = usePathname()
  const [currentTime, setCurrentTime] = useState(new Date())
  const [rawNotifications, setRawNotifications] = useState<ClinicNotification[]>([])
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

    const loadNotifications = async () => {
      try {
        const items = await getClinicNotifications(userRole)
        if (isMounted) {
          setRawNotifications(items)
        }
      } catch (error) {
        console.error("Gagal memuat notifikasi klinik", error)
      }
    }

    void loadNotifications()
    const refreshInterval = window.setInterval(() => {
      void loadNotifications()
    }, NOTIFICATION_REFRESH_INTERVAL_MS)
    const refreshOnFocus = () => void loadNotifications()
    const refreshOnDataChange = () => void loadNotifications()
    window.addEventListener("focus", refreshOnFocus)
    window.addEventListener(CLINIC_DATA_CHANGED_EVENT, refreshOnDataChange)

    return () => {
      isMounted = false
      window.clearInterval(refreshInterval)
      window.removeEventListener("focus", refreshOnFocus)
      window.removeEventListener(CLINIC_DATA_CHANGED_EVENT, refreshOnDataChange)
    }
  }, [pathname, userRole])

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
  const mobileToggleLabel = isMobileSidebarOpen ? "Tutup menu" : "Buka menu"
  const notificationCount = visibleNotifications.length
  const dismissNotification = (notification: ClinicNotification) => {
    setDismissedSignatures((prev) => ({
      ...prev,
      [notification.id]: notification.signature,
    }))
  }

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
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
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
                      'relative overflow-hidden rounded-lg border transition-colors hover:bg-accent',
                      notification.severity === 'warning'
                        ? 'border-destructive/40 bg-destructive/10 text-destructive-foreground'
                        : 'border-border/50 bg-background text-foreground'
                    )}
                  >
                    <Link
                      href={notification.href}
                      onClick={() => {
                        dismissNotification(notification)
                        setIsNotificationOpen(false)
                      }}
                      className="block px-3 py-2 pr-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                    >
                      <p className="text-sm font-semibold text-foreground">{notification.title}</p>
                      <p className="text-xs text-muted-foreground">{notification.description}</p>
                    </Link>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-1 top-1 h-7 w-7 rounded-md text-muted-foreground hover:text-foreground"
                      aria-label={`Tutup notifikasi ${notification.title}`}
                      title="Tutup notifikasi"
                      onClick={() => dismissNotification(notification)}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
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
