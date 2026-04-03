import { Router } from "express"
import { ReportService } from "../services/reportService"

export const reportsRouter = Router()

reportsRouter.get("/morbiditas", async (req, res, next) => {
  try {
    const data = await ReportService.getMorbidity(10)
    res.json(data)
  } catch (error) {
    next(error)
  }
})

reportsRouter.get("/kunjungan", async (req, res, next) => {
  try {
    const data = await ReportService.getVisits()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

reportsRouter.get("/keuangan", async (req, res, next) => {
  try {
    const data = await ReportService.getFinancials()
    res.json(data)
  } catch (error) {
    next(error)
  }
})
