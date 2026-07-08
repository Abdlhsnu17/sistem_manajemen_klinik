import type { CollectionName, DefaultData } from "../models/defaultData"
import { CollectionRepository } from "../repositories/collectionRepository"
import { generateId, getNextQueueNumber, now } from "../utils"

type ItemOf<K extends CollectionName> = DefaultData[K][number]

export class CollectionService {
  static async list<K extends CollectionName>(collection: K): Promise<DefaultData[K]> {
    return await CollectionRepository.findAll(collection)
  }

  static async findById<K extends CollectionName>(collection: K, id: string): Promise<ItemOf<K> | null> {
    return CollectionRepository.findById(collection, id)
  }

  static async createItem<K extends CollectionName>(collection: K, payload: Partial<ItemOf<K>>): Promise<ItemOf<K>> {
    const data = await CollectionRepository.findAll(collection)
    const item = this.buildItem(collection, payload, data)
    return CollectionRepository.insert(collection, item)
  }

  static async updateItem<K extends CollectionName>(collection: K, id: string, payload: Partial<ItemOf<K>>): Promise<ItemOf<K> | null> {
    const existing = await CollectionRepository.findById(collection, id)
    if (!existing) return null
    const updated = { ...existing, ...(payload as ItemOf<K>), updatedAt: now() } as ItemOf<K>
    return CollectionRepository.update(collection, id, updated)
  }

  static async deleteItem<K extends CollectionName>(collection: K, id: string): Promise<boolean> {
    return CollectionRepository.delete(collection, id)
  }

  private static buildItem<K extends CollectionName>(collection: K, payload: Partial<ItemOf<K>>, existing: DefaultData[K]): ItemOf<K> {
    const generatedId = (payload as any).id || generateId()
    const createdAt = (payload as any).createdAt || now()
    const normalized = { ...(payload as ItemOf<K>), id: generatedId, createdAt } as ItemOf<K>

    if (collection === "appointments") {
      const appointment = normalized as ItemOf<K> & { queueNumber?: number; date?: string }
      const date = appointment.date || new Date().toISOString().split("T")[0]
      const queueNumber = appointment.queueNumber ?? getNextQueueNumber(date, existing as DefaultData["appointments"])
      Object.assign(appointment, { date, queueNumber })
      return appointment as ItemOf<K>
    }

    if (["patients", "medicines", "medicalRecords", "radiologyOrders", "clinicalDocuments"].includes(collection)) {
      ;(normalized as ItemOf<K> & { updatedAt?: string }).updatedAt = now()
    }

    if (collection === "radiologyOrders") {
      Object.assign(normalized, {
        priority: (normalized as any).priority ?? "routine",
        status: (normalized as any).status ?? "requested",
        requestedAt: (normalized as any).requestedAt ?? now(),
      })
    }

    if (collection === "clinicalDocuments") {
      Object.assign(normalized, {
        status: (normalized as any).status ?? "draft",
      })
    }

    return normalized
  }
}
