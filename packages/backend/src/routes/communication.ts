import { Router } from "express"
import { CommunicationService } from "../services/communicationService"

export const communicationRouter = Router()

communicationRouter.get("/notifications", async (req, res, next) => {
  try {
    const data = await CommunicationService.listNotifications()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

communicationRouter.post("/notifications", async (req, res, next) => {
  try {
    const notification = await CommunicationService.createNotification(req.body)
    res.status(201).json(notification)
  } catch (error) {
    next(error)
  }
})

communicationRouter.post("/notifications/:id/sent", async (req, res, next) => {
  try {
    const updated = await CommunicationService.markAsSent(req.params.id)
    if (!updated) {
      return res.status(404).json({ message: "Notifikasi tidak ditemukan" })
    }
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

communicationRouter.get("/surveys", async (req, res, next) => {
  try {
    const data = await CommunicationService.listSurveys()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

communicationRouter.post("/surveys", async (req, res, next) => {
  try {
    const survey = await CommunicationService.submitSurvey(req.body)
    res.status(201).json(survey)
  } catch (error) {
    next(error)
  }
})
