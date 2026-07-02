import type { CollectionName, DefaultData } from "../models/defaultData";
import { readCollection, writeCollection } from "../models/store";

type ItemOf<K extends CollectionName> = DefaultData[K][number];

export class CollectionRepository {
  static async findAll<K extends CollectionName>(collection: K): Promise<DefaultData[K]> {
    return readCollection(collection);
  }

  static async findById<K extends CollectionName>(collection: K, id: string): Promise<ItemOf<K> | null> {
    const data = await this.findAll(collection);
    return data.find((record) => record.id === id) ?? null;
  }

  static async insert<K extends CollectionName>(collection: K, item: ItemOf<K>): Promise<ItemOf<K>> {
    const data = await this.findAll(collection);
    await writeCollection(collection, [...data, item] as DefaultData[K]);
    return item;
  }

  static async update<K extends CollectionName>(collection: K, id: string, item: ItemOf<K>): Promise<ItemOf<K> | null> {
    const data = await this.findAll(collection);
    const index = data.findIndex((record) => record.id === id);
    if (index === -1) return null;

    const next = [...data];
    next[index] = item;
    await writeCollection(collection, next as DefaultData[K]);
    return item;
  }

  static async delete<K extends CollectionName>(collection: K, id: string): Promise<boolean> {
    const data = await this.findAll(collection);
    const next = data.filter((record) => record.id !== id);
    if (next.length === data.length) return false;

    await writeCollection(collection, next as DefaultData[K]);
    return true;
  }
}
