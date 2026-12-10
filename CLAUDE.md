# FLOW

Prototip de hackathon (HACKSTAGE): strat de crowd management pentru stațiunea NIBIRU. Două adrese, servite de același program:

**HUD-ul cu simularea**, pe http://localhost:3000, cu trei secțiuni:

- **Simulare** (`/`): 8 zile simulate pe agenți, 100.000 de oameni pe zi. 4 scenarii rulate de două ori pe același public: zilele 1–3 fără FLOW, zilele 4–6 cu FLOW, iar seara cu headliner (P1-1) în zilele 7 (fără FLOW) și 8 (cu FLOW). Ordinea e `DAYS` din `shared/world.ts`. Fiecare zi are redare pe hartă și raport; zilele cu FLOW au plusuri, minusuri și efectul măsurat al ofertelor.
- **Operator** (`/ops`) și **Utilizator** (`/user`): ce ar vedea operatorul, respectiv un utilizator cu o anumită personalitate, în ziua și la ora din ceasul comun al HUD-ului. Alertele sunt aprobate automat de model. Cod: `src/sim/DayViews.tsx`.
- Ziua și ora se aleg o singură dată, în HUD (`src/Hud.tsx`), și sunt aceleași în toate cele trei secțiuni.

**Demo-ul live**, pe http://localhost:4000: scenariul scurt din 15 iulie, cu aprobare manuală, QR pentru juriu și aplicația de telefon.

- Operatorul: `/` (ajunge la `/live`). Cod: `src/ops/OpsDashboard.tsx`.
- Aplicația participantului, pentru telefon și QR: `/p`. Cod: `src/participant/ParticipantApp.tsx`.

Fiecare adresă își servește doar paginile și datele ei; paginile celeilalte sunt trimise acolo. Regula e pe server, după portul pe care sosește cererea (`server/index.ts`), nu în browser. Simularea pe zile rulează pe un fir separat (`server/simWorker.ts`), ca să nu țină pe loc demo-ul live.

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
  - în `shared/paths.ts`: rețeaua de mers (aleile OSM plus puncte de mers pe pavaj la 20 m, pentru piațetele pe care OSM nu le are), drumul pe alei (`walk`) și punctele de ajutor (cortul medical, punctul medical, Help Desk); straturile Leaflet, hexagoanele și punctele în `src/components/mapBase.ts`; harta demo-ului live în `src/components/FestivalMap.tsx`, a simulării pe zile în `src/sim/SimMap.tsx`. Modelul pe zile nu folosește aleile.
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
- Rezultat, media pe 5 rulări, S1 / S2 / S3 / headliner: vânzări **+0,1 / +0,2 / −0,3 / 0,0%** (înainte −1,1 / −1,8 / −1,2 / −1,2%); timp în „Foarte aglomerat” **−44 / −24 / −31 / −44%** (înainte −59 / −42 / −42 / −59%); vânzări pierdute la coadă +12 / +10 / +10 / +12%. Detalii la sfârșitul `design/rezultate-flow-v2.md`. Cifrele din PDF-ul de prezentare sunt încă cele vechi.

## Unde suntem (10 decembrie 2026; ultimele schimbări de cod sunt din 8.12 noaptea)

Secțiunea aceasta este pentru o conversație nouă: ce merge, ce a rămas deschis și ce nu a fost verificat. Se rescrie când se schimbă starea.

**Faza curentă din `design/master-prompt-flow-v2.md`:** P0-1 și P0-2 sunt gata pe 8.12. **P0-3 e gata pe 8.12 seara** (schița `design/schite/p0-3-prognoza.html` aprobată și legată). **P1-1 e gata pe 8.12 seara** (schița `design/schite/p1-1-iesirea.html` aprobată și legată). Detalii și rezultate: `design/p1-1-iesirea.md`. **P1-2 (timpi de așteptare) e gata pe 8.12 seara** (schița `design/schite/p1-2-asteptare.html` aprobată și legată). **P1-3 (Jackpot) e gata pe 8.12 seara** (schița `design/schite/p1-3-jackpot.html` aprobată și legată). **P2, ales de echipă pe 8.12 seara: densitatea în oameni/m² și punctul de întâlnire cu prietenii, amândouă gata** (schița `design/schite/p2-intalnire.html` aprobată și legată). Restul P2 (`/p` ca telefonul din HUD, „Ce știm despre tine”, seara Beach, Please! cu 150.000) nu a fost ales.

**Demo-ul live și `/p`, aduse la zi pe 8.12 noaptea** (cerere a echipei: „noutățile sunt doar în HUD, rezolvă”):
- `/p` (`src/participant/ParticipantApp.tsx`): standurile din legendă ca puncte care se pot atinge pe hartă (`onVenue` în `FestivalMap`), lista „Standuri aproape de tine”, fișa standului (descriere, meniu, drum și minute pe alei) și cardul „Ne întâlnim?” pe cele 7 zone ale demo-ului (zone „Liber”, fără poartă; fără prognoză, deci scrie „X% acum”, nu „rămâne liber”). Totul din date statice și din starea publică de acum; `publicView` nu s-a schimbat.
- Operatorul live: coloana „Oameni/m²” cu nivelul Fruin (`m2` pe `ZONES` din `shared/fixture.ts`, aceleași suprafețe ca `AREA_M2`).
- **Nu se pot aduce cinstit în demo-ul live:** timpii de coadă, „Cel mai rapid loc pentru mâncare”, Jackpot, banda „Următoarea oră” și cardul „Ieșirea”. Vin din simularea pe zile, iar demo-ul live are 7 zone cu densități scrise dinainte și, prin decizia echipei, nu primește datele simulării.
- Verificat pe 4000: `/p` cu lista, fișa „NIBIRU Central Stage · 1 min pe alei”, „Ne întâlnim?” → NIBIRU Arena (5 / 1 min) cu drumul pe hartă; operatorul cu „0,8 · D” la Arena. Fără erori noi în consolă.

**Rezumatul final e gata: `design/rezultate-flow-v2.md`** (8.12 seara, dintr-o singură rulare completă cu setările implicite, ~50 s): precizia estimării, avansul alertelor, minute-persoană în „Foarte aglomerat”, coada la ieșire, vânzările în trei variante (fără FLOW, cu reduceri, cu Jackpot), trei fraze pentru „de unde știți unde sunt oamenii?” și ce trebuie cerut organizatorilor. **Cu asta, master promptul `design/master-prompt-flow-v2.md` e parcurs** (P0, P1 și P2 cât a ales echipa). Dacă se schimbă ceva în model, rezumatul trebuie refăcut.

**P2, densitatea în oameni/m², făcută pe 8.12 seara** (doar afișare): coloana „Oameni/m²” în tabelul de zone al Operatorului, cu nivelul Fruin pentru zone de mers (`fruinOf` din `shared/rules.ts`: A sub 0,31 … F de la 2,17). Suprafața e cea reală dată fiecărei zone din OpenStreetMap (`AREA_M2` din `shared/world.ts`, tabelul din `design/harta-reala-nibiru.md`), nu dreptunghiurile din model. Arată că procentul și densitatea reală nu merg mereu împreună: în ziua 4 la 21:30, Promenada est e la 83% dar la 0,5 oameni/m² (nivel C), iar Arena la 81% și 1,2 oameni/m² (E), pentru că capacitățile modelului nu sunt proporționale cu suprafața. 2 teste noi (46 trec).

**P2, punctul de întâlnire, făcut pe 8.12 seara:** cardul „Ne întâlnim?” în tabul Hartă al telefonului din HUD, imediat sub hartă (mutat acolo pe 8.12 noaptea: era al doilea card și echipa nu l-a găsit), în zilele cu FLOW (`DayUser` din `src/sim/DayViews.tsx`). Alegi zona prietenului (demonstrativ: nu vine de pe telefonul lui); FLOW propune o zonă „Liber”, fără porți, care după prognoza pe program nu trece de 60% în următoarele 30 de minute (`nextHourBand` cu `limitPct` 60), cu drumul cel mai scurt pentru cel care are mai mult de mers; „Alt loc” trece la următoarea; harta arată drumul. Dacă zona liberă cea mai apropiată de tine a fost sărită pentru că se aglomerează, spune de ce (de exemplu, concertul care începe). Prietenul ar vedea doar locul și ora; invitația e demonstrativă și dispare după 30 de minute. Verificat în browser: ziua 4, 21:30, Central Stage și Arena → Hype Play (4 / 3 min), „Central Stage e mai aproape de tine (1 min), dar acolo începe Irina Rimes la 22:00”, apoi Magazin Lidl și Muzeul Planetelor, cu drumul pe hartă.

**P1-3, făcut pe 8.12 seara** (plan aprobat; ipoteze aprobate: Jackpot crește șansa de cumpărare cu 15%, un premiu costă în medie 5 lei și îl plătește sponsorul, 2.000 de premii pe zi):
- `runDay` cu `{ flow, deals, jackpot: true }`: aceleași reguli ca reducerile (`dealOn`, coduri limitate pe stand, doar zone libere), dar la preț întreg, cu `jackpotUplift` și cu premii numărate până la `prizesPerDay`. Setările noi: `offers` ('reducere' implicit, deci zilele 4–6 și 8 nu se schimbă), `jackpotUplift`, `prizeCost`, `prizesPerDay`. `DayResult.jackpot`, `kpi.prizes`, `kpi.prizeCost`, `prizeSeries`.
- `runAll` rulează pe fiecare scenariu și ziua cu Jackpot; comparația e în `SimRun.offers` (vânzări, costuri, aglomerație, vânzări pierdute, față de ziua fără FLOW). O rulare completă: ~47–50 s.
- **Rezultat, media pe 5 rulări, scenariile 1 / 2 / 3 / headliner:**
  - cu 2.000 de premii: **premiile se termină la 16:50–16:55**; vânzări −1,6 / −2,3 / −1,7 / −1,6% față de −1,1 / −1,8 / −1,2 / −1,2% cu reduceri; vânzări pierdute +14 / +5 / +7 / +14% față de +9 / +1 / +2,5 / +9%; aglomerația cam la fel; costul: 10.000 de lei (sponsor) față de 120.000–154.000 de lei din reduceri;
  - cu +25% în loc de +15%: practic la fel. **Explicația corectă** (găsită la recenzie, după ce o pusesem pe seama plafonului): la mâncare și cafenele oamenii cumpără oricum în 95% din cazuri, deci „crește șansa de cumpărare” contează doar la fashion. Ce aduce oamenii la stand e bonusul de alegere (`DEAL_BONUS`), **același la Jackpot ca la o reducere de 15%**: asta e ipoteza care decide comparația;
  - cu jumătate din bonusul de alegere pentru Jackpot (încercat, nu e în cod), la 20.000 de premii: vânzări −1,1 / −1,9 / −1,2 / −1,1% (cam ca reducerile), vânzări pierdute +12,9 / +2 / +4,8 / +12,9% (mai slab decât reducerile);
  - cu cele 2.000 împărțite pe toată seara (încercat, nu e în cod): cam la fel ca fără împărțire;
  - **cu 20.000 de premii: Jackpot iese mai bine decât reducerile** la vânzări (−0,8 / −1,4 / −0,8 / −0,8%) și la vânzări pierdute (+5,7 / −0,3 / 0 / +5,7%), cu aglomerația cam la fel; costul: ~100.000 de lei de la sponsor.
- **Echipa a ales 20.000 de premii pe zi** („20.000 pe zi”, după ce a văzut cifrele de mai sus; implicitul `prizesPerDay`). Așa, premiile țin până pe la 00:45–01:15. Jackpot, ca și reducerile, nu e activ între ~19:30 și 21:30: atunci nicio zonă nu e liberă sau standurile sunt pline.
- Implicit, zilele cu FLOW folosesc tot reducerile (`offers: 'reducere'`); Jackpot se vede în zilele cu FLOW doar dacă se alege „Jackpot” în Configurare și se rulează din nou (~1 min).
- UI: în Configurare, „Cine are o ofertă primește: reducere / Jackpot”, premiile pe zi și cât atrage Jackpot; în telefonul din HUD, tabul Oferte devine „Jackpot” (premii rămase, până când ajung, standurile, „Joacă” cu cod demonstrativ); la Operator, cardul „Jackpot” în locul lui „FLOW Deals” (premii date, ritm, „Oprește / Repornește Jackpot”, stare ținută în `src/Hud.tsx`; oprirea doar ascunde Jackpot din telefon, ziua nu se recalculează); în raport, cardul „Reduceri sau Jackpot” (`OffersCard`).
- Verificat în browser, cu o rulare pe Jackpot pornită din Configurare: ziua 4 la 23:30, Operatorul „15.401 din 20.000, ~38 pe minut, până pe la ~01:35”, telefonul „~4.600 de premii” și standurile, „Joacă” dă codul, „Oprește Jackpot” ascunde Jackpot din telefon („oprit la 23:30”); cardul din raport. Apoi serverul a fost repornit pe reduceri.
- Teste noi: 1 pentru Jackpot, plus limitele setărilor și `run.offers` (44 trec). Vânzările zilelor 1–8 neschimbate.

**P1-2, făcut pe 8.12 seara** (plan aprobat: doar afișare, nu schimbă modelul):
- `DayResult.waits`, doar în zilele cu FLOW: minutele de așteptare la cele 76 de standuri de mâncare și cafenele, la fiecare pas. Ipoteze în `WAIT` din `shared/world.ts`: ~2 minute de servire la un stand care nu e plin; în plus, surplusul pasului (cei care în model renunță la coadă) împărțit la ritmul de servire; plafon „peste 30 de minute”.
- **Schimbat față de plan, după prima măsurare:** cu coada adunată de la un pas la altul ieșeau ore întregi (până la 627 de minute), pentru că cine renunță încearcă la alt stand și ar fi numărat de două ori. Acum surplusul nu se adună.
- În zilele cu FLOW, cozile la mâncare sunt rare (cel mult un stand de mâncare peste 5 minute, la fiecare jumătate de oră); la baruri și cafenele sunt mai dese.
- Telefonul din HUD, în zilele cu FLOW (`DayUser` din `src/sim/DayViews.tsx`): cardul „Cel mai rapid loc pentru mâncare acum” în tabul Hartă (3 standuri de mâncare din zone care nu sunt „Foarte aglomerat”, după mers plus coadă; dedesubt, standul cel mai apropiat, dacă pierzi cel puțin 3 minute la el) și „La coadă acum: ~X min” în fișa standurilor de mâncare și cafenele. `/p` are standuri și fișe din 8.12 noaptea, dar nu și minutele de coadă: demo-ul live nu le are.
- Verificat în browser: ziua 4, 20:20, omul la Berărie (American Ice Cream, Famous Waffles, Eat Here Donuts ~4–5 min; „Pleșcavița, 1 min de mers, ~13 min la coadă”, ca în schiță), fișa American Ice Cream cu „~2 min”, ziua 1 fără card și fără minute.
- În model e doar afișare: nicio cifră a simulării nu se schimbă. Câte minute ar câștiga oamenii folosind cardul nu e măsurat (ar cere ca oamenii din model să aleagă după el).
- Test nou (43 trec); vânzările zilelor 1–8 neschimbate. Ordinea aprobată de echipă pe 8.12 seara: P0-3, P1-1, P1-2, P1-3, rezumatul final.

**P1-1, făcut pe 8.12 seara** (varianta B, „cu zi nouă”; ipotezele aprobate: 60% din publicul Arenei pleacă după headliner, culoar de ieșire de 4 m pe poartă ≈ 328 de oameni pe minut, 30% acceptă „mai stai”):
- Zilele 7–8, „Seară cu headliner”: programul din 15 iulie plus plecarea după ora de vârf Galaxia (00:30). **Baza zilei 7 e înghețată: 11.174.820 lei** (test). Zilele 1–6 neschimbate.
- Coada la cele două porți se măsoară în toate zilele, fără să schimbe ce fac oamenii, inclusiv închiderea de la 03:00. Fiecare om merge la poarta cea mai apropiată; destinația (parcare, autobuz) nu e modelată.
- FLOW, doar pentru cei cu aplicația: poarta cu drum plus așteptare mai mici; „mai stai 20–30 de minute” dozat, doar dacă și la poarta cea mai liberă s-ar aștepta peste 10 minute.
- **Greșeală găsită după prima măsurare, reparată:** la închidere FLOW îi trimitea pe toți cei cu aplicația la aceeași poartă (alegeau toți după aceeași coadă). Acum ține cont și de cei trimiși deja.
- Rezultat, media pe 5 rulări, minute-persoană la coadă la ieșire, cu FLOW față de fără: la 4 m, −13%, 0%, −10% și **−44%** în seara cu headliner (așteptarea maximă 4,3 → 3,7 min); la 8 m aproape nicio coadă; la 2 m (variantă în plus) −43…−86%, în seara cu headliner 54,5 → 13,6 min. Valul de după headliner face la 4 m o coadă mică (~1,5 min); cea mai mare coadă e la închidere. Aproape toți merg la Poarta 2 (sud-est), deci pârghia principală e împărțirea pe porți. „Mai stai” aproape că nu pornește. Vânzări în ora de după headliner +2,2%, din ofertele obișnuite.
- UI: cardul „Ieșirea” la Operator, în zilele cu FLOW, după banda „Următoarea oră” (`ExitCard` din `src/sim/DayViews.tsx`: faza serii, coada de acum la fiecare poartă, ce urmează: finalul headlinerului cu câți ar pleca și pe ce poartă, închiderea); cardul „Ieșirea pe porți” în raport (`ExitReport` din `src/sim/SimPage.tsx`, fără și cu FLOW, media pe rulări); rândurile noi din comparația zilei; cele trei setări în Configurare; zilele 7–8 în lista zilelor și în ceasul HUD.
- Față de schiță, cardul Operatorului nu spune cât va fi coada după headliner: o prognoză simplă ar fi exagerat-o (modelul a dat ~1,5 minute, o socoteală fără mersul pe jos și fără cei care pleacă oricum dădea ~14). Spune doar câți ar pleca și pe ce poartă.
- Verificat în browser: zilele 7–8 în listă; ziua 8 cu rândurile noi în comparație și cu cardul din raport (aceleași cifre ca schița); Operatorul în ziua 8 la 00:20 (faza „Ieșire de la 21:30”, porți fără coadă, „00:30 · ~14.000 în Arena, ~8.400 ar pleca, cei mai mulți pe Poarta Acces 2”); ziua 1 fără cardul Operatorului.
- Teste noi: 1 pentru ieșire, plus ziua 7 în testul bazei înghețate, limitele setărilor și ordinea zilelor (42 trec).
- Rulare completă: ~36 s (o rulare în plus pe scenariu); a variat până la ~2 min când laptopul era ocupat. Datele realiste și capacitățile din suprafața reală sunt lăsate pentru după concurs (schimbă baza); dacă se fac, ca set separat „Realist”.

**P0-3, făcut pe 8.12 seara** (echipa a ales alerte pe prognoza liniară, plus banda pe program; apoi 15 minute în loc de 20, după măsurare). Detaliile și toate variantele măsurate: `design/p0-3-reparatii.md`.
- `shared/forecast.ts`: `linear` (tendința ultimelor 10 minute, prelungită), `scheduleForecast` (tendința se stinge în ~40 min, plus atracția programului, cu biletele vândute la scenele cu bilet; fiecare zonă își învață cât o umple atracția față de totalul de la porți; plafon 110% din capacitate), `attraction`. Ipoteze fixate înainte de măsurare: TAU 8 pași, rata de învățare 0,2. `ALERT_HORIZON` = 3 pași (15 minute).
- **Alertele din simularea pe zile** pornesc când zona e sau va fi peste 85% după prognoza liniară la 15 minute (înainte de P0-3: peste 70% și prognoza la 10 minute peste 85%). Planul O4 folosește aceeași prognoză, iar „ținta atinsă” se judecă la 15 minute. Fiecare alertă are `etaMin`, în câte minute trece zona de 85%. **Demo-ul live a rămas pe 10 minute** (densitățile lui sunt scrise dinainte, iar `sim.test.ts` fixează 101/404); abatere de la „aceeași regulă în ambele simulări”.
- **Măsurarea** (`scoreForecasts`, doar în zilele fără FLOW, singurele în care alerta nu schimbă ce urmează). Estimatorul rulează și în ziua de bază, doar pentru măsurare; vânzările ei nu se schimbă (testul trece). Definiții:
  - o alertă e „adevărată” dacă zona trece de 85% pe adevăr în cel mult 30 de minute;
  - avansul se socotește de la momentul în care operatorul vede alerta; participanții o primesc după încă 5 minute;
  - o trecere e „ratată” dacă nu a avut nicio alertă în cele 30 de minute dinainte.
- UI: banda „Următoarea oră” la Operator, în zilele cu FLOW (prima în coloana din dreapta, deasupra alertelor; zonele încă sub 85% care trec de 85% în ora următoare după prognoza pe program, cu ora, procentul de acum și motivul din program); cardul „Avansul alertelor” în raportul Simulării (regulile comparate și cele două prognoze); coloana „În 15 min”; „prognoza: peste 85% în ~X min” la alertă; rândul „Treceri peste 85%” în comparația zilei și în media pe rulări; textele cardului de dozare și Ipotezele.
- Verificat în browser pe 8.12: Operatorul în ziua 4 la 21:50 (banda: Central Stage ~22:00, Berăria ~22:10, Arena ~22:25, ca în schiță; alertele și coloana „În 15 min”), ziua 1 fără bandă, cardul „Avansul alertelor” cu aceleași cifre ca schița, rândul „Treceri peste 85%” în tabelul pe 5 rulări. Tabelul cu 7 coloane al cardului încape la 1280 px; pe ecran îngust, cardul se derulează pe orizontală.
- Teste noi: 5 în `shared/forecast.test.ts` și 1 în `server/daysim.test.ts` (41 trec). R5 nu are test separat.
- **Cifrele prototipului (8 → 14 min) nu mai sunt valabile:** prototipul număra semnale continue, nu alerte reale (cu pauza de 45 de minute). Măsurat pe ziua fără FLOW, media pe 5 rulări, scenariile 1 / 2 / 3 (treceri peste 85% pe adevăr: 4, 8,6, 5 pe zi):
  - regula veche: avans 10,8, 13,5, 12,6 min; ratate 0,4, 2, 0,8; alerte false 4,6, 3,8, 3,6 pe zi;
  - liniar la 20 min (prima variantă P0-3): avans 18,6, 20,8, 21,4 min; ratate 0,8, 2,8, 0,8; alerte false 6,6, 6, 6,8;
  - **liniar la 15 min (folosită): avans 18,6, 17,6, 18,5 min; ratate 0,4, 2, 0,8; alerte false 4,2, 3,8, 3,4;**
  - pe program la 15 min: avans 16,7, 15,8, 18 min; ratate 0,4, 1,8, 0,6; alerte false 3,2, 3,2, 2,8;
  - eroarea prognozei la 15 / 30 / 60 min: liniară ~12–14 / 22–25 / 44–47%; pe program ~11–12 / 18–19 / 33–35%;
  - banda (o oră), pe program față de liniară: treceri arătate cu 30–60 min înainte 95 / 97,5 / 100% față de 75 / 70 / 76%; zone arătate care chiar trec 41 / 73 / 48% față de 30 / 65 / 39%; ora greșită cu ~8 / 5 / 6 min față de ~6 / 6 / 7. Prognoza folosește gusturile din model, deci în realitate ar ieși mai slab.
- **Runda de reparații** (cerută de echipă după primele cifre; variantele și criteriile scrise dinainte în `design/p0-3-reparatii.md`):
  - R1: rândul „Treceri peste 85%” (`kpi.crossings`). **FLOW nu scade de câte ori o zonă devine „Foarte aglomerat”** (+5 / −4 / +40%); scade cât ține și câți oameni prinde.
  - R2: prognoza pe program cu bilete și plafon (prima versiune prezicea la Berărie de 10 ori capacitatea). Păstrată; banda rămâne pe program.
  - R3: prag minim de 70% la alertă (măsurat la 20 de minute). Respinsă: avansul cobora sub 15 minute în scenariile 1 și 3.
  - R4: dozarea ocolește zonele cu prognoza peste 60%. Respinsă: vânzările pierdute creșteau în scenariul 1 cu 1,02 puncte, peste limita de 1 (rotunjit păruse exact 1; corectat după recalcul). Dozarea poate trimite în continuare spre o zonă care urmează să se umple.
  - R5: cine urmează o alertă nu mai alege standuri pline (dozarea din P0-2 ocolea regula „fără standuri pline”). Păstrată. Vânzările pierdute scad; se mută mai puțini oameni, iar vânzările din sugestii scad. E varianta pe stand, mai simplă decât „locul liber după casele standurilor” propus în conversație.
- **15 minute în loc de 20** (decizia echipei, „Da, pe 15”, după ce a văzut măsurătoarea; nu e un criteriu scris dinainte). Pe setul obișnuit de rulări și pe un set nou (seed 2032–2036): alertele false scad de la ~6,5 la ~3,7 pe zi, trecerile ratate scad, avansul scade cu 1–3 minute, aglomerația și vânzările pierdute ies la fel (±1–2 puncte). La 20 de minute, unele alerte veneau prea devreme: se numărau false, iar pauza de 45 de minute o bloca pe următoarea. Notificările trimise degeaba: scădere clară pe primul set, neclară pe al doilea.
- **R6, încercată și respinsă pe 8.12 noaptea** (criterii scrise dinainte, rezultate în `design/p0-3-reparatii.md`): multe alerte nu mută pe nimeni (prima rulare, zilele 4–6: 8 din 15, 10 din 33, 9 din 21), dar pornesc pauza de 45 de minute a zonei. Am încercat ca alerta fără nimic de mutat să se retragă și să nu pornească pauza. Aglomerația a ieșit mai slab în scenariile 1 și 4 (−57,6% față de −58,7%), alertele false au crescut în scenariul 2, iar operatorul ar fi avut cu 17–42% mai mult de aprobat. Presupunerea că pauza împiedică FLOW să ajute nu s-a confirmat; codul a fost scos.
- Găsit pe drum, nefolosit: alertele pe prognoza pe program ar avea ~1 alertă falsă mai puțin pe zi, cu ~1–2 minute mai puțin avans. Regula liniară e decizia echipei.
- Reparat pe 8.12 noaptea (doar afișare, `redirectSummary`): textul planului nu mai arată zone cu „0%” (o zonă cu foarte puțin loc primea sub 0,5% din sugestii; exemplu: „Promenada 0%” la alerta din Central Stage, ziua 4, 22:00). Test nou (47 trec).
- Durata unei rulări complete a variat pe 8.12 seara între ~27 și ~60 s; cauza nu e cunoscută.
- Prima alertă a zilei poate veni la poarta de nord-vest la 16:10: la deschidere, porțile se umplu repede, iar prognoza liniară trece de 85%.

**P0-2, făcut pe 8.12.**
- `planRedirect` în `shared/rules.ts`, folosit în `server/daysim.ts` și în `server/sim.ts`.
- În simularea pe zile, fiecare alertă are planul, câți au fost anunțați, câți au urmat și dacă ținta a fost atinsă. Sumarul zilei e în `DayResult.dosing`, media pe rulări în `SimRun.dosing`.
- Sugestia ajunge doar la exact N oameni cu aplicația din zonă (ipoteză: geofencing pe telefon). Cine o urmează primește o decizie forțată spre zona atribuită.
- UI:
  - la alertele Operatorului (HUD) și în cardul de alertă al demo-ului live: „~1.300 de redirecționat → sugestie trimisă la ~5.300, împărțită: …”;
  - cardul „Câți oameni am anunțat” în raport;
  - în Configurare, ținta (85% / 60%) și rata de urmare (20–35%).
- În demo-ul live, telefoanele primesc recomandarea ca înainte: sunt prea puține ca să fie dozate, iar „ținta atinsă” nu se raportează, pentru că densitățile sunt scrise dinainte.
- Am adăugat 6 teste (35 trec), `tsc` și build-ul sunt curate.
- **Greșeală găsită după prima măsurare și reparată:** zonele de destinație puteau fi zone fără nimic care să atragă în acel moment (Central Stage are doar scena, care nu atrage în afara concertului). Cei trimiși acolo nu plecau, dar erau numărați ca „au urmat”. Acum se oferă doar zone cu ceva care atrage, iar raportul numără separat cei care au acceptat sugestia și cei care au plecat de fapt (există test). Prima măsurare dăduse ținta atinsă în 27%, 33%, 41% din alerte și aglomerația −60%, −41%, −42%.
- Verificat în browser: alerta din ziua 4 la 20:05 cu planul ei, cardul de dozare, setările noi, cardul de alertă din demo-ul live („~100 de redirecționat → ~400”, apoi Reset). După reparație am verificat doar prin `/api/sim/run` că alerta de la 20:05 merge spre Lidl 41%, Hype Play 43% și Parc 16%.
- Împărțirea după locul liber poate trimite mulți oameni spre o zonă mică: Magazin Lidl (capacitate 1.500, fără vânzări în model) primește ~40% la alertele din Food & Fashion. Respectă regula din prompt.

**Harta pe date reale, făcută pe 8.12** (cerere a echipei, în afara master promptului):
- Detalii și sursele: `design/harta-reala-nibiru.md`.
- Aprobată pe pași: întâi „Încep cu OSM” (fără geometria oficială), apoi schița din Remotion, apoi legarea în aplicație. Echipa a confirmat harta din aplicație pe 8.12 („harta e ok”), fără cerințe de schimbare.
- **Încă nedecis:** capacitățile zonelor calculate din suprafața reală (total 153.700, față de 119.500 acum), ca set nou de date sau în locul celui de acum. Până atunci, simularea pe zile folosește capacitățile vechi.
- Propunerea de date realiste și capacitățile din suprafața reală sunt lăsate pentru după concurs.

**P0-1, făcut pe 8.12.**
- Senzori simulați, estimator, legarea în `server/daysim.ts`, precizia în date (`DayResult.est`, `SimRun.precision`) și 5 teste noi.
- În HUD, în zilele cu FLOW pe senzori, Operatorul și Utilizatorul citesc estimarea: stare, procent, tendință, prognoză, hartă, oferte.
  - Operatorul are „~10.800 (10.400–11.100)” cu sursele și „acum 2 min” pe fiecare zonă, plus panoul „Surse de date”.
  - Simularea are cardul „Precizia estimării” și cele două setări noi: pe ce decide FLOW și zgomotul senzorilor.
  - Harta din Simulare și zilele fără FLOW rămân pe adevăr.
- Schița aprobată: `design/schite/p0-1-stratul-de-date.html`.
- Verificat în browser: Operator în ziua 4 la 22:30 (aceleași cifre ca în schiță), ziua 1 fără surse și fără „~”, cardul de precizie, comutatorul din Configurare, telefonul în ziua 4.
- Nu am rulat din UI o simulare cu setările noi schimbate; varianta pe adevăr a fost rulată doar din script.
- Abateri aprobate de la prompt:
  - alertele false și ratate se compară cu alertele pe adevăr în aceleași momente, nu cu o rulare separată;
  - Wi-Fi-ul se calibrează din totalul de la porți;
  - porțile RFID pe zone sunt oprite;
  - Wi-Fi-ul are și o eroare fixă de ±10% pe zonă și zi;
  - eșantionul aplicației e presupus reprezentativ (limita e scrisă în aplicație, nu e modelată).

**Merge și a fost verificat în browser** (47 de teste trec, `tsc` curat, build OK pe 8.12 noaptea):

- HUD-ul cu Simulare, Operator și Utilizator, legate de aceeași zi și oră, pe adresa lui (3000).
- Demo-ul live separat, pe adresa lui (4000), la cererea echipei din 8.12: fiecare adresă refuză datele celeilalte, iar demo-ul live răspunde în milisecunde și cât timp rulează simularea. HUD-ul nu mai are comutatorul „Ziua aleasă / Demo live”, doar un link „Demo live ↗”; telefonul de probă al demo-ului live este în pagina operatorului de pe 4000.
- Linkul public (`npm run tunel`): deschide doar demo-ul live; `/api/sim` și pornirea unei simulări sunt refuzate prin el.
- Simularea pe 8 zile (4 scenarii, fără și cu FLOW), cu raport, comparație cu/fără FLOW și 5 rulări cu hazard diferit.
- Demo-ul live cap-coadă: pornire, alertă, aprobare, traseu, „Am ajuns”, ofertă, revendicare, cod QR, rezultate. Reverificat pe 8.12 seara, după toate schimbările zilei: pornire, alerta cu „Câți anunțăm”, aprobare, `/p` cu mesajul și alternativa, „Am ajuns”, „Pornește oferta”, revendicare (cod ZEST-…), fără erori în consolă; apoi Reset.
- Harta pe date reale în toate hărțile (HUD, telefon, demo live), cu zoom, hexagoane, puncte și trasee pe aleile reale, numele facilităților de aproape și mențiunea OpenStreetMap.
  - Verificat pe 8.12: harta Operatorului și cea din Simulare; fișa unui stand din telefonul HUD, cu drumul pe alei; butonul „Urgență” (de la Central Stage duce la Help Desk, 2 min); `/p` la mărimea unui telefon, cu traseul aprobat de la Center Stage la Berărie pe aleea de nord (nu prin Arena) și zoom; compoziția „Aliniere”.
  - Căutarea unui drum durează ~0,4 ms.
- Telefonul din HUD: ramă de telefon, taburi Hartă / Oferte / Program, fișa standului cu descriere și meniu (la atingerea unui punct de pe hartă sau a unui rând din listă), drum pe alei.
- Butonul „Urgență”, în HUD și în demo-ul live: confirmare, drum spre punctul de ajutor, mesaj și marcaj la operator, „Am preluat cererea”.
- Remotion Studio cu compozițiile „HartaDetaliata”, „Harta” și „Aliniere”. Schițe statice: `design/schite/harta-detaliata.html`, `design/schite/harta-reala-nibiru.html`.

**Rezultatul simulării la setările implicite** (media pe 5 rulări, măsurat pe 8.12 seara, cu regulile de acum: FLOW pe senzori, alerte pe prognoza liniară la 15 minute, dozate cu ținta 85%, fără standuri pline pentru cei care urmează sugestia; se raportează așa):

- Vânzări cu FLOW: −1,1%, −1,8%, −1,2% pe cele trei scenarii. Dirijarea costă −1,8 … −2,5%, ofertele aduc înapoi +0,7%.
- Minute-persoană în zone „Foarte aglomerat”: −59%, −42%, −42%. Minute „Foarte aglomerat”: −48%, −36%, −32%.
- Treceri peste 85% (o zonă devine „Foarte aglomerat”): fără FLOW 4, 8,6 și 5 pe zi; cu FLOW +5%, −4%, +40% (scenariul 3: ~7 în loc de 5). **FLOW nu scade de câte ori se aglomerează o zonă, ci cât ține și câți oameni prinde.**
- Vânzări pierdute la coadă: +9%, +1%, +2,5%. Drumuri făcute degeaba: −52%, −51%, −52%.
- Dozarea alertelor:
  - alerte cu ceva de mutat: 7,6, 23,4 și 14,2 pe zi;
  - zona sub 85% după 15 minute la 44%, 41% și 55% dintre ele. **Nu se compară cu 25 / 22 / 39% de după P0-2** (judecate la 10 minute, cu alt fel de alerte); alertele vin pe zone care încă nu au trecut de prag, deci și cele false apar ca „ținta atinsă”;
  - alerte plafonate: 4,6, 15 și 9;
  - anunțați: ~1.650–2.130 pe alertă;
  - au acceptat sugestia ~3.100, 12.500 și 7.100 de oameni pe zi, dintre care au plecat de fapt ~2.600, 11.200 și 3.400 (ceilalți n-au găsit în zona primită un stand care să nu fie plin);
  - vânzări din sugestii: ~28.000, 12.500 și 31.500 de lei pe zi.
- Precizia estimării: eroare medie 3,8%, 4,1%, 3,9%; adevărul e în intervalul de 95% în 94%, 91%, 93% din timp; alerte false 7,4, 8,6, 4,2 pe zi; alerte ratate 4, 6,4, 2 din 12,8, 32,4, 18 pe adevăr.
- Vânzările zilelor 1–6 la prima rulare: 11.289.233, 12.921.379, 11.656.639, 11.178.798, 12.656.933, 11.522.742 lei. Dacă o modificare le schimbă pe primele trei, a atins baza înghețată (există test).
- Pentru comparație:
  - **Alerte la 20 de minute, cu R5:** minute-persoană −59%, −42%, −43%; vânzări pierdute +10%, +1%, +2%; alerte false în precizie 9,4, 15, 9,6; zilele 4–6: 11.182.454, 12.641.650, 11.517.360 lei.
  - **După P0-3, înainte de reparații:** vânzări −1,1%, −1,8%, −1,2%; minute-persoană −56%, −42%, −43%; vânzări pierdute +11%, +5%, +5%; precizie, alerte false 10,8, 15, 9,4; zilele 4–6: 11.174.035, 12.667.414, 11.520.306 lei.
  - **După P0-2, înainte de P0-3** (alerte la 10 minute): vânzări −1,1%, −1,8%, −1,2%; minute-persoană −60%, −42%, −43%; vânzări pierdute +9%, +5%, +4%; zilele 4–6: 11.169.998, 12.646.555, 11.519.207 lei.
  - **Ținta 60%** (măsurat după P0-2, cu alertele la 10 minute): aglomerația iese cam la fel (−58%, −42%, −46%), vânzările la fel, vânzările pierdute mai multe (+14%, +9%, +7%); aproape toate alertele sunt plafonate, iar ținta e atinsă în 1–4% din ele.
  - **După P0-1, înainte de dozare** (alerta penaliza zona pentru toți cei cu FLOW): vânzări −1,4%, −2,3%, −1,6%; minute-persoană −61%, −51%, −49%.
  - **Înainte de P0-1** (decizii pe adevăr, fără dozare): vânzări −1,4%, −1,7%, −1,4%; minute-persoană −63%, −50%, −49%.

**Neverificat:**

- Pe un telefon real: atingerea standurilor și zoomul cu două degete.
- Regulile care despart cele două adrese nu au test automat; au fost verificate de mână, cerere cu cerere, pe ambele porturi și prin tunel.
- QR-ul scanat cu un telefon real. Pe Wi‑Fi-ul WGS_A1_Etaj7 telefonul nu ajunge la laptop (rețeaua pare să izoleze dispozitivele), deci adresa din rețeaua locală nu merge; cu `npm run tunel` QR-ul duce la un link `trycloudflare.com`, măsurat de pe laptop pe 8.12: aplicația în sub o secundă, datele în 0,2–0,4 s. După pornire, linkul a avut nevoie de până la un minut ca să înceapă să răspundă. (localhost.run prin SSH mergea, dar cu 1–4 KB/s.)
- Apelul către Claude: nu există `ANTHROPIC_API_KEY` în `.env`, deci tot ce s-a văzut până acum este textul pe reguli.
- Setarea „reduced motion” și o trecere completă cu skill-ul `apple-design`.
- Niciun PNG sau MP4 randat din Remotion (ar descărca un browser separat; se cere acordul echipei).

**Limite cunoscute:**

- La zoomul de pornire standurile sunt la ~3 px unul de altul, deci o atingere poate nimeri vecinul; după 2–3 măriri alege exact.
- Harta nu se mută singură ca să încadreze traseul ales.
- `/p` are, din 8.12 noaptea, standuri pe hartă, fișe cu meniu și „Ne întâlnim?”, dar nu are timpii de coadă, „Cel mai rapid loc pentru mâncare”, Jackpot și tabul Program: acestea sunt doar în telefonul din HUD (vin din simularea pe zile).
- Cardul de recomandare și tabul de oferte din `/p` sunt cele vechi.
- Telefonul din HUD arată „Mesaj de la organizator” oricui e într-o zonă aglomerată. După P0-2, sugestia de a pleca ajunge doar la cei anunțați, deci textul poate părea o notificare trimisă tuturor. Nu e schimbat.

**Întrebări rămase la echipă:**

- Help Desk rămâne punct de ajutor la urgențe, alături de cortul medical și de punctul medical? (De la Central Stage, urgența duce la Help Desk.)
- `/p` a primit pe 8.12 noaptea standurile, fișele și „Ne întâlnim?”. Restul (timpi de coadă, Jackpot) ar cere ca demo-ul live să primească datele simulării, adică schimbarea deciziei de separare din 8.12. Vreți asta?
- Art. 9.1: decizia „nume reale peste tot” trebuie reconfirmată înainte de 12 decembrie. Harta redesenată păstrează numele și așezarea NIBIRU.
- Cheia de operator: echipa a ales de două ori (7.12 și 8.12) să rămână fără `OPS_KEY`. Rădăcina linkului public este pagina operatorului, deci cine șterge `/p` din adresă ajunge la butoanele lui. De reconfirmat înainte de prezentare.
- Un singur mod în loc de două (HUD-ul să primească aprobarea manuală, QR-ul și AI-ul, iar demo-ul live să dispară) a fost discutat pe 8.12 și nu a fost ales: demo-ul live rămâne, pentru AI, pentru QR-ul juriului și pentru aprobarea făcută de om.

**Propuse și neîncepute** (detalii în `design/cercetare-si-sugestii.md`): restul P2 din `design/master-prompt-flow-v2.md` (ecranul „Ce știm despre tine”, seara Beach, Please! cu ~150.000 de oameni), datele realiste și capacitățile din suprafața reală (`design/propunere-date-realiste.md`, lăsate pentru după concurs), M4 cozi reale la standuri (schimbă baza, cere recalibrare), clip de prezentare randat din Remotion.

**Cum lucrează echipa:** schimbările vizuale mari se arată întâi ca schiță separată și se leagă în aplicație abia după aprobare. Serverele de previzualizare sunt în `.claude/launch.json`: `flow` (3000 și 4000, varianta de lucru), `flow-public` (aceleași porturi, varianta de demo cu tunel; nu merge în același timp cu `flow`) și `remotion` (3001). Lansatorul pune `PORT` egal cu portul din configurație, deci `flow-public` trebuie să rămână pe 3000: cu 4000 s-ar ciocni cu `LIVE_PORT` (serverul se oprește acum cu un mesaj clar).

**Starea serverelor.** Pe 10.12 nu rula niciun server de previzualizare. Pe 9.12, la cererea echipei, rulase `flow-public` (demo-ul live cu link public; aplicația îl oprește singură după un timp). Linkul public se schimbă la fiecare pornire, deci cel vechi nu mai e valabil; prin el `/api/sim` e refuzat (verificat: 404). Pentru demo: pornește `flow-public` și ia linkul din jurnalul lui sau din QR-ul paginii operatorului. Pentru lucru la cod: pornește `flow`.

**Git.** Folderul e depozit git din 9.12 (un commit al echipei, „starea din 8 decembrie 2026”). Nu se face commit sau push fără ca echipa să ceară.
