import { Router } from "express"
import { InsuranceService } from "../services/insuranceService"

export const insuranceRouter = Router()

insuranceRouter.get("/profiles", async (req, res, next) => {
  try {
    const data = await InsuranceService.listProfiles()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

insuranceRouter.post("/profiles", async (req, res, next) => {
  try {
    const record = await InsuranceService.createProfile(req.body)
    res.status(201).json(record)
  } catch (error) {
    next(error)
  }
})

insuranceRouter.put("/profiles/:id", async (req, res, next) => {
  try {
    const updated = await InsuranceService.updateProfile(req.params.id, req.body)
    if (!updated) {
      return res.status(404).json({ message: "Profil asuransi tidak ditemukan" })
    }
    res.json(updated)
  } catch (error) {
    next(error)
  }
})

insuranceRouter.get("/bridge/members", async (req, res, next) => {
  try {
    const data = await InsuranceService.listBridgeMembers()
    res.json(data)
  } catch (error) {
    next(error)
  }
})

insuranceRouter.post("/bridge/bpjs", async (req, res, next) => {
  try {
    const { participantNumber } = req.body
    const result = await InsuranceService.verifyBpjs(participantNumber)
    res.json(result)
  } catch (error) {
    next(error)
  }
})
