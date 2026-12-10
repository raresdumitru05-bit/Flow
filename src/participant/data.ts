import { useState } from 'react'
import { MAP, ZONE_BY_ID } from '../../shared/fixture'
import { snap, walk, type Pt } from '../../shared/paths'
import type { PublicState, RouteView, Vibe, ZoneId } from '../../shared/types'
import { call, participantId } from '../api'
import { useFlowState } from '../useFlowState'

const pid = participantId()

/** Singurul loc din aplicația participantului care vorbește cu serverul. Ecranele primesc starea publică și acțiunile;
 *  dacă datele vin mâine din altă parte (Supabase, timp real), se schimbă doar aici. */
export function useParticipant() {
  const { state, error, refresh } = useFlowState<PublicState>(`/api/state?pid=${encodeURIComponent(pid)}`)
  const [notice, setNotice] = useState<string | null>(null)
  const act = async (path: string, body: object) => {
    try {
      await call(path, { body: { pid, ...body } })
      setNotice(null)
    } catch (e) {
      setNotice((e as Error).message)
    }
    await refresh()
  }
  return {
    state,
    error,
    notice,
    setVibe: (vibe: Vibe) => act('/api/vibe', { vibe }),
    claim: () => act('/api/claim', {}),
    arrived: (target: 'rec' | 'deal') => act('/api/arrived', { target }),
    /** „Urgență”: cerere de ajutor către operator. Merge oricând, fără aprobare. */
    help: (on: boolean) => act('/api/help', { on }),
  }
}
export type Participant = ReturnType<typeof useParticipant>

// Drumurile pornesc de pe aleea din zona ta și merg pe rețeaua de alei, ~75 m pe minut.
export const anchor = (id: ZoneId): Pt => snap([ZONE_BY_ID[id].x, ZONE_BY_ID[id].y]).at
export const minutes = (len: number) => Math.max(1, Math.ceil((len * MAP.metersPerUnit) / 75))
export function pathTo(zone: ZoneId, to: Pt): RouteView {
  const r = walk(anchor(zone), to)
  const last = r.points[r.points.length - 1]
  return { from: zone, to: zone, points: [...r.points, to], walkMin: minutes(r.length + Math.hypot(to[0] - last[0], to[1] - last[1])) }
}
