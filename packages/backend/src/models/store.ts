import { promises as fs } from "fs";
import path from "path";
import db from "../config/mysqlClient";
import { getRedisClient } from "../config/redisClient";
import {
  CollectionName,
  DEFAULT_ADMIN_USER,
  DEFAULT_SUPER_ADMIN_USER,
  defaultData,
  DefaultData,
} from "./defaultData";
import type { User } from "../types"

const DATA_DIR = path.resolve(__dirname, "../data")
const SCHEMA_FILE = process.env.DB_SCHEMA_FILE || path.resolve(__dirname, "..", "..", "..", "db", "schema.sql")

const REDIS_PREFIX = "clinic:collection:"
const getFilePath = (collection: CollectionName) => path.join(DATA_DIR, `${collection}.json`)
const getRedisKey = (collection: CollectionName) => `${REDIS_PREFIX}${collection}`
const REQUIRED_DEFAULT_USERS = [DEFAULT_SUPER_ADMIN_USER, DEFAULT_ADMIN_USER]

function withRequiredDefaultUsers(users: User[]) {
  const missingUsers = REQUIRED_DEFAULT_USERS.filter(
    (requiredUser) =>
      !users.some((user) => user.username === requiredUser.username || user.email === requiredUser.email),
  )

  if (missingUsers.length === 0) return users
  return [...missingUsers, ...users]
}

async function ensureDefaultUsersInMysql() {
  try {
    await db.query("ALTER TABLE users ADD COLUMN avatarUrl varchar(255) DEFAULT NULL")
  } catch {
    // Existing databases may already have the column or lack ALTER privileges.
  }

  try {
    await db.query(
      "ALTER TABLE users MODIFY role enum('super-admin','admin','admin-ruangan','dokter','bidan','perawat','apoteker','analis-lab','resepsionis','kasir','manajemen','pasien') NOT NULL",
    )
  } catch (error) {
    console.warn("[store] mysql role enum update skipped:", (error as Error)?.message ?? error)
  }

  try {
    for (const user of REQUIRED_DEFAULT_USERS) {
      await db.query(
        `INSERT INTO users (id, username, name, email, role, password, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = VALUES(email),
           role = VALUES(role),
           password = VALUES(password)`,
        [
          user.id,
          user.username,
          user.name,
          user.email,
          user.role,
          user.password,
          user.createdAt.slice(0, 19).replace("T", " "),
        ],
      )
    }
  } catch (error) {
    console.warn("[store] mysql default user seed failed:", (error as Error)?.message ?? error)
  }
}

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
  // Skema database sekarang diatur sepenuhnya oleh skrip `test-database.js`.
  // Menonaktifkan ini akan menghilangkan error 'Access Denied' saat startup.
  // await ensureSchema()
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

    if (collection === "users") {
      const usersWithDefaults = withRequiredDefaultUsers(collectionFileData[collection] as User[])
      if (usersWithDefaults.length !== (collectionFileData[collection] as User[]).length) {
        collectionFileData[collection] = usersWithDefaults as DefaultData[CollectionName]
        await fs.writeFile(filePath, JSON.stringify(usersWithDefaults, null, 2), "utf-8")
      }
    }
  }

  let mysqlAvailable = false
  const mysqlCollectionData: Partial<Record<CollectionName, DefaultData[CollectionName]>> = {}

  await ensureDefaultUsersInMysql()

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
        const parsed = typeof row.data === "string" ? JSON.parse(row.data) : row.data
        if (collection === "users") {
          const usersWithDefaults = withRequiredDefaultUsers(parsed as User[])
          mysqlCollectionData[collection] = usersWithDefaults as DefaultData[CollectionName]
          if (usersWithDefaults.length !== (parsed as User[]).length) {
            await db.query("UPDATE collections SET data = ? WHERE name = ?", [JSON.stringify(usersWithDefaults), collection])
          }
        } else {
          mysqlCollectionData[collection] = parsed
        }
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
