import db from "../config/mysqlClient"
import type { AuditLog, LogbookDailyDetail, LogbookDailySummary, LogbookEntry, LogbookStatus, User } from "../types"
import { generateId } from "../utils"
import { createHttpError } from "../utils/httpError"

type EntryInput = Pick<LogbookEntry, "entryDate" | "activity" | "quantity" | "criteria" | "supportingDocumentName" | "target" | "result" | "progress" | "notes">

function asDate(value: unknown) {
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  return String(value).slice(0, 10)
}

function asIso(value: unknown) {
  if (value instanceof Date) return value.toISOString()
  return String(value)
}

function parseJson(value: unknown) {
  if (typeof value !== "string") return value
  try { return JSON.parse(value) } catch { return value }
}

function mapEntry(row: Record<string, unknown>): LogbookEntry {
  return {
    ...row,
    entryDate: asDate(row.entryDate),
    progress: Number(row.progress),
    createdAt: asIso(row.createdAt),
    updatedAt: asIso(row.updatedAt),
    validatedAt: row.validatedAt ? asIso(row.validatedAt) : undefined,
  } as LogbookEntry
}

function mapAudit(row: Record<string, unknown>): AuditLog {
  return {
    id: String(row.id), collection: String(row.collection), itemId: String(row.itemId),
    action: row.action as AuditLog["action"], userId: row.userId as string | undefined,
    username: row.username as string | undefined, role: row.role as User["role"] | undefined,
    before: parseJson(row.beforeSnapshot), after: parseJson(row.afterSnapshot),
    reason: row.reason as string | undefined, createdAt: asIso(row.createdAt),
  }
}

export class LogbookService {
  static async getStaffDirectory() {
    const [rows] = await db.query("SELECT id, name, role FROM users ORDER BY name ASC") as unknown as [Array<{ id: string; name: string; role: string }>]
    return rows
  }

  static async create(user: User, input: EntryInput) {
    const entryDate = input.entryDate
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) throw createHttpError(400, "Tanggal logbook tidak valid")
    if (!input.activity?.trim()) throw createHttpError(400, "Kegiatan wajib diisi")
    const progress = Number(input.progress)
    if (!Number.isFinite(progress) || progress < 0 || progress > 100) throw createHttpError(400, "Progres harus antara 0 sampai 100")
    const id = generateId()
    await db.query(
      `INSERT INTO logbook_entries (id,userId,userName,role,entryDate,activity,quantity,criteria,supportingDocumentName,target,result,progress,notes,status)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'menunggu')`,
      [id, user.id, user.name, user.role, entryDate, input.activity.trim(), input.quantity || null, input.criteria || null, input.supportingDocumentName || null, input.target || null, input.result || null, progress, input.notes || null],
    )
    return this.findById(id)
  }

  static async findById(id: string) {
    const [rows] = await db.query("SELECT * FROM logbook_entries WHERE id = ?", [id]) as unknown as [Record<string, unknown>[]]
    return rows[0] ? mapEntry(rows[0]) : null
  }

  static async daily(userId: string, date: string): Promise<LogbookDailyDetail> {
    const [[userRows], [entryRows], [activityRows]] = await Promise.all([
      db.query("SELECT id, name, role FROM users WHERE id = ?", [userId]) as unknown as Promise<[Record<string, unknown>[]]>,
      db.query("SELECT * FROM logbook_entries WHERE userId = ? AND entryDate = ? ORDER BY createdAt DESC", [userId, date]) as unknown as Promise<[Record<string, unknown>[]]>,
      db.query("SELECT * FROM audit_logs WHERE userId = ? AND DATE(createdAt) = ? ORDER BY createdAt DESC", [userId, date]) as unknown as Promise<[Record<string, unknown>[]]>,
    ])
    const user = userRows[0]
    if (!user) throw createHttpError(404, "Pengguna tidak ditemukan")
    const entries = entryRows.map(mapEntry)
    const percentage = entries.length ? Math.round(entries.reduce((total, item) => total + item.progress, 0) / entries.length) : 0
    return {
      date, userId, userName: String(user.name), role: user.role as User["role"], percentage,
      hasEntry: entries.length > 0, entryCount: entries.length,
      pendingCount: entries.filter((entry) => entry.status === "menunggu").length,
      approvedCount: entries.filter((entry) => entry.status === "disetujui").length,
      entries, systemActivities: activityRows.map(mapAudit),
    }
  }

  static async summaries(from: string, to: string, userId?: string): Promise<LogbookDailySummary[]> {
    const conditions = ["entryDate BETWEEN ? AND ?"]
    const params: unknown[] = [from, to]
    if (userId) { conditions.push("userId = ?"); params.push(userId) }
    const [rows] = await db.query(
      `SELECT userId, userName, role, entryDate, ROUND(AVG(progress)) AS percentage, COUNT(*) AS entryCount,
       SUM(status = 'menunggu') AS pendingCount, SUM(status = 'disetujui') AS approvedCount
       FROM logbook_entries WHERE ${conditions.join(" AND ")}
       GROUP BY userId, userName, role, entryDate ORDER BY entryDate DESC, userName ASC`, params,
    ) as unknown as [Record<string, unknown>[]]
    return rows.map((row) => ({ date: asDate(row.entryDate), userId: String(row.userId), userName: String(row.userName), role: row.role as User["role"], percentage: Number(row.percentage), hasEntry: true, entryCount: Number(row.entryCount), pendingCount: Number(row.pendingCount), approvedCount: Number(row.approvedCount) }))
  }

  static async validate(id: string, status: LogbookStatus, validatorName: string, validationNote?: string) {
    if (!['disetujui', 'perlu-revisi'].includes(status)) throw createHttpError(400, "Status validasi tidak valid")
    const [result] = await db.query(
      "UPDATE logbook_entries SET status = ?, validatedBy = ?, validatedAt = NOW(), validationNote = ? WHERE id = ?",
      [status, validatorName, validationNote || null, id],
    ) as unknown as [{ affectedRows: number }]
    if (!result.affectedRows) throw createHttpError(404, "Entri logbook tidak ditemukan")
    return this.findById(id)
  }
}
