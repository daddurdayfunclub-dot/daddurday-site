// Event photos: shrink in the browser before upload. Re-drawing on a canvas
// also strips EXIF data, so a phone photo's GPS location never leaves the phone.
import { supabase } from './supabase'

export const BUCKET = 'event-photos'

async function decode(file) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch { /* fall back below */ }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

function draw(src, max, quality) {
  const w0 = src.width, h0 = src.height
  const scale = Math.min(1, max / Math.max(w0, h0))
  const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, w, h)
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve({ blob: b, width: w, height: h }) : reject(new Error('encode'))), 'image/jpeg', quality))
}

export async function preparePhoto(file) {
  let src
  try { src = await decode(file) } catch { throw new Error(`Couldn't open ${file.name}. Try a JPG or PNG.`) }
  const full = await draw(src, 1800, 0.82)
  const thumb = await draw(src, 520, 0.78)
  if (src.close) src.close()
  return { full, thumb }
}

const uuid = () => (window.crypto?.randomUUID ? window.crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16) }))

export async function uploadPhoto(eventId, userId, file) {
  const { full, thumb } = await preparePhoto(file)
  const id = uuid()
  const path = `${eventId}/${userId}/${id}.jpg`
  const thumbPath = `${eventId}/${userId}/${id}_t.jpg`
  const store = supabase.storage.from(BUCKET)
  const opts = { contentType: 'image/jpeg', upsert: false, cacheControl: '86400' }
  const a = await store.upload(path, full.blob, opts)
  if (a.error) throw new Error(a.error.message)
  const b = await store.upload(thumbPath, thumb.blob, opts)
  if (b.error) { await store.remove([path]); throw new Error(b.error.message) }
  const { error } = await supabase.from('event_photos').insert({ event_id: eventId, uploader_id: userId, path, thumb_path: thumbPath, width: full.width, height: full.height })
  if (error) { await store.remove([path, thumbPath]); throw new Error(error.message) }
}

export async function signedUrls(paths) {
  if (!paths.length) return {}
  const { data } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600)
  return Object.fromEntries((data || []).filter(x => x.signedUrl).map(x => [x.path, x.signedUrl]))
}
