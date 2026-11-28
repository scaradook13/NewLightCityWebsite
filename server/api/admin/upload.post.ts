import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { requireRoles } from '../../utils/auth'

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

const MAX_BYTES = 5 * 1024 * 1024 // 5 MB

export default defineEventHandler(async (event) => {
  await requireRoles(event, ['system_admin'])

  const parts = await readMultipartFormData(event)
  const filePart = parts?.find((p) => p.name === 'file' && p.data && p.data.length > 0)

  if (!filePart) {
    throw createError({ statusCode: 400, statusMessage: 'No image file provided.' })
  }

  const mime = (filePart.type || '').toLowerCase()
  const ext = ALLOWED_MIME[mime]
  if (!ext) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Unsupported file type. Allowed: JPG, PNG, WebP, AVIF.',
    })
  }

  if (filePart.data.length > MAX_BYTES) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Image exceeds 5 MB limit.',
    })
  }

  const baseRaw = (filePart.filename || 'upload')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'image'

  const fileName = `${Date.now()}-${baseRaw}.${ext}`
  const uploadsDir = resolve(process.cwd(), 'public', 'uploads')
  await mkdir(uploadsDir, { recursive: true })
  await writeFile(resolve(uploadsDir, fileName), filePart.data)

  setResponseStatus(event, 201)
  return {
    ok: true,
    url: `/uploads/${fileName}`,
  }
})
