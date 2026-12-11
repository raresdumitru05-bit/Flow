# FLOW

Prototip de hackathon (HACKSTAGE): strat de crowd management pentru stațiunea NIBIRU. Două adrese, servite de același program:

**HUD-ul cu simularea**, pe http://localhost:3000, cu trei secțiuni:

- **Simulare** (`/`): 8 zile simulate pe agenți, 100.000 de oameni pe zi. 4 scenarii rulate de două ori pe același public: zilele 1–3 fără FLOW, zilele 4–6 cu FLOW, iar seara cu headliner (P1-1) în zilele 7 (fără FLOW) și 8 (cu FLOW). Ordinea e `DAYS` din `shared/world.ts`. Fiecare zi are redare pe hartă și raport; zilele cu FLOW au plusuri, minusuri și efectul măsurat al ofertelor.
- **Operator** (`/ops`) și **Utilizator** (`/user`): ce ar vedea operatorul, respectiv un utilizator cu o anumită personalitate, în ziua și la ora din ceasul comun al HUD-ului. Alertele sunt aprobate automat de model. Cod: `src/sim/DayViews.tsx`.
- Ziua și ora se aleg o singură dată, în HUD (`src/Hud.tsx`), și sunt aceleași în toate cele trei secțiuni.

**Demo-ul live**, pe http://localhost:4000: scenariul scurt din 15 iulie, cu aprobare manuală, QR pentru juriu și aplicația de telefon.

- Operatorul: `/` (ajunge la `/live`). Cod: `src/ops/OpsDashboard.tsx`.
- Aplicația participantului, pentru telefon și QR: `/p`, cu paginile ei Acasă (`/p`), Hartă (`/p/harta`), Oferte (`/p/oferte`), Info (`/p/info`) și Povestea (`/p/poveste`). Cod: `src/participant/` (rama e `ParticipantApp.tsx`).

Fiecare adresă își servește doar paginile și datele ei; paginile celeilalte sunt trimise acolo. Regula e pe server, după portul pe care sosește cererea (`server/index.ts`), nu în browser; decizia e funcția `portRule` din `shared/routes.ts`, care are test. Simularea pe zile rulează pe un fir separat (`server/simWorker.ts`), ca să nu țină pe loc demo-ul live.

## Comenzi

- `npm run dev` — server Express + Vite: HUD-ul pe http://localhost:3000 și demo-ul live pe http://localhost:4000 (`PORT` și `LIVE_PORT` din `.env`). Modificările din `server/` și `shared/` cer repornire.
- `npm test` — regulile și simulatorul (vitest).
- `npm run typecheck`
- `npm run harta` — Remotion Studio pe http://localhost:3001: harta pe date reale în mișcare: „HartaDetaliata” cu cameră, „Harta” încadrată ca în aplicație și „Aliniere” peste poza hărții oficiale.
- `node scripts/harta-osm.mjs` — regenerează `shared/mapReal.ts` din `scripts/data/` (extrasul OpenStreetMap, facilitățile măsurate, alinierea).
- `npm run build && npm start` — varianta pentru demo (fișiere statice, merge și printr-un tunel).
- `npm run tunel` — build, tunel public Cloudflare spre adresa demo-ului live și serverul cu linkul public pus în codul QR (`scripts/tunel.mjs`). Prin link se văd doar operatorul demo-ului live și aplicația de telefon; HUD-ul rămâne doar pe laptop. Are nevoie de `tools/cloudflared/cloudflared.exe` (descărcat pe 8.12 din release-urile oficiale Cloudflare, 55 MB, semnătură validă; nu e în git). Linkul se schimbă la fiecare pornire. Rulează varianta de demo, deci modificările de cod cer repornire.

Fără `OPS_KEY` în `.env`, operatorul demo-ului live și pornirea unei simulări sunt deschise oricui ajunge la pagină; cu `OPS_KEY` setat, se intră cu `?key=...`. Vezi `.env.example`.

## Reguli care nu se negociază

- Notițele echipei (`Desktop/Hackstage_AI/00_regulament`) spun că Art. 9.1 interzice numele, mărcile și harta NIBIRU în aplicația de concurs fără permisiune scrisă. Echipa a decis să folosească aici nume reale peste tot; decizia este a lor și trebuie reconfirmată înainte de concurs.
- Simularea pe zile este un model. Capacitățile zonelor au fost potrivite pe cererea din model, deci ce zone ies aglomerate fără FLOW este o alegere. Mecanismul FLOW a fost corectat de trei ori după rezultate (dozare pe zonă, coduri limitate pe stand, fără standuri pline). Baza (ziua fără FLOW) este calibrată și înghețată; nu se ajustează ca să iasă FLOW mai bine. Pe 10.12 baza s-a schimbat o singură dată, la cererea echipei, cu realismul din planurile festivalurilor reale (comutatorul `REALISM` din `shared/world.ts`: capacități din m², coadă la intrare, mers după densitate pe aleile reale, cozi care rămân la standuri, toalete; detalii și rezultate în `design/realism-festivaluri.md`), apoi a fost re-înghețată. Cu `REALISM = false` rezultatele sunt exact cele de dinainte. Tot pe 10.12, al doilea comutator, `STYLES`: cele 10 stiluri de decizie din campus-sim, peste cele 6 personalități (baza re-înghețată din nou; cu `STYLES = false` rămâne cea doar cu `REALISM`). La fel ziua 7 (seara cu headliner, din 8.12). Cu adopție 0, ziua „cu FLOW” trebuie să fie identică cu perechea ei (există test).
- Rezultatul modelului se raportează așa cum iese, inclusiv când vânzările scad.
- Starea publicată de FLOW poate avea histerezis (`nextStatus` din `shared/rules.ts`, setarea `hysteresis`, implicit 0 = oprit). Măsurat pe 7.12 cu marja 10: schimbările de stare scad cu 24–49%, vânzările scad cu încă ~0,5 puncte, vânzările pierdute cresc. Se aplică doar deciziilor FLOW și afișării; ziua de bază nu se schimbă.
- O rulare completă repetă cele 4 scenarii de `runs` ori (implicit 5) cu alt hazard; fiecare scenariu are 4 variante (fără FLOW, cu FLOW și reduceri, cu FLOW și Jackpot, cu FLOW fără oferte). Pe 8.12 seara a durat ~50 s, măsurat separat; pe server, la pornire, poate dura mai mult (până la ~2 min când laptopul e ocupat). Primele zile apar după prima rulare. Pornește singură la fiecare pornire a serverului. (Istoric: ~25–27 s cu 3 scenarii și 3 variante; o dată, după P0-1, 81 s, cu cauză necunoscută.)
- În zilele cu FLOW, FLOW decide pe estimarea din senzori simulați (`SimConfig.estimator`, implicit `'senzori'`), nu pe adevărul modelului: starea publicată, alertele și dozarea (`areaSlots`). Rămân pe adevăr tranzacțiile fiecărui stand (casa își știe vânzările), drumul degeaba la zonă plină și toți indicatorii din raport. Parametrii senzorilor sunt ipoteze, în `SENSORS` din `shared/sensors.ts`. Cu zgomot 0, ziua pe senzori e identică cu ziua pe adevăr (există test).
- Alertele anunță doar câți trebuie (O4, `planRedirect` din `shared/rules.ts`, aceeași regulă în ambele simulări). Câți trebuie să plece: vârful dintre „acum” și prognoza liniară la 15 minute (în demo-ul live, la 10 minute), minus ținta. Ținta e sub 85%, aleasă de echipă pe 8.12 (setarea `redirectTarget`; 60% ar însemna să anunți aproape pe toți). Câți anunțăm: aceia împărțiți la rata de urmare (`followRate`, implicit 25%, ipoteză din S1/S2), cu plafon la cei cu aplicația din zonă și la locul liber din cel mult 3 zone libere apropiate, împărțiți după locul liber. În simularea pe zile, din 8.12 seara, cei care urmează sugestia aleg doar standuri care nu sunt pline (R5 din `design/p0-3-reparatii.md`). Starea zonelor o văd toți cei cu FLOW; alerta nu mai penalizează zona pentru toți (schimbare decisă înainte de măsurare). În simularea pe zile, cine urmează sugestia pleacă imediat și o urmează tot cu `followRate`, deci „ținta atinsă” măsoară doar plafonul, oamenii care continuă să vină și erorile estimării. Planul ajunge doar la operator, nu și la participanți sau la AI (există test).

- Tot ce ține de aglomerație este simulat și marcat vizibil „SIMULAT”. Pragurile sunt demo, nu capacități reale.
- Programul este cel publicat pe nibiru.net pentru joi, 15 iulie 2027. Sponsorul („ZEST Bar”) și orele activităților sunt demo.
- Harta din aplicație e pe date reale (de pe 8.12):
  - **Din OpenStreetMap** (licență ODbL; mențiunea sursei e pe hartă și trebuie să rămână): conturul incintei (20,5 ha), aleile, peluzele, gardul, străzile, casele, parcările, campingul, calea ferată, marea, plaja, digul, Epava Evangelia, cazemata.
  - **Luate de pe harta digitală oficială NIBIRU: 41 de construcții**, desenate ca dreptunghiuri rotite din poziția, mărimea și unghiul lor (Arena, scenele, Beer Garden, Hype Play, LIDL, teatrele, roata, porțile, toaletele, punctele medicale, Help Desk, cele 16 puncte de top-up).
    - Toate stau într-un singur fișier, `scripts/data/nibiru-facilitati.json`, care se poate scoate.
    - Contururile exacte, standurile și atracțiile care nu sunt în legenda noastră nu sunt luate.
    - **Cererea de permisiune către organizatori trebuie să acopere și aceste 41 de construcții.**
  - **Standurile și planetele** sunt din harta noastră, desenată după „Harta oficială 2026”, aliniată pe realitate: scara 0,503 m pe unitate, rotația −19,5°, eroarea mediană 6 m (`scripts/data/aliniere.json`). Poza oficială mai e folosită doar în compoziția Remotion „Aliniere”.
  - **Copacii** sunt puși de noi în peluzele reale; **înălțimile** clădirilor sunt estimate.
- Hexagoanele: gri cât timp nu e niciun punct în ele sau lângă ele; altfel iau culoarea stării zonei lor (modelul știe aglomerația doar pe zone: 14 în simularea pe zile, 7 în demo-ul live). Pe alei, între zone, sunt „Liber”. Hexagoanele acoperă conturul real al incintei. Punctele ilustrează densitatea simulată, nu persoane; merg pe aleile reale și peste piațete, dar drumul lor nu vine din model.
- Descrierile și meniurile standurilor (`shared/venueInfo.ts`) sunt inventate pentru prototip și marcate „demonstrative” în aplicație.
- Butonul „Urgență” al participantului este altceva decât „Mod urgență” al operatorului: merge oricând, fără aprobare, trimite operatorului zona simulată (nu poziția reală a telefonului) și arată drumul spre cel mai apropiat punct de ajutor. Cererea ajunge doar la operator, niciodată la alți participanți (există test).
- Nimic nu ajunge la participant înainte ca operatorul să aprobe. Poarta este pe server: `publicView` din `server/sim.ts`.
- AI-ul (un singur apel, `server/ai.ts`) doar formulează rezumatul și alege dintre opțiunile deja eligibile. Stările, pragurile, estimarea și mesajul public vin din `shared/rules.ts` și `shared/fixture.ts`. Orice eșec al AI-ului lasă textul pe reguli.
- Fără oferte când standul nu e într-o zonă „Liber”, când participantul e într-o zonă „Foarte aglomerat” sau în modul urgență (`dealGate`).

## Unde ce se schimbă

- Demo live — zone (poziție și rază pe imagine), program, trasee, texte publice: `shared/fixture.ts`
- Aplicația participantului (`/p`), în `src/participant/`: rama (bara cu „Urgență”, mesajele care nu așteaptă, taburile) e `ParticipantApp.tsx`; paginile sunt `Home.tsx`, `MapPage.tsx`, `Deals.tsx`, `Info.tsx`, `Story.tsx`; adresele și navigarea sunt în `route.tsx`; singurul loc care vorbește cu serverul e `data.ts` (`useParticipant`); textul Poveștii, cu locurile libere pentru echipă și cifrele modelului, e în `storyText.ts`; curentul din primul ecran e `FlowField.tsx`, planetele `Orrery.tsx`. Stilurile: `src/styles/participant.css`.
- Simularea pe zile — cele 146 de locuri din legendă, zonele și capacitățile lor, personalitățile, scenariile, prețurile: `shared/world.ts`. Tot aici: seara cu headliner (`HEADLINER`), ordinea zilelor (`DAYS`, `dayOf`) și ipotezele fixe ale ieșirii (`EXIT`).
- Ieșirea pe porți (P1-1): în `server/daysim.ts` (valul după headliner, coada la porți, `gateOf`, „mai stai” în `staysOn`, `DayResult.exit`, `SimRun.exit`); setările `exitShare`, `exitLaneM`, `stayAccept`.
- Modelul pe agenți și comparația cu/fără FLOW: `server/daysim.ts` (`runDay`, `compareDays`)
- Prognoza (P0-3): `shared/forecast.ts` (liniară, pe program, atracția zonelor după program, `nextHourBand` pentru banda „Următoarea oră”); banda la Operator e `NextHour` din `src/sim/DayViews.tsx`, cardul „Avansul alertelor” e `LeadCard` din `src/sim/SimPage.tsx`; regula de alertă e în `server/daysim.ts` (bucla pasului, `alertMachine`), iar măsurarea avansului și a erorii pe zilele fără FLOW în `scoreForecasts` (`DayResult.forecast`, `SimRun.forecast`). Demo-ul live rămâne pe `forecast10` din `shared/rules.ts`.
- Stratul de date al simulării pe zile: senzorii simulați și parametrii lor în `shared/sensors.ts`, estimatorul (combinare, Kalman, suma la totalul de la porți) în `shared/estimator.ts`. Demo-ul live nu le folosește.
- Ecranul de simulare și rapoartele: `src/sim/`. Ce vede FLOW (estimarea sau, fără ea, adevărul): `seenAt` din `src/sim/DayViews.tsx`, folosit de Operator și Utilizator; harta din Simulare folosește `truthAt`. Panoul „Surse de date” este `SourcesCard` (`DayViews.tsx`), cardul „Precizia estimării” este `PrecisionCard` (`SimPage.tsx`).
- Harta:
  - desenul 2.5D din aplicație e în `src/map/NibiruMapDetailed.tsx` (teren, construcții, etichete; numele facilităților apar doar de aproape);
  - datele reale sunt în `shared/mapReal.ts`, generat; nu se editează de mână;
  - `src/map/NibiruMap.tsx` mai are doar culorile, categoriile și planetele din prima variantă;
  - grila de hexagoane, pe conturul real, e în `src/map/geo.ts`;
  - în `shared/paths.ts`: rețeaua de mers (aleile OSM plus puncte de mers pe pavaj la 20 m, pentru piațetele pe care OSM nu le are), drumul pe alei (`walk`) și punctele de ajutor (cortul medical, punctul medical, Help Desk); straturile Leaflet, hexagoanele și punctele în `src/components/mapBase.ts`; harta demo-ului live în `src/components/FestivalMap.tsx`, a simulării pe zile în `src/sim/SimMap.tsx`. Modelul pe zile le folosește doar cu `REALISM` (`networkDistances`, distanțele dintre standuri și porți pe alei).
- Previzualizarea Remotion a hărții (aglomerație și puncte demonstrative): `remotion/` („HartaDetaliata” e în `remotion/DetailedPreview.tsx`).
- Rama de telefon din HUD și bara de taburi a aplicației: `src/components/Phone.tsx`. Rama și bara de stare apar doar în HUD; aplicația reală de la `/p` nu le desenează. În vederea pe zi, telefonul nu arată aglomerația în zilele fără FLOW; standurile, descrierile, drumul pe alei și butonul de urgență merg în orice zi. Cererea de ajutor din vederea pe zi ține de HUD (`src/Hud.tsx`), ca operatorul să o vadă.
- Praguri și reguli: `shared/rules.ts`. Tot aici, dozarea alertelor: `REDIRECT` (ținta și rata de urmare pentru demo-ul live), `planRedirect` și textul pentru operator (`redirectSummary`). Capacitățile DEMO ale celor 7 zone din demo-ul live și `APP_SHARE` sunt în `shared/fixture.ts`.
- Fazele scenariului și densitățile-țintă: `server/sim.ts` (`targets`)
- Culori, raze, font: `src/styles/tokens.css`. Pe panoul operatorului (`.o-app`) „Liber” este gri, ca să iasă în față doar zonele cu probleme; la utilizator rămâne verde.
- Cercetare și lista de sugestii, cu ce e făcut: `design/cercetare-si-sugestii.md`
- Prezentarea conceptului, pe înțelesul tuturor (PDF, 15 pagini, 8.12): `design/prezentare/FLOW-concept.pdf`. Textul și designul sunt în `design/prezentare/build.py`, care scrie `FLOW-concept.html` (harta vine din `design/schite/harta-detaliata.html`). Refacere: `python design/prezentare/build.py`, apoi Chrome: `chrome --headless=new --no-pdf-header-footer --print-to-pdf=design/prezentare/FLOW-concept.pdf file:///…/design/prezentare/FLOW-concept.html`. Cifrele din PDF sunt cele din `design/rezultate-flow-v2.md`; dacă se schimbă modelul, se schimbă și acolo.
- Design: skill-ul `apple-design`; pentru web se aplică doar fundamentele (accesibilitate, culoare, tipografie, layout, text).

## Schimbat pe 9 decembrie 2026 (aprobat de echipă)

- **A. Fără penalizare la „Aglomerat”:** cei cu FLOW evită doar zonele „Foarte aglomerat” (setarea `penalizeBusy`, implicit `false`; înainte zonele 60–85% primeau și ele penalizarea 0,5).
- **B. Sugestii din aceeași categorie:** alternativele FLOW sunt din aceeași categorie cu prima alegere a omului (mâncare → mâncare), tot din zone libere; dacă nu există, nu se propune nimic (setarea `sameCategory`, implicit `true`; zarurile în intervalul `SAME_K`).
- Amândouă se pot întoarce la comportamentul vechi din Configurare. Baza (zilele fără FLOW) nu se schimbă; testele trec (47).
- **Afișare:** în „Față de aceeași zi fără FLOW” apar vânzările fără reducere, tranzacțiile, timpul în zone foarte aglomerate și „costul siguranței”; în tabelul de rulări, vânzările fără reducere și tranzacțiile.
- Rezultat, media pe 5 rulări, S1 / S2 / S3 / headliner: vânzări **+0,1 / +0,2 / −0,3 / 0,0%** (înainte −1,1 / −1,8 / −1,2 / −1,2%); timp în „Foarte aglomerat” **−44 / −24 / −31 / −44%** (înainte −59 / −42 / −42 / −59%); vânzări pierdute la coadă +12 / +10 / +10 / +12%. Detalii la sfârșitul `design/rezultate-flow-v2.md`. Cifrele de aici sunt de dinainte de realism; cele de acum sunt în `design/rezultate-flow-v2.md` și în „Unde suntem” din `CLAUDE.md`.

## Starea proiectului

Ce merge, ce a rămas deschis și ce nu a fost verificat: `CLAUDE.md`, secțiunea „Unde suntem”. Fișierul acesta e partea fixă din `CLAUDE.md`, copiată pe 11 decembrie 2026; când se schimbă secțiunile de mai sus, se copiază din nou.
