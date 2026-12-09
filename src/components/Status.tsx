import { STATUS_LABEL } from '../../shared/rules'
import type { Status } from '../../shared/types'

/** Forma spune starea și fără culoare: cerc = liber, triunghi = aglomerat, pătrat cu „!” = foarte aglomerat. */
export function StatusShape({ status, x = 0, y = 0, size = 4 }: { status: Status; x?: number; y?: number; size?: number }) {
  const h = size / 2
  const cls = `shape shape-${status}`
  if (status === 'liber') return <circle className={cls} cx={x} cy={y} r={h} />
  if (status === 'aglomerat')
    return <polygon className={cls} points={`${x},${y - h} ${x + h},${y + h} ${x - h},${y + h}`} />
  return (
    <g className={cls}>
      <rect x={x - h} y={y - h} width={size} height={size} rx={size * 0.15} />
      <rect className="shape-mark" x={x - size * 0.07} y={y - h * 0.62} width={size * 0.14} height={size * 0.42} />
      <rect className="shape-mark" x={x - size * 0.07} y={y + h * 0.36} width={size * 0.14} height={size * 0.14} />
    </g>
  )
}

export function StatusChip({ status }: { status: Status }) {
  return (
    <span className={`chip chip-${status}`}>
      <svg viewBox="-3 -3 6 6" width="14" height="14" aria-hidden="true">
        <StatusShape status={status} size={5} />
      </svg>
      {STATUS_LABEL[status]}
    </span>
  )
}

export const SimBadge = ({ text = 'SIMULAT' }: { text?: string }) => (
  <span className="sim-badge" title="Toate valorile sunt simulate pentru demo">
    {text}
  </span>
)
