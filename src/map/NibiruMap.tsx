// Culorile hărții și câteva desene păstrate din prima variantă (redesenată după „Harta oficială 2026”).
// Desenul de acum, pe date reale, e în NibiruMapDetailed.tsx.
import type { Cat } from '../../shared/world'

export const C = {
  outside: '#0c0c11',
  ground: '#1c1b22',
  groundEdge: '#2b2933',
  lawn: '#152a1e',
  alley: '#35323f',
  alleyEdge: '#121116',
  plaza: '#3d3947',
  sea: '#0b2233',
  seaLine: '#1a4560',
  beach: '#2b2823',
  top: '#4b4658',
  side: '#2a2732',
  pink: '#ffa0d1',
  blue: '#bce7ff',
  purple: '#c1a5fc',
}

/** Culoarea copertinei unui stand, pe categorie. Fără galben și fără verde: acelea înseamnă stare. */
export const CAT_COLOR: Record<Cat, string> = {
  scena: C.pink,
  experienta: '#e9e6f2',
  sport: '#e9e6f2',
  music: C.purple,
  food: C.pink,
  cafe: C.purple,
  fashion: C.blue,
  partener: '#7fd6c8',
}

/** Locurile care au deja o clădire sau un desen propriu: nu primesc și un stand mic. */
export const LANDMARK = new Set([
  'NIBIRU Arena', 'NIBIRU Central Stage', 'Berăria NIBIRU by Ursus', 'Hype Play', 'Parc de distracții', 'Muzeul Planetelor',
  'Roata Panoramică', 'NIBIRU Space Theatre', 'Magazin Lidl', 'Teren de basket by BT', 'Terenuri de padel by Lidl',
  'Roller Rink by Energy Games', 'Piațeta NIBIRU', 'Tiroliana Lidl',
])

// Sfere: planetele din Muzeul Planetelor și domurile. [x, y, rază, culoare deschisă, culoare închisă]
export const SPHERES: [number, number, number, string, string][] = [
  [941, 648, 32, '#f0a35a', '#8a4318'],
  [1052, 600, 15, '#cfe3ea', '#4f7482'],
  [1097, 556, 19, '#b9846a', '#4f2f22'],
  [1153, 548, 12, '#e6dca8', '#857a45'],
  [1132, 636, 23, '#ff8fc4', '#8c2f63'],
  [1186, 640, 21, '#d2a56d', '#6b4a22'],
  [1120, 676, 16, '#a9b6f0', '#414a8a'],
  [912, 748, 19, '#d9cfc0', '#6f6657'],
  [1029, 770, 25, '#a8544a', '#4a1d18'],
  [1182, 716, 13, '#6f8df0', '#27357a'],
  [1040, 548, 10, '#f3b59b', '#8d4f3a'],
  // domuri
  [1334, 584, 15, '#d9d6e6', '#5a566c'],
  [1414, 584, 13, '#d9d6e6', '#5a566c'],
  [1495, 566, 16, '#d9d6e6', '#5a566c'],
  [1650, 900, 19, '#ff9fd0', '#7a2c5a'],
]
