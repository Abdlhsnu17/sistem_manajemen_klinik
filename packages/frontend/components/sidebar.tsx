"use client"

import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { getCurrentUser, logout } from "@/lib/auth-utils"
import { cn } from "@/lib/utils"
import Image from "next/image"
import {
    ChevronLeft,
    LogOut,
    Menu,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useRef } from "react"
import { LOGO_SRC } from "@/lib/brand"
import { getAllowedModuleSections } from "@/lib/module-registry"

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

  const sidebarWidthClass = collapsed ? "md:w-16" : "md:w-64"
  const handleLinkClick = () => {
    if (isMobileOpen) {
      onMobileClose?.()
    }
  }

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const filteredSections = getAllowedModuleSections(user?.role)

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
          "fixed inset-y-0 left-0 z-40 flex flex-col px-2 py-4 transition-all duration-300 ease-in-out bg-transparent",
          collapsed ? "md:gap-2" : "gap-3",
          "w-64",
          sidebarWidthClass,
          isMobileOpen ? "translate-x-0" : "-translate-x-full",
          "md:relative md:translate-x-0"
        )}
      >
        <div className={cn("flex h-full flex-col", collapsed ? "md:gap-2" : "gap-3")}>
          <div
            className={cn(
              "neumorphic-surface flex h-14 items-center justify-between gap-3 px-3 transition-all duration-300",
              collapsed ? "md:h-auto md:flex-col md:justify-center md:gap-1.5 md:px-2 md:py-2" : ""
            )}
          >
            <div className={cn("flex items-center gap-2", collapsed && "justify-center")}>
              <div className="flex h-10 w-10 items-center justify-center rounded-[1rem] bg-sidebar-primary text-sidebar-primary-foreground">
                <Image
                  src={LOGO_SRC}
                  alt="Logo aplikasi"
                  width={34}
                  height={34}
                  className="h-full w-full rounded-[1rem] object-contain"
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
            <div
              className={cn(
                "neumorphic-surface-inset flex h-full flex-col",
                collapsed ? "md:gap-1 md:px-2 md:py-2" : "gap-2 px-3 py-3"
              )}
            >
              <nav className={cn("flex flex-1 flex-col", collapsed ? "md:gap-0.5" : "gap-2")}>
                {filteredSections.map((section) => (
                  <div
                    key={section.id}
                    className={cn(collapsed ? "md:space-y-0" : "space-y-1.5")}
                    ref={(el) => {
                      sectionRefs.current[section.id] = el
                    }}
                  >
                    {!collapsed && section.label && (
                      <div className="space-y-0.5 px-2">
                        <p className="text-[0.62rem] uppercase tracking-[0.22em] text-muted-foreground">
                          {section.label || "Menu Utama"}
                        </p>
                        <p className="text-[0.7rem] leading-snug text-muted-foreground/70">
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
                              "flex items-center rounded-[0.875rem] px-3 py-2 text-sm font-medium transition-colors",
                              collapsed ? "md:h-10 md:justify-center md:gap-0 md:px-0 md:py-0" : "h-10 gap-3",
                              isActive
                                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-[var(--sidebar-active-shadow)]"
                                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                            )}
                            aria-label={item.title}
                            onClick={handleLinkClick}
                          >
                            <Icon
                              className={cn(
                                'h-5 w-5 transition-colors',
                                isActive ? 'text-sidebar-primary-foreground' : 'text-sidebar-foreground/60'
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

          <div
            className={cn(
              "neumorphic-surface-inset flex flex-col text-sm transition-all duration-300",
              collapsed
                ? "md:items-center md:gap-0 md:rounded-[1.25rem] md:px-2 md:py-2"
                : "gap-2 px-4 py-3"
            )}
          >
            {!collapsed && user && (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">{user.name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user.role}</p>
              </div>
            )}
            <Button
              variant="secondary"
              size={collapsed ? "icon-lg" : "default"}
              className={cn(
                "justify-center text-[0.85rem] transition-all duration-300",
                collapsed
                  ? "md:h-11 md:w-11 md:rounded-[1rem] md:px-0"
                  : "w-full gap-3 px-3"
              )}
              onClick={handleLogout}
              aria-label="Keluar"
              title="Keluar"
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
