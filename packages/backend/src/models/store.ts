import { promises as fs } from "fs"
import path from "path"
import db from "../config/mysqlClient"
import { getRedisClient } from "../config/redisClient"
import { CollectionName, defaultData, DefaultData } from "./defaultData"

const DATA_DIR = path.resolve(__dirname, "../data")
const SCHEMA_FILE = process.env.DB_SCHEMA_FILE || path.resolve(__dirname, "..", "..", "..", "db", "schema.sql")

const REDIS_PREFIX = "clinic:collection:"
const getFilePath = (collection: CollectionName) => path.join(DATA_DIR, `${collection}.json`)
const getRedisKey = (collection: CollectionName) => `${REDIS_PREFIX}${collection}`

async function ensureSchema() {
  try {
    const sql = await fs.readFile(SCHEMA_FILE, "utf-8")
    const statements = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n")
      .split(";")
      .map((statement) => statement.trim())
      .filter(Boolean)

    for (const statement of statements) {
      try {
        await db.query(statement)
      } catch {
        // Keep startup tolerant for existing databases where tables,
        // indexes, or constraints may already exist.
      }
    }
  } catch {
    // ignore schema init failures (e.g., when database user lacks privileges)
  }
}

async function cacheToRedis<K extends CollectionName>(collection: K, data: DefaultData[K]) {
  const redis = await getRedisClient()
  if (!redis) return
  try {
    await redis.set(getRedisKey(collection), JSON.stringify(data))
  } catch (error) {
    console.warn(`[store] redis set failed for ${collection}:`, (error as Error)?.message ?? error)
  }
}

export async function initDataStore() {
  await ensureSchema()
  await fs.mkdir(DATA_DIR, { recursive: true })

  const collectionFileData: Record<CollectionName, DefaultData[CollectionName]> = {} as Record<
    CollectionName,
    DefaultData[CollectionName]
  >

  // Make sure each JSON file exists and read its contents early so the data used for
  // DB seeding comes from the disk copy (which may already contain custom entries).
  for (const collection of Object.keys(defaultData) as CollectionName[]) {
    const filePath = getFilePath(collection)
    try {
      await fs.access(filePath)
    } catch {
      await fs.writeFile(filePath, JSON.stringify(defaultData[collection], null, 2), "utf-8")
    }

    try {
      const raw = await fs.readFile(filePath, "utf-8")
      collectionFileData[collection] = JSON.parse(raw) as DefaultData[CollectionName]
    } catch (error) {
      console.warn(`[store] failed to parse ${collection} file, falling back to defaults`, (error as Error)?.message ?? error)
      collectionFileData[collection] = defaultData[collection]
    }
  }

  let mysqlAvailable = false
  const mysqlCollectionData: Partial<Record<CollectionName, DefaultData[CollectionName]>> = {}

  try {
    await db.query(
      `CREATE TABLE IF NOT EXISTS collections (
        name VARCHAR(100) PRIMARY KEY,
        data JSON NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    )
    // ensure each collection exists in the database using the file-backed data
    for (const collection of Object.keys(defaultData) as CollectionName[]) {
      const [rows] = await db.query("SELECT name FROM collections WHERE name = ? LIMIT 1", [collection])
      if ((rows as any[]).length === 0) {
        await db.query("INSERT INTO collections (name, data) VALUES (?, ?)", [
          collection,
          JSON.stringify(collectionFileData[collection]),
        ])
      }

      const [dataRows] = await db.query("SELECT data FROM collections WHERE name = ? LIMIT 1", [collection])
      const row = (dataRows as any[])[0]
      if (row?.data) {
        mysqlCollectionData[collection] = typeof row.data === "string" ? JSON.parse(row.data) : row.data
      }
    }
    mysqlAvailable = true
  } catch {
    // ignore collections init errors to keep startup clean when privileges are limited
  }
  
  // Cache the effective primary values. Prefer MySQL when available, otherwise
  // fall back to the file-backed values used during local/offline operation.
  for (const collection of Object.keys(defaultData) as CollectionName[]) {
    await cacheToRedis(collection, (mysqlAvailable ? mysqlCollectionData[collection] : undefined) ?? collectionFileData[collection])
  }
}

export async function readCollection<K extends CollectionName>(collection: K): Promise<DefaultData[K]> {
  const filePath = getFilePath(collection)
  const redis = await getRedisClient()

  // Try MySQL as primary storage
  try {
    const [rows] = await db.query("SELECT data FROM collections WHERE name = ? LIMIT 1", [collection])
    const row = (rows as any[])[0]
    if (row && row.data) {
      const parsed = typeof row.data === "string" ? JSON.parse(row.data) : row.data
      await cacheToRedis(collection, parsed)
      return parsed as DefaultData[K]
    }
  } catch (error) {
    console.warn(`[store] mysql read failed for ${collection}:`, (error as Error)?.message ?? error)
  }

  // Try Redis cache after MySQL so stale cache cannot mask primary data.
  if (redis) {
    try {
      const cached = await redis.get(getRedisKey(collection))
      if (cached) {
        return JSON.parse(cached) as DefaultData[K]
      }
    } catch (error) {
      console.warn(`[store] redis read failed for ${collection}:`, (error as Error)?.message ?? error)
    }
  }

  // Fallback to JSON files
  try {
    const raw = await fs.readFile(filePath, "utf-8")
    const parsed = JSON.parse(raw) as DefaultData[K]
    await cacheToRedis(collection, parsed)
    return parsed
  } catch (error) {
    console.warn(`[store] json read failed for ${collection}:`, (error as Error)?.message ?? error)
    return defaultData[collection]
  }
}

export async function writeCollection<K extends CollectionName>(collection: K, data: DefaultData[K]): Promise<void> {
  // Write to MySQL first (primary storage)
  try {
    await db.query(
      "INSERT INTO collections (name, data) VALUES (?, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)",
      [collection, JSON.stringify(data)]
    )
  } catch (error) {
    console.warn(`[store] mysql write failed for ${collection}:`, (error as Error)?.message ?? error)
  }

  // Also backup to JSON files for fallback
  const filePath = getFilePath(collection)
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8")
  } catch (error) {
    console.warn(`[store] json write failed for ${collection}:`, (error as Error)?.message ?? error)
  }

  // Update Redis cache
  await cacheToRedis(collection, data)
}
