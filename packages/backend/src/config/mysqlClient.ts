import mysql from "mysql2/promise"

const host = process.env.DB_HOST || process.env.MYSQL_HOST || "127.0.0.1"
const port = Number(process.env.DB_PORT || process.env.MYSQL_PORT || 3306)
const user = process.env.DB_USER || process.env.MYSQL_USER || "clinic"
const password = process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || ""
const database = process.env.DB_NAME || process.env.MYSQL_DATABASE || "sistem_klinik"
const socketEnv = process.env.DB_SOCKET || process.env.MYSQL_SOCKET || ""

const config: any = {
  host,
  port,
  user,
  password,
  database,
  multipleStatements: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 5000,
}

// Only set socketPath when explicitly provided (non-empty)
if (socketEnv) config.socketPath = socketEnv

const pool = mysql.createPool(config)

export default pool
