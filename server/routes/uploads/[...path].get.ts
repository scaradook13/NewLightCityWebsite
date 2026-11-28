import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  getSafeUploadMime,
  resolveLegacyPublicUploadsDir,
  resolveUploadsDir,
} from '../../utils/uploads'

export default defineEventHandler(async (event) => {
  const rawPath = String(getRouterParam(event, 'path') || '').trim()
  const mime = getSafeUploadMime(rawPath)

  if (!mime) {
    throw createError({ statusCode: 404, statusMessage: 'File not found.' })
  }

  const config = useRuntimeConfig(event)
  const candidatePaths = [
    resolve(resolveUploadsDir(config.uploadsDir), rawPath),
    resolve(resolveLegacyPublicUploadsDir(), rawPath),
  ]

  for (const filePath of candidatePaths) {
    try {
      const data = await readFile(filePath)
      setHeader(event, 'Content-Type', mime)
      setHeader(event, 'Cache-Control', 'public, max-age=31536000, immutable')
      setHeader(event, 'X-Content-Type-Options', 'nosniff')
      return data
    } catch {
      // Try next fallback location
    }
  }

  throw createError({ statusCode: 404, statusMessage: 'Uploaded image not found.' })
})
