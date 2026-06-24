"use client"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { getCurrentUser, logout } from "@/lib/auth-utils"
import { cn } from "@/lib/utils"
import Image from "next/image"
import {
    CalendarDays,
    ChartBar,
    ChevronLeft,
    ClipboardList,
    CreditCard,
    FileText,
    FlaskConical,
    LayoutDashboard,
    LogOut,
    MessageCircle,
    Package,
    Pill,
    Settings,
    ShieldCheck,
    Stethoscope,
    UserCog,
    Users,
    Wrench,
    BedDouble,
    Menu,
    UploadCloud,
} from "lucide-react"
import type { LucideIcon } from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useRef } from "react"
import { LOGO_SRC } from "@/lib/brand"

type MenuItem = {
  title: string
  href: string
  icon: LucideIcon
  roles: string[]
}

type MenuSection = {
  id: string
  label: string
  hint: string
  items: MenuItem[]
}

const menuSections: MenuSection[] = [
  {
    id: "alur-pasien",
    label: "Alur Pasien",
    hint: "Dashboard, pasien, jadwal/antrian, rekam medis, dan laboratorium",
    items: [
      {
        title: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis", "apoteker"],
      },
      {
        title: "Pasien",
        href: "/pasien",
        icon: Users,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis"],
      },
      {
        title: "Jadwal & Antrian",
        href: "/antrian",
        icon: CalendarDays,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis"],
      },
      {
        title: "Rekam Medis",
        href: "/rekam-medis",
        icon: FileText,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan"],
      },
      {
        title: "Laboratorium",
        href: "/laboratorium",
        icon: FlaskConical,
        roles: ["admin", "admin-ruangan", "dokter", "perawat", "bidan", "resepsionis"],
      },
    ],
  },
  {
    id: "layanan-dan-inventori",
    label: "Layanan & Inventori",
    hint: "Dokter, layanan, obat, dan alat pendukung",
    items: [
      {
        title: "Dokter",
        href: "/dokter",
        icon: Stethoscope,
        roles: ["admin", "admin-ruangan"],
      },
      {
        title: "Layanan",
        href: "/layanan",
        icon: ClipboardList,
        roles: ["admin", "admin-ruangan"],
      },
      {
        title: "Obat-obatan",
        href: "/obat",
        icon: Pill,
        roles: ["admin", "admin-ruangan", "apoteker"],
      },
      {
        title: "Alat Medis",
        href: "/alat-medis",
        icon: Wrench,
        roles: ["admin", "admin-ruangan"],
      },
    ],
  },
  {
    id: "farmasi-rawat-inap",
    label: "Farmasi & Rawat Inap",
    hint: "E-Resep, stok, dan manajemen bed",
    items: [
      {
        title: "Farmasi",
        href: "/farmasi",
        icon: Package,
        roles: ["admin", "admin-ruangan", "apoteker"],
      },
      {
        title: "Rawat Inap",
        href: "/rawat-inap",
        icon: BedDouble,
        roles: ["admin", "admin-ruangan", "perawat"],
      },
    ],
  },
  {
    id: "administrasi",
    label: "Administrasi",
    hint: "Pengguna dan pengaturan sistem",
    items: [
      {
        title: "Pengguna",
        href: "/pengguna",
        icon: UserCog,
        roles: ["admin", "admin-ruangan"],
      },
      {
        title: "Pengaturan",
        href: "/pengaturan",
        icon: Settings,
        roles: ["admin", "admin-ruangan"],
      },
    ],
  },
  {
    id: "pembayaran",
    label: "Pembayaran",
    hint: "Tagihan dan layanan pembayaran berobat",
    items: [
      {
        title: "Layanan Pembayaran Berobat",
        href: "/pembayaran",
        icon: CreditCard,
        roles: ["admin", "admin-ruangan", "resepsionis", "apoteker"],
      },
    ],
  },
  {
    id: "laporan-asuransi",
    label: "Pelaporan & Asuransi",
    hint: "Laporan resmi, penjamin, dan komunikasi pasien",
    items: [
      {
        title: "Laporan Klinis",
        href: "/laporan",
        icon: ChartBar,
        roles: ["admin", "admin-ruangan"],
      },
      {
        title: "Penjamin / Asuransi",
        href: "/asuransi",
        icon: ShieldCheck,
        roles: ["admin", "admin-ruangan", "resepsionis"],
      },
      {
        title: "Komunikasi Pasien",
        href: "/komunikasi",
        icon: MessageCircle,
        roles: ["admin", "resepsionis"],
      },
      {
        title: "Unggahan Dokumen",
        href: "/unggahan",
        icon: UploadCloud,
        roles: ["admin", "admin-ruangan"],
      },
    ],
  },
]

type SidebarProps = {
  collapsed?: boolean
  isMobileOpen?: boolean
  onMobileClose?: () => void
  onToggleDesktop?: () => void
}

export default function Sidebar({
  collapsed = false,
  isMobileOpen = false,
  onMobileClose,
  onToggleDesktop,
}: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const user = getCurrentUser()

  const sidebarWidthClass = collapsed ? "md:w-20" : "md:w-64"
  const handleLinkClick = () => {
    if (isMobileOpen) {
      onMobileClose?.()
    }
  }

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const filteredSections = menuSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        user ? item.roles.includes(user.role) : false
      ),
    }))
    .filter((section) => section.items.length > 0)

  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const scrollToSection = (id: string) => {
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const handleToggleDesktop = () => {
    onToggleDesktop?.()
  }

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex flex-col gap-4 px-2 py-5 transition-all duration-300 ease-in-out bg-transparent",
          "w-64",
          sidebarWidthClass,
          isMobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:relative md:translate-x-0"
        )}
      >
        <div className="flex h-full flex-col gap-4">
          <div
            className={cn(
              "neumorphic-surface flex h-16 items-center justify-between gap-3 px-3 transition-all duration-300",
              collapsed ? "md:flex-col md:gap-2" : ""
            )}
          >
            <div className={cn("flex items-center gap-2", collapsed && "justify-center")}>
              <div className="flex h-10 w-10 items-center justify-center rounded-[1rem] bg-primary text-primary-foreground">
                <Image
                  src={LOGO_SRC}
                  alt="Logo aplikasi"
                  width={34}
                  height={34}
                  className="h-full w-full rounded-[0.7rem] object-contain"
                  priority
                />
              </div>
              {!collapsed && (
                <div className="flex flex-col">
                  <span className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
                    Sistem Klinik
                  </span>
                </div>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggleDesktop}
              aria-label={collapsed ? "Tampilkan sidebar" : "Sembunyikan sidebar"}
              aria-expanded={!collapsed}
            >
              {collapsed ? <Menu className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
            </Button>
          </div>

          <ScrollArea className="flex-1 overflow-hidden">
            <div className="neumorphic-surface-inset flex h-full flex-col gap-3 px-3 py-4">
              <nav className="flex flex-1 flex-col gap-3">
                {filteredSections.map((section) => (
                  <div
                    key={section.id}
                    className="space-y-2"
                    ref={(el) => {
                      sectionRefs.current[section.id] = el
                    }}
                  >
                    {!collapsed && section.label && (
                      <div className="space-y-1">
                        <p className="text-[0.65rem] uppercase tracking-[0.3em] text-muted-foreground">
                          {section.label || "Menu Utama"}
                        </p>
                        <p className="text-[0.65rem] text-muted-foreground/70 leading-tight">
                          {section.hint}
                        </p>
                      </div>
                    )}
                    <div className="flex flex-col gap-1">
                      {section.items.map((item) => {
                        const Icon = item.icon
                        const isActive =
                          pathname === item.href || pathname.startsWith(`${item.href}/`)
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                              "flex items-center rounded-[1rem] px-3 py-2 text-sm font-medium transition-colors",
                              collapsed ? "justify-center gap-0" : "gap-3",
                              isActive
                                ? "bg-linear-to-br from-primary/80 via-accent/70 to-secondary/70 text-primary-foreground shadow-[0_15px_30px_rgba(103,103,255,0.35)]"
                                : "text-sidebar-foreground/80 hover:bg-surface-soft hover:text-foreground"
                            )}
                            aria-label={item.title}
                            onClick={handleLinkClick}
                          >
                            <Icon
                              className={cn(
                                'h-5 w-5 transition-colors',
                                isActive ? 'text-primary-foreground' : 'text-sidebar-foreground/60'
                              )}
                            />
                            <span className={cn(collapsed && "sr-only")}>{item.title}</span>
                          </Link>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>
          </ScrollArea>

          <div className="neumorphic-surface-inset flex flex-col gap-3 px-4 py-4 text-sm">
            {!collapsed && user && (
              <div>
                <p className="text-sm font-semibold text-foreground">{user.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
              </div>
            )}
            <Button
              variant="secondary"
              className={cn(
                "w-full justify-center gap-3 text-[0.85rem]",
                collapsed ? "px-0 text-center" : "px-3"
              )}
              onClick={handleLogout}
            >
              <LogOut className="h-5 w-5" />
              <span className={cn(collapsed && "sr-only")}>Keluar</span>
            </Button>
          </div>
        </div>
      </aside>

      {isMobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-background/70 backdrop-blur-sm md:hidden"
          onClick={onMobileClose}
        />
      )}
    </>
  )
}
