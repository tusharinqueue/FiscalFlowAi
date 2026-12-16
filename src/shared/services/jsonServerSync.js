// Shared REST sync helper for json-server (http://localhost:3001) with safe offline fallback
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, '') || 'http://localhost:3001'

// Tracks in-flight POST tempId -> serverId promises so rapid edit/delete calls use the persisted id
const inFlightIds = new Map()
const resolvedIdMap = new Map()

function resolveServerId(resource, id) {
  return resolvedIdMap.get(`${resource}:${String(id)}`) || String(id)
}

async function waitForRealId(resource, id) {
  const key = `${resource}:${String(id)}`
  const pending = inFlightIds.get(key)
  if (pending) {
    try {
      await pending
    } catch {
      // Ignore failed creation; caller falls back to offline state
    }
  }
  return resolveServerId(resource, id)
}

export async function fetchCollection(resource) {
  try {
    const res = await fetch(`${API_BASE_URL}/${resource}`)
    if (!res.ok) return null
    const data = await res.json()
    return Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

export function createCollectionItem(resource, tempId, payload, onIdResolved) {
  const key = `${resource}:${String(tempId)}`
  const { id: _ignored, ...body } = payload || {}

  const promise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/${resource}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) return null
      const created = await res.json()
      if (created?.id != null) {
        resolvedIdMap.set(key, String(created.id))
        onIdResolved?.(tempId, created.id, created)
      }
      return created
    } catch {
      return null
    } finally {
      inFlightIds.delete(key)
    }
  })()

  inFlightIds.set(key, promise)
  return promise
}

export async function updateCollectionItem(resource, id, patch) {
  const serverId = await waitForRealId(resource, id)
  try {
    const res = await fetch(`${API_BASE_URL}/${resource}/${encodeURIComponent(serverId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export async function deleteCollectionItem(resource, id) {
  const serverId = await waitForRealId(resource, id)
  try {
    const res = await fetch(`${API_BASE_URL}/${resource}/${encodeURIComponent(serverId)}`, {
      method: 'DELETE',
    })
    return res.ok
  } catch {
    return false
  }
}

export async function syncCollectionOnMount(resource, localItems, setItems, onMigrated) {
  const serverItems = await fetchCollection(resource)
  if (!serverItems) return

  if (serverItems.length > 0) {
    setItems(serverItems)
    return
  }

  // If db.json collection is empty but localStorage already has offline items, upload them once
  if (Array.isArray(localItems) && localItems.length > 0) {
    const uploaded = []
    for (const item of localItems) {
      const created = await createCollectionItem(resource, item.id, item)
      uploaded.push(created || item)
    }
    setItems(uploaded)
    onMigrated?.(uploaded)
  }
}

export async function fetchSingleton(resource) {
  try {
    const res = await fetch(`${API_BASE_URL}/${resource}`)
    if (!res.ok) return null
    const data = await res.json()
    return data && typeof data === 'object' ? data : null
  } catch {
    return null
  }
}

export async function saveSingleton(resource, data) {
  try {
    const res = await fetch(`${API_BASE_URL}/${resource}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data || {}),
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}
