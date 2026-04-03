import type { Request, Response } from "express"
import type { CollectionName } from "../models/defaultData"
import { CollectionService } from "../services/collectionService"
import { PharmacyService } from "../services/pharmacyService"

export class CollectionController {
  static async list<K extends CollectionName>(req: Request, res: Response, collection: K) {
    const data = await CollectionService.list(collection)
    return res.json(data)
  }

  static async getOne<K extends CollectionName>(req: Request, res: Response, collection: K) {
    const item = await CollectionService.findById(collection, req.params.id)
    if (!item) return res.status(404).json({ message: "Item tidak ditemukan" })
    return res.json(item)
  }

  static async create<K extends CollectionName>(req: Request, res: Response, collection: K) {
    const item = await CollectionService.createItem(collection, req.body)
    if (collection === "medicalRecords") {
      await PharmacyService.createFromMedicalRecord(item as any)
    }
    return res.status(201).json(item)
  }

  static async update<K extends CollectionName>(req: Request, res: Response, collection: K) {
    const updated = await CollectionService.updateItem(collection, req.params.id, req.body)
    if (!updated) return res.status(404).json({ message: "Item tidak ditemukan" })
    return res.json(updated)
  }

  static async remove<K extends CollectionName>(req: Request, res: Response, collection: K) {
    const deleted = await CollectionService.deleteItem(collection, req.params.id)
    if (!deleted) return res.status(404).json({ message: "Item tidak ditemukan" })
    return res.status(204).end()
  }
}
