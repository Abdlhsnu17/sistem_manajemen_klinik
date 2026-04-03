export const success = (message: string) => console.log(`✅ ${message}`)
export const warn = (message: string) => console.warn(`⚠️ ${message}`)
export const info = (message: string) => console.log(message)
export const error = (message: string, err?: unknown) => console.error(`❌ ${message}`, err ?? "")
