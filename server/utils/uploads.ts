import { extname, resolve } from 'node:path'

export const ALLOWED_UPLOAD_MIMES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
}

export const UPLOAD_EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
}

export function resolveUploadsDir(explicitDir?: string): string {
  const configured =
    process.env.NUXT_UPLOADS_DIR?.trim() ||
    process.env.UPLOADS_DIR?.trim() ||
    explicitDir?.trim()

  if (configured) {
    return resolve(configured)
  }
  return resolve(process.cwd(), 'storage', 'uploads')
}

export function resolveLegacyPublicUploadsDir(): string {
  return resolve(process.cwd(), 'public', 'uploads')
}

export function getSafeUploadMime(filename: string): string | null {
  if (!filename || filename.includes('/') || filename.includes('\\') || filename.startsWith('.')) {
    return null
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return null
  }
  const ext = extname(filename).toLowerCase()
  return UPLOAD_EXT_TO_MIME[ext] || null
}
