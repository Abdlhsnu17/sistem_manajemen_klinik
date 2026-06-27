"use client"

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getCurrentUser, logout } from "@/lib/auth-utils";
import { LOGO_SRC } from "@/lib/brand";
import { getAllowedModuleSections } from "@/lib/module-registry";
import {
  getAllowedModuleHrefs,
  loadRoleAccessSettings,
  ROLE_ACCESS_CHANGED_EVENT,
  type RoleAccessSettings,
} from "@/lib/role-access";
import { cn } from "@/lib/utils";
import {
    ChevronLeft,
    LogOut,
    Menu,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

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
  const [roleAccessSettings, setRoleAccessSettings] = useState<RoleAccessSettings>({})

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

  useEffect(() => {
    const refreshRoleAccess = () => setRoleAccessSettings(loadRoleAccessSettings())

    refreshRoleAccess()
    window.addEventListener(ROLE_ACCESS_CHANGED_EVENT, refreshRoleAccess)
    window.addEventListener("storage", refreshRoleAccess)

    return () => {
      window.removeEventListener(ROLE_ACCESS_CHANGED_EVENT, refreshRoleAccess)
      window.removeEventListener("storage", refreshRoleAccess)
    }
  }, [])

  const filteredSections = getAllowedModuleSections(
    user?.role,
    getAllowedModuleHrefs(user?.role, roleAccessSettings)
  )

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
              "neumorphic-surface flex items-center transition-all duration-300",
              collapsed
                ? "h-14 md:h-20 md:flex-col md:justify-center md:gap-1 md:px-2 md:py-2"
                : "h-14 justify-between gap-2 px-3"
            )}
          >
            <Link
              href="/dashboard"
              className={cn(
                "flex min-w-0 items-center gap-2.5",
                collapsed ? "md:w-full md:justify-center" : "flex-1"
              )}
              onClick={handleLinkClick}
              aria-label="Ke dashboard"
            >
              <Image
                src={LOGO_SRC}
                alt="Logo aplikasi"
                width={96}
                height={56}
                className={cn(
                  "transition-all duration-300",
                  collapsed
                    ? "h-10 w-10 object-contain md:h-11 md:w-11"
                    : "h-12 w-24 object-contain"
                )}
                priority
              />
              <span
                className={cn(
                  "min-w-0 text-sm font-semibold leading-tight text-foreground",
                  collapsed && "md:sr-only"
                )}
              >
                Sistem Klinik Abdi Care
              </span>
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggleDesktop}
              aria-label={collapsed ? "Tampilkan sidebar" : "Sembunyikan sidebar"}
              aria-expanded={!collapsed}
              className="hidden shrink-0 md:flex"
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
                                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-[--sidebar-active-shadow]"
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
