"use client"

import Header from "@/components/header";
import Sidebar from "@/components/sidebar";
import { ThemeModeProvider } from "@/components/theme-mode-provider";
import { getCurrentUser } from "@/lib/auth-utils";
import { usePathname } from "next/navigation";
import type React from "react";
import { useEffect, useState } from "react";

const SIDEBAR_COLLAPSED_KEY = "sidebar:collapsed"

export default function ClientLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const pathname = usePathname()
  const [user, setUser] = useState<ReturnType<typeof getCurrentUser>>(null)
  const [mounted, setMounted] = useState(false)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false)

  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY)
        if (saved !== null) {
          setIsSidebarCollapsed(saved === "true")
        }
      }
    } catch {}
  }, [])

  useEffect(() => {
    setMounted(true)
    setUser(getCurrentUser())
  }, [pathname])

  useEffect(() => {
    setIsMobileSidebarOpen(false)
  }, [pathname])

  const toggleDesktopSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev
      try {
        if (typeof window !== "undefined") {
          window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next))
        }
      } catch {}
      return next
    })
  }

  const toggleMobileSidebar = () => {
    setIsMobileSidebarOpen((prev) => !prev)
  }

  const isLoginPage = pathname === "/login"
  const showLayout = mounted && !isLoginPage && user

  if (!mounted) {
    return null
  }

  return (
    <>
      {showLayout ? (
        <ThemeModeProvider>
          {/* Kontainer luar untuk memberikan efek "inset" pada layar besar */}
          <div className="h-screen bg-transparent p-0 sm:p-2 md:p-4">
            <div className="flex h-full w-full overflow-hidden rounded-none bg-background shadow-sm sm:rounded-xl">
              <Sidebar
                collapsed={isSidebarCollapsed}
                isMobileOpen={isMobileSidebarOpen}
                onMobileClose={() => setIsMobileSidebarOpen(false)}
                onToggleDesktop={toggleDesktopSidebar}
              />
              {/* Kontainer konten utama dengan padding yang konsisten */}
              <div className="flex min-w-0 flex-1 flex-col gap-6 overflow-y-auto p-4 sm:p-6">
                <Header
                  onToggleMobileSidebar={toggleMobileSidebar}
                  isMobileSidebarOpen={isMobileSidebarOpen}
                />
                <main className="flex-1">
                  <div className="flex h-full w-full max-w-full flex-col gap-6">
                    {children}
                  </div>
                </main>
              </div>
            </div>
          </div>
        </ThemeModeProvider>
      ) : (
        children
      )}
    </>
  )
}
