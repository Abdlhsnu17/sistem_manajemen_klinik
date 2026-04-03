"use client"

import Header from "@/components/header"
import Sidebar from "@/components/sidebar"
import { ThemeModeProvider } from "@/components/theme-mode-provider"
import { getCurrentUser } from "@/lib/auth-utils"
import { usePathname } from "next/navigation"
import type React from "react"
import { useEffect, useState } from "react"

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
          <div className="flex h-screen bg-background">
            <Sidebar
              collapsed={isSidebarCollapsed}
              isMobileOpen={isMobileSidebarOpen}
              onMobileClose={() => setIsMobileSidebarOpen(false)}
              onToggleDesktop={toggleDesktopSidebar}
            />
            <div className="flex flex-1 flex-col overflow-hidden transition-all duration-300">
              <Header
                onToggleMobileSidebar={toggleMobileSidebar}
                isMobileSidebarOpen={isMobileSidebarOpen}
              />
              <main className="flex-1 overflow-auto bg-transparent">
                <div className="mx-auto flex w-full max-w-full flex-col gap-6 px-4 py-6 sm:px-6 md:px-10 lg:px-12">
                  {children}
                </div>
              </main>
            </div>
          </div>
        </ThemeModeProvider>
      ) : (
        children
      )}
    </>
  )
}
