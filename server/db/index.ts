import mysql from 'mysql2/promise'
import { drizzle, type MySql2Database } from 'drizzle-orm/mysql2'
import * as schema from './schema'

let pool: mysql.Pool | null = null
let dbInstance: MySql2Database<typeof schema> | null = null

export function resolveDatabaseUrl(explicitUrl?: string): string {
  return (
    process.env.NUXT_DATABASE_URL ||
    process.env.DATABASE_URL ||
    explicitUrl ||
    'mysql://root:@127.0.0.1:3306/newlightcity'
  )
}

export function getDb(explicitUrl?: string): MySql2Database<typeof schema> {
  if (!dbInstance) {
    const url = resolveDatabaseUrl(explicitUrl)
    pool = mysql.createPool({
      uri: url,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      connectTimeout: 10000,
    })
    dbInstance = drizzle(pool, { schema, mode: 'default' })
  }
  return dbInstance
}

export async function closeDb(): Promise<void> {
  if (pool) {
    await pool.end()
    pool = null
    dbInstance = null
  }
}

export { schema }
