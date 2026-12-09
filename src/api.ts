const OPS_KEY_STORE = 'flow-ops-key'

/** Id-ul participantului: din ?pid= (cadrul de telefon din dashboard) sau unul aleator ținut pe dispozitiv. */
export function participantId(): string {
  const fromUrl = new URLSearchParams(location.search).get('pid')
  if (fromUrl) return fromUrl
  let id = localStorage.getItem('flow-pid')
  if (!id) {
    id = 'p-' + crypto.getRandomValues(new Uint32Array(2)).join('')
    localStorage.setItem('flow-pid', id)
  }
  return id
}

/** Cheia operatorului: citită o dată din ?key=, păstrată în sesiune și ștearsă din bara de adrese. */
export function opsKey(): string | null {
  const url = new URL(location.href)
  const fromUrl = url.searchParams.get('key')
  if (fromUrl) {
    sessionStorage.setItem(OPS_KEY_STORE, fromUrl)
    url.searchParams.delete('key')
    history.replaceState(null, '', url)
  }
  return sessionStorage.getItem(OPS_KEY_STORE)
}
export const setOpsKey = (k: string) => sessionStorage.setItem(OPS_KEY_STORE, k)

export async function call<T = unknown>(path: string, opts: { body?: unknown; key?: string | null } = {}): Promise<T> {
  const res = await fetch(path, {
    method: opts.body === undefined ? 'GET' : 'POST',
    headers: {
      ...(opts.body === undefined ? {} : { 'content-type': 'application/json' }),
      ...(opts.key ? { 'x-ops-key': opts.key } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error ?? `Eroare ${res.status}`), { status: res.status })
  return data as T
}
