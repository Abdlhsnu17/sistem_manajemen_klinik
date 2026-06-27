import type { Request, Response } from "express"
import bcrypt from "bcryptjs"
import type { CollectionName } from "../models/defaultData"
import { CollectionService } from "../services/collectionService"
import { PharmacyService } from "../services/pharmacyService"
import { AuthService } from "../services/authService"
import { sanitizeUser } from "../utils"

export class CollectionController {
  static async list<K extends CollectionName>(req: Request, res: Response, collection: K) {
    if (collection === "users") {
      const users = await AuthService.listUsers()
      return res.json(users.map(sanitizeUser))
    }

    const data = await CollectionService.list(collection)
    return res.json(data)
  }

  static async getOne<K extends CollectionName>(req: Request, res: Response, collection: K) {
    if (collection === "users") {
      const user = await AuthService.findUserById(req.params.id)
      if (!user) return res.status(404).json({ message: "Item tidak ditemukan" })
      return res.json(sanitizeUser(user))
    }

    const item = await CollectionService.findById(collection, req.params.id)
    if (!item) return res.status(404).json({ message: "Item tidak ditemukan" })
    return res.json(item)
  }

  static async create<K extends CollectionName>(req: Request, res: Response, collection: K) {
    if (collection === "users") {
      const hashedPassword = await bcrypt.hash(req.body.password, 10)
      try {
        const user = await AuthService.createUserWithPassword(req.body, hashedPassword)
        return res.status(201).json(sanitizeUser(user))
      } catch (error) {
        if ((error as Error).message.includes("terdaftar")) {
          return res.status(409).json({ message: (error as Error).message })
        }
        throw error
      }
    }

    const item = await CollectionService.createItem(collection, req.body)
    if (collection === "medicalRecords") {
      await PharmacyService.createFromMedicalRecord(item as any)
    }
    return res.status(201).json(item)
  }

  static async update<K extends CollectionName>(req: Request, res: Response, collection: K) {
    if (collection === "users") {
      const payload = { ...req.body }
      if (typeof payload.password === "string" && payload.password) {
        payload.password = await bcrypt.hash(payload.password, 10)
      } else {
        delete payload.password
      }

      const updated = await AuthService.updateUser(req.params.id, payload)
      if (!updated) return res.status(404).json({ message: "Item tidak ditemukan" })
      return res.json(sanitizeUser(updated))
    }

    const updated = await CollectionService.updateItem(collection, req.params.id, req.body)
    if (!updated) return res.status(404).json({ message: "Item tidak ditemukan" })
    return res.json(updated)
  }

  static async remove<K extends CollectionName>(req: Request, res: Response, collection: K) {
    if (collection === "users") {
      const deleted = await AuthService.deleteUser(req.params.id)
      if (!deleted) return res.status(404).json({ message: "Item tidak ditemukan" })
      return res.status(204).end()
    }

    const deleted = await CollectionService.deleteItem(collection, req.params.id)
    if (!deleted) return res.status(404).json({ message: "Item tidak ditemukan" })
    return res.status(204).end()
  }
}
