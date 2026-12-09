# FLOW

Prototip de hackathon (HACKSTAGE): strat de crowd management pentru stațiunea NIBIRU. Un HUD cu trei secțiuni:

- **Simulare** (`/`): 6 zile simulate pe agenți, 100.000 de oameni pe zi. 3 scenarii rulate de două ori pe același public: zilele 1–3 fără FLOW, zilele 4–6 cu FLOW. Fiecare zi are redare pe hartă și raport; zilele cu FLOW au plusuri, minusuri și efectul măsurat al ofertelor.
- **Operator** (`/ops`) și **Utilizator** (`/user`) au două moduri, alese din HUD:
  - „Ziua aleasă” (implicit): ce ar vedea operatorul, respectiv un utilizator cu o anumită personalitate, în ziua și la ora din ceasul comun al HUD-ului. Alertele sunt aprobate automat de model. Cod: `src/sim/DayViews.tsx`.
  - „Demo live”: scenariul scurt din 15 iulie, cu aprobare manuală, QR pentru juriu și aplicația de telefon.
- Ziua și ora se aleg o singură dată, în HUD (`src/Hud.tsx`), și sunt aceleași în toate cele trei secțiuni.
- Aplicația participantului, fără HUD, pentru telefon și QR: `/p`.

## Comenzi

- `npm run dev` — server Express + Vite pe http://localhost:3000. Modificările din `server/` și `shared/` cer repornire.
- `npm test` — regulile și simulatorul (vitest).
- `npm run typecheck`
- `npm run build && npm start` — varianta pentru demo (fișiere statice, merge și printr-un tunel).

Dashboard-ul este la http://localhost:3000/ops. Fără `OPS_KEY` în `.env` este deschis oricui; cu `OPS_KEY` setat, se intră cu `/ops?key=...`. Vezi `.env.example`.

## Reguli care nu se negociază

- Notițele echipei (`Desktop/Hackstage_AI/00_regulament`) spun că Art. 9.1 interzice numele, mărcile și harta NIBIRU în aplicația de concurs fără permisiune scrisă. Echipa a decis să folosească aici nume reale peste tot; decizia este a lor și trebuie reconfirmată înainte de concurs.
- Simularea pe zile este un model. Capacitățile zonelor au fost potrivite pe cererea din model, deci ce zone ies aglomerate fără FLOW este o alegere. Mecanismul FLOW a fost corectat de trei ori după rezultate (dozare pe zonă, coduri limitate pe stand, fără standuri pline). Baza (ziua fără FLOW) este calibrată și înghețată; nu se ajustează ca să iasă FLOW mai bine. Cu adopție 0, ziua „cu FLOW” trebuie să fie identică cu perechea ei (există test).
- Rezultatul modelului se raportează așa cum iese, inclusiv când vânzările scad.

- Tot ce ține de aglomerație este simulat și marcat vizibil „SIMULAT”. Pragurile sunt demo, nu capacități reale.
- Programul este cel publicat pe nibiru.net pentru joi, 15 iulie 2027. Sponsorul („ZEST Bar”) și orele activităților sunt demo.
- Fundalul hărții este „Harta oficială 2026” NIBIRU (`public/nibiru-harta-2026.webp`), adusă de echipă. Zonele sunt cercuri aproximative puse de mână peste ea, traseele sunt demonstrative, iar punctele care se mișcă ilustrează densitatea simulată, nu persoane.
- Nimic nu ajunge la participant înainte ca operatorul să aprobe. Poarta este pe server: `publicView` din `server/sim.ts`.
- AI-ul (un singur apel, `server/ai.ts`) doar formulează rezumatul și alege dintre opțiunile deja eligibile. Stările, pragurile, estimarea și mesajul public vin din `shared/rules.ts` și `shared/fixture.ts`. Orice eșec al AI-ului lasă textul pe reguli.
- Fără oferte când standul nu e într-o zonă „Liber”, când participantul e într-o zonă „Foarte aglomerat” sau în modul urgență (`dealGate`).

## Unde ce se schimbă

- Demo live — zone (poziție și rază pe imagine), program, trasee, texte publice: `shared/fixture.ts`
- Simularea pe zile — cele 146 de locuri din legendă, zonele și capacitățile lor, personalitățile, scenariile, prețurile: `shared/world.ts`
- Modelul pe agenți și comparația cu/fără FLOW: `server/daysim.ts` (`runDay`, `compareDays`)
- Ecranul de simulare și rapoartele: `src/sim/`
- Harta (Leaflet, zoom, puncte): `src/components/FestivalMap.tsx`
- Praguri și reguli: `shared/rules.ts`
- Fazele scenariului și densitățile-țintă: `server/sim.ts` (`targets`)
- Culori, raze, font: `src/styles/tokens.css`
- Design: skill-ul `apple-design`; pentru web se aplică doar fundamentele (accesibilitate, culoare, tipografie, layout, text).
