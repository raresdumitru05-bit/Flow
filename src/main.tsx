import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Hud } from './Hud'
import { OpsDashboard } from './ops/OpsDashboard'
import { ParticipantApp } from './participant/ParticipantApp'
import './styles/tokens.css'
import './styles/app.css'

// Serverul hotărăște ce pagină ajunge pe ce adresă (server/index.ts):
// /p = aplicația participantului și /live = operatorul demo-ului live, pe adresa demo-ului; orice altceva = HUD-ul cu simularea.
const page = location.pathname === '/p' ? <ParticipantApp /> : location.pathname === '/live' ? <OpsDashboard /> : <Hud />
document.body.classList.add(location.pathname === '/p' ? 'participant' : 'ops')

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
