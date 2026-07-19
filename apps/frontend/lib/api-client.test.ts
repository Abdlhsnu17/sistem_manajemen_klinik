import { afterEach, describe, expect, it, vi } from "vitest"
import { ApiClientError, apiClient, isForbiddenApiError } from "./api-client"

describe("ApiClient authorization errors", () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it("mengembalikan error 403 terstruktur tanpa console error", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined)
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "HTTP_403", message: "Anda tidak memiliki akses untuk aksi ini" },
          requestId: "request-403",
        }),
        { status: 403, headers: { "content-type": "application/json" } },
      ),
    ))

    const request = apiClient.getAppointments()

    await expect(request).rejects.toMatchObject({
      name: "ApiClientError",
      status: 403,
      method: "GET",
      path: "/appointments",
      requestId: "request-403",
    } satisfies Partial<ApiClientError>)
    await expect(request.catch((error) => isForbiddenApiError(error))).resolves.toBe(true)
    expect(consoleError).not.toHaveBeenCalled()
  })
})
