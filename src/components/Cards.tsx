import { QRCodeSVG } from 'qrcode.react'
import { HOTSPOT, ZONE_BY_ID } from '../../shared/fixture'
import { THRESHOLDS } from '../../shared/rules'
import type { Results } from '../../shared/types'
import { SimBadge } from './Status'

export function QrCard({ value, caption, size = 168 }: { value: string; caption: string; size?: number }) {
  return (
    <div className="qr">
      <div className="qr-box">
        <QRCodeSVG value={value} size={size} marginSize={2} />
      </div>
      <p className="qr-caption">{caption}</p>
    </div>
  )
}

function Bar({ label, value }: { label: string; value: number }) {
  const over = value >= THRESHOLDS.foarte
  return (
    <div className="bar-row">
      <div className="bar-label">
        <span>{label}</span>
        <strong>{value}%</strong>
      </div>
      <div className="bar-track">
        <div className={`bar-fill ${over ? 'bar-over' : ''}`} style={{ width: `${value}%` }} />
        <div className="bar-threshold" style={{ left: `${THRESHOLDS.foarte}%` }} />
      </div>
    </div>
  )
}

export function ResultsCard({ r }: { r: Results }) {
  const zone = ZONE_BY_ID[HOTSPOT].name
  return (
    <section className="card results">
      <header className="card-head">
        <h2>Rezultatele scenariului</h2>
        <SimBadge />
      </header>
      {r.decision === 'approved' ? (
        <>
          <Bar label={`Vârf la ${zone}, cu intervenție`} value={r.peakWith} />
          <Bar label="Același scenariu, fără intervenție" value={r.peakWithout} />
        </>
      ) : (
        <Bar label={`Vârf la ${zone}, fără intervenție`} value={r.peakWith} />
      )}
      <p className="muted small">Linia marchează pragul demo „Foarte aglomerat” ({THRESHOLDS.foarte}%).</p>
      <dl className="stats">
        <div>
          <dt>Au urmat recomandarea</dt>
          <dd>{r.followed}</dd>
        </div>
        <div>
          <dt>Coduri revendicate</dt>
          <dd>{r.claimed}</dd>
        </div>
        <div>
          <dt>Coduri scanate</dt>
          <dd>{r.scanned}</dd>
        </div>
      </dl>
    </section>
  )
}
