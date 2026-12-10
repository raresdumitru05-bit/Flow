import { ZONE_BY_ID } from '../../shared/fixture'
import type { PublicState } from '../../shared/types'
import { QrCard } from '../components/Cards'
import { StatusChip } from '../components/Status'
import type { Participant } from './data'

/** Oferta sponsorului: aceeași fișă în tabul Oferte și pe hartă. `onRoute` = „Vezi traseul” (în Oferte duce la hartă);
 *  pe hartă lipsește, pentru că traseul e deja desenat. */
export function DealCard(props: { state: PublicState; p: Participant; onRoute?: () => void }) {
  const { deal, me } = props.state
  if (!deal)
    return (
      <section className="deal">
        <span className="eyebrow">FLOW Deals</span>
        <p className="muted">Ofertele sunt suspendate. Urmează mesajul organizatorului.</p>
      </section>
    )
  // Fără ofertă activă nu arătăm reducerea: un „-20%” mare lângă „nicio ofertă” se contrazice.
  if (!deal.claim && !deal.canClaim)
    return (
      <section className="deal">
        <span className="eyebrow eyebrow-offer">FLOW Deals</span>
        <h2>Nicio ofertă activă acum</h2>
        {deal.reason !== 'Nicio ofertă activă acum.' && <p>{deal.reason}</p>}
        <p className="muted">Când apare una, o vezi aici și pe hartă, iar tabul Oferte primește un punct.</p>
      </section>
    )
  const stand = props.state.zones.find((z) => z.id === deal.zoneId)!
  const atStand = me.zoneId === deal.zoneId
  return (
    <section className="deal" aria-live="polite">
      <span className="eyebrow eyebrow-offer">Ofertă · sponsor demo</span>
      <h2>{deal.sponsor}</h2>
      <p className="rec-meta">
        {ZONE_BY_ID[deal.zoneId].name} <StatusChip status={stand.status} />
        {deal.route && <strong className="walk">{deal.route.walkMin} min pe alei</strong>}
      </p>
      <p className="deal-title">{deal.title}</p>

      {deal.claim ? (
        <>
          <QrCard value={`FLOW-DEMO:${deal.claim.code}`} caption={deal.claim.code} size={132} />
          <p className="muted small center">Cod demonstrativ. Arată-l la stand.</p>
          {deal.claim.scannedAt ? (
            <p className="banner banner-ok">Cod scanat la {deal.claim.scannedAt}. Poftă bună!</p>
          ) : (
            <div className="actions">
              {!atStand && props.onRoute && (
                <button className="btn btn-primary" onClick={props.onRoute}>
                  Vezi traseul
                </button>
              )}
              <button className={`btn ${!atStand && props.onRoute ? 'btn-secondary' : 'btn-primary'}`} onClick={() => props.p.arrived('deal')}>
                Am ajuns
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="muted small">Oferta este activă cât timp zona standului rămâne liberă.</p>
          <div className="actions">
            <button className="btn btn-primary" onClick={props.p.claim}>
              Revendică oferta
            </button>
            {props.onRoute && (
              <button className="btn btn-secondary" onClick={props.onRoute}>
                Vezi pe hartă
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}

/** Tabul Oferte. */
export function Deals(props: { state: PublicState; p: Participant; onRoute: () => void }) {
  return (
    <div className="p-page p-narrow">
      <h1 className="display h-page">Oferte</h1>
      <p className="muted">Doar la standuri din zone „Liber”, ca să te tragă spre locurile cu loc. Niciuna cât ești într-o zonă foarte aglomerată.</p>
      <div className="card">
        <DealCard state={props.state} p={props.p} onRoute={props.onRoute} />
      </div>
    </div>
  )
}
