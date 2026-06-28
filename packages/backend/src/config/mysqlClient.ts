import mysql from "mysql2/promise";

const host = process.env.DB_HOST ?? process.env.MYSQL_HOST ?? "127.0.0.1"
const port = Number(process.env.DB_PORT ?? process.env.MYSQL_PORT ?? 3306)
const user = process.env.DB_USER ?? process.env.MYSQL_USER ?? "root"
const password = process.env.DB_PASSWORD ?? process.env.MYSQL_PASSWORD ?? ""
const database = process.env.DB_NAME ?? process.env.MYSQL_DATABASE ?? "sistem_klinik"
const socketEnv = process.env.DB_SOCKET ?? process.env.MYSQL_SOCKET ?? ""

const config: any = {
  host,
  port,
  user,
  password,
  database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 5000,
}

// Only set socketPath when explicitly provided (non-empty)
if (socketEnv) config.socketPath = socketEnv

console.log("🔴 DEBUG: MySQL Connection Config 🔴");
console.log(JSON.stringify({
  host: config.host,
  port: config.port,
  user: config.user,
  database: config.database,
  socketPath: config.socketPath || '(not set)',
}, null, 2));
console.log("Ensure the above configuration matches your local MySQL setup.");
console.log("The password is being read from your .env file but is not displayed here for security.");

const pool = mysql.createPool(config)

export default pool
