import { expect, test } from 'vitest'
import { isParticipantPath, portRule } from './routes'

const HUD = false
const LIVE = true

test('fiecare adresă își servește doar paginile și datele ei', () => {
  // adresa HUD-ului: simularea pe zile da, demo-ul live nu
  expect(portRule('/', HUD)).toBe('next')
  expect(portRule('/ops', HUD)).toBe('next')
  expect(portRule('/api/sim/run', HUD)).toBe('next')
  expect(portRule('/api/ops/sim/run', HUD)).toBe('next')
  expect(portRule('/api/state', HUD)).toBe('refuse')
  expect(portRule('/api/ops/approve', HUD)).toBe('refuse')
  expect(portRule('/p', HUD)).toBe('to-live-port')
  expect(portRule('/live', HUD)).toBe('to-live-port')
  // adresa demo-ului live (și linkul public): invers
  expect(portRule('/p', LIVE)).toBe('next')
  expect(portRule('/live', LIVE)).toBe('next')
  expect(portRule('/api/state', LIVE)).toBe('next')
  expect(portRule('/api/sim', LIVE)).toBe('refuse')
  expect(portRule('/api/sim/run', LIVE)).toBe('refuse')
  expect(portRule('/api/ops/sim/run', LIVE)).toBe('refuse')
  for (const p of ['/', '/ops', '/user']) expect(portRule(p, LIVE)).toBe('to-live-root')
})

test('paginile participantului de sub /p merg tot pe adresa demo-ului live', () => {
  for (const p of ['/p/harta', '/p/oferte', '/p/info', '/p/poveste']) {
    expect(isParticipantPath(p)).toBe(true)
    expect(portRule(p, HUD)).toBe('to-live-port')
    expect(portRule(p, LIVE)).toBe('next')
  }
  // doar /p și ce e sub el: nu orice adresă care începe cu „p”
  for (const p of ['/poveste', '/pp', '/live', '/']) expect(isParticipantPath(p)).toBe(false)
})
