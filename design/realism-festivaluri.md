# Realism din festivaluri reale: ce s-a schimbat în simularea pe zile (10.12.2026)

Planul și sursele sunt în documentul „Selly: plan de implementare după festivaluri reale”. Aici e ce s-a implementat, unde, și ce a ieșit.

**Comutatorul.** Totul stă în spatele unei singure constante: `REALISM` din `shared/world.ts`. Cu `false`, simularea dă exact rezultatele de dinainte (verificat pe 4 scenarii × 5 semințe, cu FLOW și fără, și cu toate cele 47 de teste vechi). Cu `true` (implicit), baza s-a schimbat o dată și a fost re-înghețată în `server/daysim.test.ts`.

## Ce face fiecare etapă

| Etapă | Ce | Unde | Sursa valorilor |
| --- | --- | --- | --- |
| 1 | Capacitatea zonei = m² utili × densitatea tipului de zonă: 2 oameni/m² la scene și Arena, 1 în zonele mixte, 0,5 în parc; 70% din suprafață e utilă | `REALISM`, `DENSITY_AT_100`, `USABLE_SHARE`, `capFromM2`, `AREAS` în `shared/world.ts` | 2 oameni/m²: Longitude 2024, Beyond the Pale 2023. Restul: ipoteze |
| 1 | Densitatea în oameni/m² în raport, pe suprafața utilă; minute peste 4 oameni/m² | `realism.density` în `server/daysim.ts`; cardul „Intrare, cozi, toalete, densitate” în `src/sim/SimPage.tsx` | Pragul de 4: Helbing și Mukerji (Love Parade) |
| 2 | Coadă la intrare: fiecare poartă trece 20 de benzi × 600 de oameni pe oră; la 90% din capacitatea stațiunii intră câți au ieșit | `ENTRY` în `shared/world.ts`; blocul „Intrarea (REALISM)” în `runDay` | 600/oră/bandă și 90%: Beyond the Pale. 20 de benzi: ipoteză |
| 3 | Viteza de mers scade cu densitatea (Weidmann), de la 75 m/min liber | `WALKING`, `walkSpeed` în `shared/world.ts`; `walkMin` în `runDay`; și drumul spre porți | Weidmann (γ = 1,913, 5,4 oameni/m²) |
| 3 | Distanțe pe aleile OpenStreetMap, nu în linie dreaptă, și în alegerea locului, și în timpul de mers | `networkDistances` în `shared/paths.ts`; `NET` în `server/daysim.ts` | Aleile din `shared/mapReal.ts`. Ocolul median ies 1,27, în intervalul din literatură (1,16–1,58) |
| 4 | Coada de la standuri rămâne de la un pas la altul; omul o vede și renunță dacă ar aștepta peste toleranța lui; cine stă, pierde timpul la coadă | `QUEUE_TOLERANCE_MIN` în `shared/world.ts`; `vq` în `runDay` | Toleranțele: ipoteze (nu există date publice), ordonate după regula lui Maister |
| 4 | Toalete: după 2 băuturi sau la 3 ore; cabine după Purple Guide (933 la 100.000 de oameni), ~3 minute o folosire, o singură coadă pe stațiune | `TOILETS` în `shared/world.ts`; blocul „Toaleta (REALISM)” în `runDay` | Purple Guide. Frecvența și durata: ipoteze |

„Vânzări pierdute la coadă” înseamnă acum „au văzut coada și au renunțat” (nu „standul a atins plafonul pasului”). Timpul de așteptare afișat la standuri (`waits`) e coada adevărată.

## Ce a ieșit (medii pe 5 semințe, 100.000 de oameni)

| | Festival | Promenadă | Rock | Headliner |
| --- | --- | --- | --- | --- |
| Lei de persoană, fără FLOW (FAQ NIBIRU: 100–150) | 113,0 → **108,4** | 129,3 → **121,5** | 116,7 → **111,8** | 111,8 → **107,2** |
| Minute „Foarte aglomerat”, fără FLOW | 409 → **836** | 1.144 → **1.391** | 475 → **976** | 409 → **836** |
| Mers pe jos, medie (m) | 1.075 → **1.378** | 1.405 → **1.857** | 1.097 → **1.410** | 1.060 → **1.359** |
| Vânzări pierdute la coadă, fără FLOW | 37.396 → **10.131** | 167.558 → **77.208** | 47.842 → **13.189** | 37.379 → **10.131** |
| FLOW: vânzări față de ziua fără FLOW | +0,06% → **+0,56%** | +0,20% → **+1,50%** | −0,30% → **+0,29%** | 0,00% → **+0,52%** |
| FLOW: persoane-minute foarte aglomerat | −44,3% → **−24,0%** | −24,2% → **−17,0%** | −30,9% → **−27,4%** | −44,3% → **−24,0%** |

Alte valori, fără FLOW: așteptare la intrare 0,3 min în medie (cel mult 5), la standuri 2,5–5,2 min, la toalete 0,3–1,1 min (cel mult 14). Densitatea maximă: ~2,2 oameni/m² la Central Stage; nicio zonă peste 4 oameni/m².

Ce înseamnă:
- Cheltuiala pe persoană rămâne în intervalul oficial NIBIRU, deci modelul nu a stricat economia serii.
- Mai multe zone ies aglomerate fără FLOW: zonele de mâncare au acum capacitatea din suprafață (Food Corner și Fashion Street: 17.000 → 8.404), iar Central Stage mai mare (10.000 → 15.826).
- FLOW reduce aglomerația mai puțin decât în modelul vechi (−17…−27% în loc de −24…−44%, în persoane-minute), dar vânzările trec pe plus, pentru că trimite oameni de la standuri cu coadă la standuri libere. Nimic din FLOW nu a fost reglat după rezultat.
- Cu FLOW cresc „vânzările pierdute la coadă” (+15…+24% în rularea din HUD): oamenii trimiși spre standuri libere le umplu. E de spus la prezentare, ca la variantele din 9.12.

## Ce nu s-a schimbat

- Ora de deschidere (16:00 în model; NIBIRU deschide la 17:00) și profilul de sosire pe personalități. Profilul are deja mai multe vârfuri; valurile de autobuz rămân de făcut când se știe orarul.
- Numărul de oameni (100.000 pe zi), grupurile, nevoile (foame, sete) și debitele pe alei: sunt în planul de după concurs.
- Demo-ul live (`server/sim.ts`, `shared/fixture.ts`) nu folosește nimic din toate acestea.

## Ipoteze de confirmat cu NIBIRU

1. Câte benzi de intrare are fiecare poartă (acum 20; cu 20, coada nu trece de 5 minute).
2. Câte toalete există și unde (harta oficială arată doar două clădiri WC; singure, ar face cozi de peste o oră).
3. Densitatea la „100%” pentru scene: 2 oameni/m² (planurile reale) sau mai puțin.
4. Ce parte din suprafața fiecărei zone e utilă (acum 70% peste tot).

## Stilurile de decizie din campus-sim (10.12, a doua parte)

Comutatorul e `STYLES` din `shared/world.ts`, separat de `REALISM`. Cu `false`, rezultatele sunt exact cele din tabelul de mai sus (verificat cu testele).

**Ce am luat.** Cele 10 profiluri ale colegului, citite din aplicația lui publicată: Fanul headlinerului, Grăbitul, Economul, Preferă apropierea, Evită aglomerația, Ține grupul împreună, Obișnuitul locului, Vrea un produs precis, Exploratorul, Spontanul. La el, profilul nu spune ce îi place omului, ci cum alege: ponderi pentru timp, mers, aglomerație, preț și noutate, plus răbdare, pas și buget. Selly avea deja „ce îi place” (cele 6 personalități), așa că acum fiecare om are amândouă: o personalitate și un stil.

**Cum intră în model** (`STYLE_LIST` în `shared/world.ts`, `styleCost` în `server/daysim.ts`):
- drumul costă după ponderile timp + mers ale stilului, raportate la media stilurilor (un om mediu plătește drumul ca înainte);
- aglomerația și coada le vede doar în apropiere, cu ponderea de aglomerație a stilului;
- prețul costă față de media stilurilor; Economul are și bugetul × 0,6, ca la coleg;
- Exploratorul (și puțin Spontanul) primesc un bonus pentru locurile în care n-au fost;
- Fanul pune mai mult preț pe scenă și are răbdare × 0,8; Grăbitul merge cu 12% mai repede și are răbdare × 0,6; „Vrea un produs precis” are răbdare × 1,6;
- pasul fiecăruia e între 0,8 și 1,25 din viteza liberă, ca la coleg;
- fiecare pondere e înmulțită cu un factor personal între 0,6 și 1,5, ca la coleg.

**Ce am adaptat, pentru că Selly nu are grupuri:** „Ține grupul împreună” merge cu 8% mai încet și plătește mai mult drumul; ponderea „late” a fanului devine bonusul pentru scenă. Mixul de stiluri e egal (câte 10%), cu fanul de două ori mai des la „Fan de concerte”; la coleg, mixul se schimbă aleator de la o seară la alta.

**Ce a ieșit** (medii pe 5 semințe, față de varianta doar cu `REALISM`):

| | Festival | Promenadă | Rock | Headliner |
| --- | --- | --- | --- | --- |
| Lei de persoană, fără FLOW | 108,4 → **106,3** | 121,5 → **120,2** | 111,8 → **109,7** | 107,2 → **105,1** |
| Renunțări la coadă, fără FLOW | 10.131 → **5.166** | 77.208 → **60.551** | 13.189 → **7.718** | 10.131 → **5.166** |
| FLOW: vânzări | +0,56% → **+0,16%** | +1,50% → **+0,72%** | +0,29% → **−0,20%** | +0,52% → **+0,11%** |
| FLOW: persoane-minute foarte aglomerat | −24,0% → **−25,0%** | −17,0% → **−17,1%** | −27,4% → **−26,4%** | −24,0% → **−25,0%** |

Pe stiluri (seara Festival, fără FLOW): Economul cheltuie ~71 lei, restul 103–113; Grăbitul renunță cel mai des la coadă, „Vrea un produs precis” aproape niciodată; „Evită aglomerația” așteaptă cel mai puțin. Cardul „Stiluri de decizie” din raport le arată pe fiecare zi.

## Cum îmbunătățim personalitățile (ambele seturi)

În ordinea câștigului:

1. **Rata de urmare a FLOW pe stil.** Acum toți urmează o sugestie cu 25%. La coleg, cine vede o notificare depinde de atenție (0,4–1; la Spontan 0,2–0,7) și de notificările pornite (25–70%). Propun: „Evită aglomerația” urmează mai des, Fanul aproape deloc înainte de concert, Obișnuitul mai rar; media rămâne 25%, scrisă dinainte, ca să nu fie reglaj în favoarea FLOW.
2. **Grupuri.** 45–85% din oameni sunt în grupuri la coleg (cuplu, familie cu copii, prieteni), 55–70% în literatură (Moussaïd 2010). Grupul alege împreună, merge cu pasul celui mai lent, are buget comun. E cea mai mare schimbare de structură: un agent devine un grup.
3. **Nevoi în loc de gusturi fixe.** La coleg, fiecare om are o listă de 1–3 dorințe (apă, pizza, tricou, toaletă…), cu înlocuitori (pizza ↔ burger) și cu motiv când nu le satisface. La noi, gustul pe categorie nu se schimbă în timpul serii; foamea ar trebui să crească, iar după masă să scadă.
4. **Cunoașterea locului.** La coleg, cine nu cunoaște locul vede doar ce e aproape sau semnalizat. La noi, toți știu toate cele 146 de locuri. Asta subestimează valoarea FLOW pentru cei veniți prima dată.
5. **Mixul calibrat pe NIBIRU.** Ponderile celor 6 personalități și ale stilurilor sunt alese de noi. Cu scanările de bilete (ora de sosire), tranzacțiile de pe cardul NIBIRU (cheltuiala pe om și pe categorie) și un sondaj scurt în aplicație, se pot potrivi pe date.
6. **Robustețe.** Ca la coleg, de rulat și cu mixul schimbat de la o seară la alta (de exemplu fiecare stil între 0,4 și 2,2 din pondere) și de raportat intervalul, nu doar media.
