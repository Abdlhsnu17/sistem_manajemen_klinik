import { readCollection, writeCollection } from "../models/store"
import type { CollectionName, DefaultData } from "../models/defaultData"
import { generateId, getNextQueueNumber, now } from "../utils"

type ItemOf<K extends CollectionName> = DefaultData[K][number]

export class CollectionService {
  static async list<K extends CollectionName>(collection: K): Promise<DefaultData[K]> {
    return await readCollection(collection)
  }

  static async findById<K extends CollectionName>(collection: K, id: string): Promise<ItemOf<K> | null> {
    const data = await readCollection(collection)
    const item = data.find((record) => record.id === id)
    return item || null
  }

  static async createItem<K extends CollectionName>(collection: K, payload: Partial<ItemOf<K>>): Promise<ItemOf<K>> {
    const data = await readCollection(collection)
    const item = this.buildItem(collection, payload, data)
    await writeCollection(collection, [...data, item] as DefaultData[K])
    return item
  }

  static async updateItem<K extends CollectionName>(collection: K, id: string, payload: Partial<ItemOf<K>>): Promise<ItemOf<K> | null> {
    const data = await readCollection(collection)
    const idx = data.findIndex((record) => record.id === id)
    if (idx === -1) return null
    const existing = data[idx]
    const updated = { ...existing, ...(payload as ItemOf<K>), updatedAt: now() } as ItemOf<K>
    const next = [...data]
    next[idx] = updated
    await writeCollection(collection, next as DefaultData[K])
    return updated
  }

  static async deleteItem<K extends CollectionName>(collection: K, id: string): Promise<boolean> {
    const data = await readCollection(collection)
    const next = data.filter((record) => record.id !== id)
    if (next.length === data.length) return false
    await writeCollection(collection, next as DefaultData[K])
    return true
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

    if (["patients", "medicines", "medicalRecords"].includes(collection)) {
      ;(normalized as ItemOf<K> & { updatedAt?: string }).updatedAt = now()
    }

    return normalized
  }
}
