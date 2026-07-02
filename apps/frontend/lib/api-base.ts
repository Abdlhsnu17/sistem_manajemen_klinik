export function buildApiBaseUrl(configuredEnv?: string, defaultUrl = "/api"): string {
  const configured = (configuredEnv || defaultUrl).replace(/\/$/, "")

  if (configured.startsWith("/")) {
    return configured.endsWith("/api") ? configured : `${configured}/api`
  }

  try {
    const url = new URL(configured)
    const isBrowser = typeof window !== "undefined"
    const isLocalBackend = ["localhost", "127.0.0.1", "::1"].includes(url.hostname)
    const isRemoteFrontend = isBrowser && !["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)

    if (isLocalBackend && isRemoteFrontend) {
      return "/api"
    }

    return `${url.origin}/api`
  } catch {
    const sanitized = configured.replace(/\/$/, "")
    return `${sanitized}/api`
  }
}
