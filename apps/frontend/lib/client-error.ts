"use client"

type ClientErrorContext = {
  module: string
  action: string
  entityId?: string | null
  method?: string
  path?: string
  status?: number
}

type ErrorPayload = {
  message?: unknown
  requestId?: unknown
}

function serializeError(error: unknown): unknown {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: getErrorMessage(error),
      stack: error.stack,
    }
  }

  return error
}

export function getErrorMessage(error: unknown, fallback = "Terjadi kesalahan."): string {
  if (error instanceof Error && error.message) return error.message
  if (typeof error === "string" && error.trim()) return error
  return fallback
}

export function createErrorDescription(error: unknown, context: ClientErrorContext): string {
  const details = [
    `Modul: ${context.module}`,
    `Aksi: ${context.action}`,
    context.entityId ? `ID: ${context.entityId}` : null,
    context.method && context.path ? `Endpoint: ${context.method} ${context.path}` : null,
    context.status ? `Status: HTTP ${context.status}` : null,
    `Penyebab: ${getErrorMessage(error)}`,
  ].filter(Boolean)

  return details.join(" | ")
}

export function logClientError(error: unknown, context: ClientErrorContext) {
  console.error("[client-error]", {
    ...context,
    message: getErrorMessage(error),
    error: serializeError(error),
  })
}

export function getApiPayloadMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null
  const { message } = payload as ErrorPayload
  return typeof message === "string" && message.trim() ? message : null
}

export function getApiRequestId(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null
  const { requestId } = payload as ErrorPayload
  return typeof requestId === "string" && requestId.trim() ? requestId : null
}
