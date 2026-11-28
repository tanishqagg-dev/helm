// "Your photo" as the new tab background. The photo never leaves this
// profile: the full image lives in this page's IndexedDB, and a 32 px preview
// in localStorage lets boot.js paint something right on the first frame.
const DB = 'helm-ntp'
const STORE = 'files'
const KEY = 'photo'
export const PREVIEW_KEY = 'helm-ntp:photo-preview'

function open() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function tx(mode, run) {
  const db = await open()
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const request = run(t.objectStore(STORE))
    t.oncomplete = () => { db.close(); resolve(request?.result) }
    t.onerror = () => { db.close(); reject(t.error) }
  })
}

export const getPhoto = () => tx('readonly', store => store.get(KEY)).catch(() => null)

export async function deletePhoto() {
  await tx('readwrite', store => store.delete(KEY)).catch(() => {})
  try { localStorage.removeItem(PREVIEW_KEY) } catch {}
}

// Scales to the screen (at most 3200 px on the long side) as JPEG, stores it,
// and returns { blob, preview }.
export async function savePhoto(file) {
  const bitmap = await createImageBitmap(file)
  const longest = Math.min(3200, Math.round(Math.max(screen.width, screen.height) * Math.min(devicePixelRatio || 1, 2)))
  const k = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * k))
  const h = Math.max(1, Math.round(bitmap.height * k))
  const canvas = new OffscreenCanvas(w, h)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  const blob = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.86 })

  const small = new OffscreenCanvas(32, Math.max(1, Math.round(32 * h / w)))
  small.getContext('2d').drawImage(bitmap, 0, 0, small.width, small.height)
  const tiny = await small.convertToBlob({ type: 'image/jpeg', quality: 0.6 })
  const preview = await new Promise(resolve => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(tiny)
  })

  await tx('readwrite', store => store.put({ blob, preview }, KEY))
  try { localStorage.setItem(PREVIEW_KEY, preview) } catch {}
  return { blob, preview }
}
