// src/lib/media.js
// Uploads to the public Supabase Storage bucket "media" (admins only).
// Photos are resized in the browser first so pages stay fast and storage stays small.

import { supabase } from './supabase'

const BUCKET = 'media'
const MAX_SIDE = 1800 // px, longest edge

function randomId() {
  return (crypto?.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36))
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image.')) }
    img.src = url
  })
}

async function resizeImage(file) {
  // GIFs keep their animation; small files are left alone
  if (file.type === 'image/gif' || file.size < 300 * 1024) return { blob: file, ext: file.name.split('.').pop().toLowerCase() || 'jpg', type: file.type }
  const img = await loadImage(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.82))
  return { blob, ext: 'jpg', type: 'image/jpeg' }
}

async function put(folder, blob, ext, type) {
  const now = new Date()
  const path = `${folder}/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${randomId()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000', upsert: false })
  if (error) throw new Error(error.message.includes('row-level security') ? 'Only admins can upload files.' : error.message)
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

export async function uploadImage(file, folder = 'images') {
  if (!file?.type?.startsWith('image/')) throw new Error('Please choose a photo (JPG, PNG, WebP or GIF).')
  if (file.size > 25 * 1024 * 1024) throw new Error('That photo is over 25 MB.')
  const { blob, ext, type } = await resizeImage(file)
  if (blob.size > 10 * 1024 * 1024) throw new Error('That photo is still over 10 MB after resizing.')
  return put(folder, blob, ext, type)
}

export async function uploadPdf(file, folder = 'files') {
  if (file?.type !== 'application/pdf') throw new Error('Please choose a PDF.')
  if (file.size > 10 * 1024 * 1024) throw new Error('PDFs must be under 10 MB.')
  return put(folder, file, 'pdf', 'application/pdf')
}

// Turn a YouTube or Vimeo link into an embeddable player URL (or null)
export function videoEmbedUrl(url) {
  try {
    const u = new URL(url.trim())
    const host = u.hostname.replace(/^www\.|^m\./, '')
    let id = null
    if (host === 'youtu.be') id = u.pathname.slice(1)
    else if (host === 'youtube.com' || host === 'music.youtube.com') {
      if (u.pathname === '/watch') id = u.searchParams.get('v')
      else if (/^\/(shorts|embed|live)\//.test(u.pathname)) id = u.pathname.split('/')[2]
    }
    if (id && /^[\w-]{6,20}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const vid = u.pathname.split('/').filter(Boolean).find(p => /^\d+$/.test(p))
      if (vid) return `https://player.vimeo.com/video/${vid}`
    }
  } catch { /* not a URL */ }
  return null
}
