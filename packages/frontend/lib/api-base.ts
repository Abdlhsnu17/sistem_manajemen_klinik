export function buildApiBaseUrl(configuredEnv?: string, defaultUrl = "http://localhost:4004"): string {
  const configured = (configuredEnv || defaultUrl).replace(/\/$/, "")

  try {
    const url = new URL(configured)
    return `${url.origin}/api`
  } catch {
    const sanitized = configured.replace(/\/$/, "")
    return `${sanitized}/api`
  }
}
