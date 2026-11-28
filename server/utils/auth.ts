import { createHmac, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'
import { getDb } from '../db'
import { adminUsers } from '../db/schema'
import type { AdminRole, AuthUser } from '../../shared/types/admin'

const COOKIE_NAME = 'nlc_admin_session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

function signPayload(payload: string, secret: string): string {
  const sig = createHmac('sha256', secret).update(payload).digest('hex')
  return `${payload}.${sig}`
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  if (bufA.length !== bufB.length) return false
  return timingSafeEqual(bufA, bufB)
}

export function createUserSession(event: H3Event, user: AuthUser): void {
  const config = useRuntimeConfig(event)
  const secret = String(config.sessionSecret || 'nlc-fallback-secret')
  const issuedAt = Date.now().toString()
  const payload = `u:${user.id}:${user.role}:${issuedAt}`
  const token = signPayload(payload, secret)

  setCookie(event, COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })
}

export function clearAdminSession(event: H3Event): void {
  deleteCookie(event, COOKIE_NAME, { path: '/' })
}

export async function getAuthUser(event: H3Event): Promise<AuthUser | null> {
  // Memoize per request
  if ('_authUser' in event.context) {
    return event.context._authUser as AuthUser | null
  }

  const cookie = getCookie(event, COOKIE_NAME)
  if (!cookie) {
    event.context._authUser = null
    return null
  }

  const lastDot = cookie.lastIndexOf('.')
  if (lastDot <= 0) {
    event.context._authUser = null
    return null
  }

  const payload = cookie.slice(0, lastDot)
  const config = useRuntimeConfig(event)
  const secret = String(config.sessionSecret || 'nlc-fallback-secret')
  const expected = signPayload(payload, secret)

  if (!safeEqual(cookie, expected)) {
    event.context._authUser = null
    return null
  }

  const parts = payload.split(':')
  if (parts.length !== 4 || parts[0] !== 'u') {
    event.context._authUser = null
    return null
  }

  const userId = Number(parts[1])
  const issuedAt = Number(parts[3])
  if (!Number.isInteger(userId) || userId <= 0 || !Number.isFinite(issuedAt)) {
    event.context._authUser = null
    return null
  }

  if (Date.now() - issuedAt > SESSION_MAX_AGE * 1000) {
    event.context._authUser = null
    return null
  }

  try {
    const db = getDb(config.databaseUrl)
    const [row] = await db
      .select({
        id: adminUsers.id,
        fullName: adminUsers.fullName,
        email: adminUsers.email,
        role: adminUsers.role,
        isActive: adminUsers.isActive,
      })
      .from(adminUsers)
      .where(eq(adminUsers.id, userId))
      .limit(1)

    if (!row || !row.isActive) {
      event.context._authUser = null
      return null
    }

    const authUser: AuthUser = {
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      role: row.role as AdminRole,
      isActive: row.isActive,
    }
    event.context._authUser = authUser
    return authUser
  } catch {
    event.context._authUser = null
    return null
  }
}

export async function requireAuth(event: H3Event): Promise<AuthUser> {
  const user = await getAuthUser(event)
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Authentication required. Please sign in at /admin.',
    })
  }
  return user
}

export async function requireRoles(event: H3Event, allowedRoles: AdminRole[]): Promise<AuthUser> {
  const user = await requireAuth(event)
  if (!allowedRoles.includes(user.role)) {
    throw createError({
      statusCode: 403,
      statusMessage: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
    })
  }
  return user
}
