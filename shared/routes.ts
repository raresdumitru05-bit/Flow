// Ce adresă servește ce pagină. Aceeași regulă pe server (după portul pe care sosește cererea) și în browser.

/** Aplicația participantului: /p și paginile ei (/p/harta, /p/oferte, /p/info, /p/poveste). */
export const isParticipantPath = (p: string) => p === '/p' || p.startsWith('/p/')

export const isSimApi = (p: string) => p.startsWith('/api/sim') || p === '/api/ops/sim/run'

/** Ce se întâmplă cu o cerere sosită pe adresa demo-ului live (`live`) sau pe adresa HUD-ului:
 *  merge mai departe, e refuzată (datele celeilalte adrese) sau e trimisă la adresa ei. */
export function portRule(path: string, live: boolean): 'next' | 'refuse' | 'to-live-root' | 'to-live-port' {
  if (path.startsWith('/api/')) return isSimApi(path) === live ? 'refuse' : 'next'
  if (live && ['/', '/ops', '/user'].includes(path)) return 'to-live-root'
  if (!live && (isParticipantPath(path) || path === '/live')) return 'to-live-port'
  return 'next'
}
