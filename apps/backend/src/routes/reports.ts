import { Router } from "express"
import { ReportService } from "../services/reportService"
import { PdfReportService } from "../services/pdfReportService"
import { requireRole } from "../middlewares/auth"
import { sendSuccess } from "../utils/apiResponse"

export const reportsRouter = Router()
const requireReportsAccess = requireRole("admin")

/**
 * @openapi
 * /reports/morbiditas:
 *   get:
 *     tags: [Reports]
 *     summary: Laporan morbiditas (10 diagnosis terbanyak)
 *     responses:
 *       200: { description: OK }
 */
reportsRouter.get("/morbiditas", requireReportsAccess, async (req, res, next) => {
  try {
    const data = await ReportService.getMorbidity(10)
    sendSuccess(res, data)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/morbiditas/pdf:
 *   get:
 *     tags: [Reports]
 *     summary: Unduh laporan morbiditas dalam format PDF
 *     responses:
 *       200:
 *         description: File PDF
 *         content:
 *           application/pdf: {}
 */
reportsRouter.get("/morbiditas/pdf", requireReportsAccess, async (req, res, next) => {
  try {
    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", "attachment; filename=laporan-morbiditas.pdf")
    const doc = await PdfReportService.buildMorbidityPdf()
    doc.pipe(res)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/kunjungan:
 *   get:
 *     tags: [Reports]
 *     summary: Laporan kunjungan pasien (harian/bulanan/tahunan)
 *     responses:
 *       200: { description: OK }
 */
reportsRouter.get("/kunjungan", requireReportsAccess, async (req, res, next) => {
  try {
    const data = await ReportService.getVisits()
    sendSuccess(res, data)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/kunjungan/pdf:
 *   get:
 *     tags: [Reports]
 *     summary: Unduh laporan kunjungan dalam format PDF
 *     responses:
 *       200:
 *         description: File PDF
 *         content:
 *           application/pdf: {}
 */
reportsRouter.get("/kunjungan/pdf", requireReportsAccess, async (req, res, next) => {
  try {
    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", "attachment; filename=laporan-kunjungan.pdf")
    const doc = await PdfReportService.buildVisitsPdf()
    doc.pipe(res)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/keuangan:
 *   get:
 *     tags: [Reports]
 *     summary: Laporan keuangan (pendapatan per dokter/layanan/metode)
 *     responses:
 *       200: { description: OK }
 */
reportsRouter.get("/keuangan", requireReportsAccess, async (req, res, next) => {
  try {
    const data = await ReportService.getFinancials()
    sendSuccess(res, data)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/keuangan/pdf:
 *   get:
 *     tags: [Reports]
 *     summary: Unduh laporan keuangan dalam format PDF
 *     responses:
 *       200:
 *         description: File PDF
 *         content:
 *           application/pdf: {}
 */
reportsRouter.get("/keuangan/pdf", requireReportsAccess, async (req, res, next) => {
  try {
    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", "attachment; filename=laporan-keuangan.pdf")
    const doc = await PdfReportService.buildFinancialsPdf()
    doc.pipe(res)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/rujukan:
 *   get:
 *     tags: [Reports]
 *     summary: Laporan jumlah dan jenis rujukan (filter periode & fasilitas)
 *     responses:
 *       200: { description: OK }
 */
reportsRouter.get("/rujukan", requireReportsAccess, async (req, res, next) => {
  try {
    const { from, to, facilityId } = req.query
    const data = await ReportService.getReferralStats({
      from: from as string | undefined,
      to: to as string | undefined,
      facilityId: facilityId as string | undefined,
    })
    sendSuccess(res, data)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /reports/rujukan/pdf:
 *   get:
 *     tags: [Reports]
 *     summary: Unduh laporan rujukan dalam format PDF
 *     responses:
 *       200:
 *         description: File PDF
 *         content:
 *           application/pdf: {}
 */
reportsRouter.get("/rujukan/pdf", requireReportsAccess, async (req, res, next) => {
  try {
    const { from, to, facilityId } = req.query
    res.setHeader("Content-Type", "application/pdf")
    res.setHeader("Content-Disposition", "attachment; filename=laporan-rujukan.pdf")
    const doc = await PdfReportService.buildReferralReportPdf({
      from: from as string | undefined,
      to: to as string | undefined,
      facilityId: facilityId as string | undefined,
    })
    doc.pipe(res)
  } catch (error) {
    next(error)
  }
})
