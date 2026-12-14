export * from "@sistem-klinik/types";

import type { AuditLog, UserRole } from "@sistem-klinik/types"

export type LogbookStatus = "menunggu" | "disetujui" | "perlu-revisi"

export interface LogbookEntry {
  id: string
  userId: string
  userName: string
  role: UserRole
  entryDate: string
  activity: string
  quantity?: string
  criteria?: string
  supportingDocumentName?: string
  target?: string
  result?: string
  progress: number
  notes?: string
  status: LogbookStatus
  validatedBy?: string
  validatedAt?: string
  validationNote?: string
  createdAt: string
  updatedAt: string
}

export interface LogbookDailySummary {
  date: string
  userId: string
  userName: string
  role: UserRole
  percentage: number
  hasEntry: boolean
  entryCount: number
  pendingCount: number
  approvedCount: number
}

export interface LogbookDailyDetail extends LogbookDailySummary {
  entries: LogbookEntry[]
  systemActivities: AuditLog[]
}
