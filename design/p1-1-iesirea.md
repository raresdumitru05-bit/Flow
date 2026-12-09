# P1-1, valul de ieșire (8.12.2026, seara)

Varianta aleasă de echipă: **B, cu zi nouă**. Ipotezele au fost aprobate înainte de calibrare („bine continuă”).

## Ipoteze (toate cu setare, în Configurare)
- **60%** din cei aflați la concert în Arena la finalul orei de vârf Galaxia (00:30) pleacă acasă în următoarele 30 de minute (`exitShare`). Doar în seara cu headliner.
- **Culoar de ieșire de 4 m pe poartă** × 82 de oameni pe metru pe minut (debitul maxim după Fruin) ≈ **328 de oameni pe minut pe poartă** (`exitLaneM`). Porțile reale au 25–28 m; cât din ele e culoar de ieșire nu știm.
- **30%** acceptă „mai stai 20–30 de minute” (`stayAccept`, 20–40%).
- Fixe (`EXIT` în `shared/world.ts`): mers ~75 m/min până la poartă; „mai stai” doar dacă și la poarta cea mai liberă s-ar aștepta peste 10 minute, și nu în ultima jumătate de oră dinainte de închidere.
- Fiecare om merge la poarta cea mai apropiată de locul unde se află. În realitate alegerea depinde și de destinație (parcările și autobuzul sunt la nord-vest); asta nu e modelat.

## Ce s-a construit
- **Zilele 7–8, „Seară cu headliner”**: programul din 15 iulie, același public, plus plecarea după headliner. Zilele 1–6 sunt neschimbate (testul cu vânzările zilelor 1–3 trece; zilele 4–6 dau aceleași vânzări ca înainte). **Baza zilei 7, înghețată: 11.174.820 lei** (test).
- **Coada la porți, măsurată în toate zilele** (`DayResult.exit`), fără să schimbe ce fac oamenii: din plecări și din închiderea de la 03:00, până se golește coada.
- **FLOW la ieșire, doar pentru cei cu aplicația**: poarta cu drum plus așteptare mai mici, și „mai stai” dozat (câți ar trebui amânați ca așteptarea să rămână sub 10 minute, împărțit la rata de acceptare).
- **Raport**: rândurile noi din comparația zilei (vârful cozii, așteptarea maximă, minute-persoană la coadă, vânzări în ora de după headliner), media pe rulări (`SimRun.exit`), setările noi în Configurare.
- **Teste**: valul doar în seara cu headliner; cu adopție 0 ziua 8 e identică cu ziua 7 (și coada); o poartă nu scoate mai mult decât capacitatea; coada se golește; „mai stai” pornește cu porți foarte înguste; limitele setărilor.

## O greșeală găsită după prima măsurare, reparată
La închidere pleacă toți deodată. FLOW alegea poarta după coada din acel moment, deci îi trimitea pe toți cei cu aplicația la aceeași poartă și nu împărțea nimic. Acum FLOW ține cont și de cei pe care i-a trimis deja spre fiecare poartă și n-au ajuns încă. Prima măsurare, la 4 m: minute-persoană la coadă +3%, −0%, +3%, −8% cu FLOW (scenariile 1, 2, 3, headliner).

## Rezultate (media pe 5 rulări; minute-persoană la coadă la ieșire, fără FLOW → cu FLOW)

| Culoar pe poartă | Scenariul 1 | Scenariul 2 | Scenariul 3 | Seara cu headliner (zilele 7–8) |
|---|---|---|---|---|
| **4 m (ipoteza aprobată)** | 20.140 → 17.602 (−13%); așteptare max. 8,6 → 7,7 min | 9.999 → 9.969 (0%); 4,6 → 4,2 min | 17.634 → 15.840 (−10%); 7,9 → 6,9 min | **16.515 → 9.324 (−44%); 4,3 → 3,7 min** |
| 8 m (capacitate dublă, din plan) | −19%; 1,8 → 1,5 min | fără coadă | −22%; 1,4 → 1,1 min | fără coadă |
| 2 m (în plus, nu era în plan) | −86%; 22,5 → 19,6 min | −43%; 14,2 → 13,4 min | −84%; 20,8 → 18,5 min | **−85%; 54,5 → 13,6 min** |

- **La 4 m, valul de după headliner face o coadă mică**: la Poarta 2 (sud-est), ~490 de oameni fără FLOW (~1,5 minute), ~210 cu FLOW. Cea mai mare coadă a zilei e la închidere, în toate zilele.
- **Aproape toți merg la Poarta 2**, cea mai apropiată de Arena și de cele mai multe zone; Poarta 1 rămâne aproape goală. De aceea pârghia principală a FLOW e împărțirea pe porți.
- **„Mai stai” aproape că nu pornește**: după ce FLOW îi trimite la poarta mai liberă, așteptarea trece rar de 10 minute. La 4 m și 8 m: 0 propuneri; la 2 m, în seara cu headliner: ~98 de propuneri, ~27 acceptate, ~630 de lei.
- **Vânzări în ora de după headliner**: 341.041 → 348.561 lei (+2,2%), din ofertele FLOW obișnuite, nu din „mai stai”.
- **Ziua 7 față de ziua 1** (același program, fără plecarea după headliner): vânzări 11.174.820 față de 11.289.233 lei: cei care pleacă mai devreme nu mai cumpără.

## UI (legat pe 8.12, după aprobarea schiței `design/schite/p1-1-iesirea.html`)
- Operator, zilele cu FLOW: cardul „Ieșirea” (faza serii, coada de acum la fiecare poartă, ce urmează).
- Raport: cardul „Ieșirea pe porți” (fără și cu FLOW, media pe rulări).
- Față de schiță, cardul Operatorului nu spune cât va fi coada după headliner: o prognoză simplă ar fi exagerat-o. Spune doar câți ar pleca și pe ce poartă.

## Ce nu e făcut
- Destinația oamenilor (parcare, autobuz, cazare) nu intră în alegerea porții.
- Cifrele reale de cerut organizatorilor: câte culoare de ieșire sunt deschise și cât de late, câți pleacă imediat după un concert, pe unde pleacă spre parcări și autobuz.
