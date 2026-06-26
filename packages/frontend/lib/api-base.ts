export function buildApiBaseUrl(configuredEnv?: string, defaultUrl = "/api"): string {
  const configured = (configuredEnv || defaultUrl).replace(/\/$/, "")

  if (configured.startsWith("/")) {
    return configured.endsWith("/api") ? configured : `${configured}/api`
  }

  try {
    const url = new URL(configured)
    return `${url.origin}/api`
  } catch {
    const sanitized = configured.replace(/\/$/, "")
    return `${sanitized}/api`
  }
}
