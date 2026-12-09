/** Număr pseudo-aleator în [0, 1) care depinde doar de (seed, agent, k): fiecare om are propriul șir de zaruri,
 *  așa că ziua „cu FLOW” și perechea ei „fără” diferă doar acolo unde FLOW schimbă o decizie. */
export function rnd(seed: number, agent: number, k: number): number {
  let h = (seed ^ Math.imul(agent + 1, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b)) >>> 0
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad)
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
