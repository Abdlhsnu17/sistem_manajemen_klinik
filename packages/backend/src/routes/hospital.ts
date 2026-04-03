import { Router } from "express"
import { HospitalService } from "../services/hospitalService"

export const hospitalRouter = Router()

hospitalRouter.get("/beds", async (req, res, next) => {
  try {
    const data = await HospitalService.listBeds()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.put("/beds/:id", async (req, res, next) => {
  try {
    const updated = await HospitalService.updateBed(req.params.id, req.body)
    if (!updated) {
      return res.status(404).json({ message: "Tempat tidur tidak ditemukan" })
    }
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.get("/admissions", async (req, res, next) => {
  try {
    const data = await HospitalService.listAdmissions()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.post("/admissions", async (req, res, next) => {
  try {
    const admission = await HospitalService.createAdmission(req.body)
    res.status(201).json(admission)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.put("/admissions/:id", async (req, res, next) => {
  try {
    const result = await HospitalService.updateAdmission(req.params.id, req.body)
    if (!result) {
      return res.status(404).json({ message: "Data rawat inap tidak ditemukan" })
    }
    res.json(result)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.put("/admissions/:id/discharge", async (req, res, next) => {
  try {
    const result = await HospitalService.dischargeAdmission(req.params.id)
    if (!result) {
      return res.status(404).json({ message: "Data rawat inap tidak ditemukan" })
    }
    res.json(result)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.delete("/admissions/:id?", async (req, res, next) => {
  try {
    const admissionId =
      typeof req.params.id === "string" && req.params.id.trim() !== "" ? req.params.id : undefined

    if (!admissionId) {
      return res.status(400).json({ message: "ID rawat inap tidak diberikan" })
    }

    const success = await HospitalService.deleteAdmission(admissionId)
    if (!success) {
      return res.status(404).json({ message: "Data rawat inap tidak ditemukan" })
    }

    res.status(204).send()
  } catch (error) {
    next(error)
  }
})

hospitalRouter.get("/visits", async (req, res, next) => {
  try {
    const data = await HospitalService.listVisitNotes()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.post("/visits", async (req, res, next) => {
  try {
    const note = await HospitalService.addVisitNote(req.body)
    res.status(201).json(note)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.put("/visits/:id", async (req, res, next) => {
  try {
    const updated = await HospitalService.updateVisitNote(req.params.id, req.body)
    if (!updated) {
      return res.status(404).json({ message: "Catatan visit dokter tidak ditemukan" })
    }
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

hospitalRouter.delete("/visits/:id", async (req, res, next) => {
  try {
    const success = await HospitalService.deleteVisitNote(req.params.id)
    if (!success) {
      return res.status(404).json({ message: "Catatan visit dokter tidak ditemukan" })
    }
    res.status(204).send()
  } catch (error) {
    next(error)
  }
})
