import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { isParticipantPath } from '../shared/routes'
import { Hud } from './Hud'
import { OpsDashboard } from './ops/OpsDashboard'
import { ParticipantApp } from './participant/ParticipantApp'
import '@fontsource-variable/geist' // fontul textului (OFL), o singură filă cu toate greutățile
import '@fontsource/barlow-condensed/700.css' // fontul titlurilor (OFL); se încarcă doar unde e folosit --display
import '@fontsource/permanent-marker/latin-400.css' // markerul pentru „simulat” de sub siglă (Apache-2.0); se încarcă doar pe /p
import './styles/tokens.css'
import './styles/app.css'
import './styles/participant.css'

// Serverul hotărăște ce pagină ajunge pe ce adresă (server/index.ts, regula din shared/routes.ts):
// /p și paginile de sub el = aplicația participantului, /live = operatorul demo-ului live, pe adresa demo-ului; orice altceva = HUD-ul cu simularea.
const participant = isParticipantPath(location.pathname)
const page = participant ? <ParticipantApp /> : location.pathname === '/live' ? <OpsDashboard /> : <Hud />
document.body.classList.add(participant ? 'participant' : 'ops')

// Inelul de focus apare doar cât se navighează din tastatură; o apăsare cu degetul sau cu mouse-ul îl stinge (app.css).
addEventListener('keydown', (e) => ['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && (document.documentElement.dataset.kbd = ''))
addEventListener('pointerdown', () => delete document.documentElement.dataset.kbd, true)

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
