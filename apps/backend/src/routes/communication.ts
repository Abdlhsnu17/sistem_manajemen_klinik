import { Router } from "express";
import { body } from "express-validator";
import { requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { CommunicationService } from "../services/communicationService";
import { createHttpError } from "../utils/httpError";
import { sendSuccess } from "../utils/apiResponse";

export const communicationRouter = Router()
const requireCommunicationAccess = requireRole("admin", "umum")

/**
 * @openapi
 * /communications/notifications:
 *   get:
 *     tags: [Communication]
 *     summary: List notifikasi pasien
 *     responses:
 *       200: { description: OK }
 */
communicationRouter.get("/notifications", requireCommunicationAccess, async (req, res, next) => {
  try {
    const data = await CommunicationService.listNotifications()
    sendSuccess(res, data)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /communications/notifications:
 *   post:
 *     tags: [Communication]
 *     summary: Buat notifikasi pasien
 *     responses:
 *       201: { description: Created }
 *       400: { description: Data tidak valid }
 */
communicationRouter.post(
  "/notifications",
  requireCommunicationAccess,
  validate([
    body("patientId").isString().trim().notEmpty(),
    body("channel").isIn(["sms", "whatsapp", "email"]),
    body("message").isString().trim().notEmpty(),
    body("targetAt").isString().notEmpty(),
  ]),
  async (req, res, next) => {
    try {
      const notification = await CommunicationService.createNotification(req.body)
      sendSuccess(res, notification, 201)
    } catch (error) {
      next(error)
    }
  }
)

/**
 * @openapi
 * /communications/notifications/{id}/sent:
 *   post:
 *     tags: [Communication]
 *     summary: Tandai notifikasi sudah terkirim
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Updated }
 *       404: { description: Tidak ditemukan }
 */
communicationRouter.post("/notifications/:id/sent", requireCommunicationAccess, async (req, res, next) => {
  try {
    const updated = await CommunicationService.markAsSent(req.params.id)
    if (!updated) {
      throw createHttpError(404, "Notifikasi tidak ditemukan")
    }
    sendSuccess(res, updated)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /communications/surveys:
 *   get:
 *     tags: [Communication]
 *     summary: List survei kepuasan pasien
 *     responses:
 *       200: { description: OK }
 */
communicationRouter.get("/surveys", requireCommunicationAccess, async (req, res, next) => {
  try {
    const data = await CommunicationService.listSurveys()
    sendSuccess(res, data)
  } catch (error) {
    next(error)
  }
})

/**
 * @openapi
 * /communications/surveys:
 *   post:
 *     tags: [Communication]
 *     summary: Submit survei kepuasan pasien
 *     responses:
 *       201: { description: Created }
 *       400: { description: Data tidak valid }
 */
communicationRouter.post(
  "/surveys",
  requireRole("umum", "admin"),
  validate([
    body("patientId").isString().trim().notEmpty(),
    body("rating").isInt({ min: 1, max: 5 }),
  ]),
  async (req, res, next) => {
    try {
      const survey = await CommunicationService.submitSurvey(req.body)
      sendSuccess(res, survey, 201)
    } catch (error) {
      next(error)
    }
  }
)
