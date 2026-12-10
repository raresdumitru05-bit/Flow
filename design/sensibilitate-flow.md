# Sensibilitatea efectului FLOW la adopție și la rata de urmare (10.12.2026)

**Totul e SIMULAT.** Ramura `realism-si-stiluri` (REALISM și STYLES pornite), 100.000 de oameni pe seară, restul setărilor implicite, 5 rulări pe scenariu (semințele 2027–2031). Ziua cu FLOW e cea cu reduceri, ca în raport.

**De ce.** Studiul `reports/Realismul simulării FLOW.md` (în folderul principal `Selly`, necomis) a găsit că cele două ipoteze care decid efectul FLOW nu au măsurători pe teren: 40% dintre oameni au aplicația (plaja plauzibilă găsită: ~9–36% care pot fi atinși cu o notificare) și 25% urmează o sugestie (cea mai mare valoare găsită; nicio măsurătoare pentru „pleacă din zona aglomerată”). Aici se vede ce rămâne din efect cu valori mai mici. Ziua fără FLOW nu se schimbă.

**Refacere:** `npx tsx scripts/sensibilitate.ts` (~4 minute pe laptop). Verificare: rândul 40% / 25% dă exact cifrele cunoscute ale ramurii (aglomerație −25,0 / −17,1 / −26,4 / −25,0%, vânzări +0,16 / +0,72 / −0,20 / +0,11%).

## Ce a ieșit

- **Adopția decide aproape tot; rata de urmare schimbă puțin.** La 40% cu aplicația, dacă urmează 5% în loc de 25%, reducerea aglomerației scade doar de la −25% la −21% (Festival). La 10% cu aplicația, reducerea e −4…−9%, oricare ar fi rata de urmare. Din felul în care e construit modelul, cea mai mare parte a efectului vine din ce vede oricine are aplicația (starea zonelor, alternativele din zone libere, ofertele), nu din alertele urmate.
- **Efectul crește cam proporțional cu adopția:** −4…−9% la 10%, −6…−15% la 20%, −14…−26% la 40% (persoane-minute în „Foarte aglomerat”, media pe 5 rulări).
- **Vânzările rămân în jur de zero** în toate combinațiile: între −0,5% și +0,8%.
- **Costul crește și el cu adopția:** vânzările pierdute la coadă (oameni care văd coada și renunță) cresc cu +6…+14% la 10%, +15…+36% la 20%, +33…+89% la 40%. Oamenii trimiși spre standuri libere le umplu.
- **Drumurile făcute degeaba scad proporțional cu adopția:** −17…−20% la 10%, −32…−38% la 20%, −55…−66% la 40%. E efectul cel mai stabil (plaja între rulări e de 1–2 puncte).
- **La adopție mică, efectul se apropie de zgomot în serile de festival:** la 10% cu aplicația, reducerea aglomerației variază între rulări de la −1,1% la −11,3% (Festival și Headliner). Cu 5 rulări, o diferență de câteva puncte între două variante nu e sigură.
- Festivalul și seara cu headliner dau aceleași procente la zecimală, ca și în cifrele documentate dinainte (de exemplu −44,3% în ambele, pe 9.12). Au același program; de ce ies identice și după valul de plecare nu am verificat.

**Pentru prezentare:** în plaja plauzibilă găsită (10–20% cu aplicația, 5–10% urmează), FLOW reduce timpul petrecut în zone „Foarte aglomerat” cu **~4–13%**, nu cu 25%, cu vânzări neschimbate și cu **+6…+36%** mai multe renunțări la coadă. Cifra de −25% e cazul în care 40% au aplicația.

## Limite

- **În model, FLOW își planifică alertele cu rata de urmare adevărată.** La 5% anunță de cinci ori mai mulți oameni decât la 25% (până la câți au aplicația în zonă). Dacă FLOW ar presupune 25% și oamenii ar urma mai rar, ar anunța mai puțini decât aici; fiecare celulă e deci o margine de sus pentru rata ei.
- Adopția schimbă și senzorul „aplicație” (eșantionul e mai mic), așa că o parte din diferență poate veni și din estimarea mai slabă (nemăsurat separat).
- Celelalte ipoteze optimiste din studiu (senzori cu ~4% eroare, debite la plafon, fără grupuri, toți cunosc toate locurile) rămân cum sunt.
- Nemăsurat: aceeași analiză pe `main` (modelul din 8.12) și efectul pe coada de ieșire.

## Tabelele

### Persoane-minute în „Foarte aglomerat”, cu FLOW față de fără FLOW (media pe 5 rulări, între paranteze minim … maxim)

| Aplicația | Urmează | Festival și concert pe Promenadă | Seară fără festival | Weekend de festival rock | Seară cu headliner |
|---|---|---|---|---|---|
| 10% | 5% | −6,2% (−9,5 … −2,0) | −3,9% (−4,3 … −3,6) | −7,4% (−9,2 … −5,5) | −6,2% (−9,5 … −2,0) |
| 10% | 10% | −7,2% (−10,5 … −2,5) | −3,8% (−4,1 … −3,5) | −8,5% (−11,0 … −6,4) | −7,2% (−10,5 … −2,5) |
| 10% | 25% | −7,3% (−11,3 … −1,1) | −4,5% (−5,1 … −3,7) | −9,3% (−11,8 … −7,1) | −7,3% (−11,3 … −1,1) |
| 20% | 5% | −10,2% (−16,7 … −2,9) | −6,2% (−6,8 … −6,0) | −13,0% (−15,2 … −10,9) | −10,2% (−16,7 … −2,9) |
| 20% | 10% | −10,8% (−17,7 … −4,0) | −6,9% (−7,5 … −6,6) | −13,2% (−15,7 … −10,1) | −10,8% (−17,7 … −4,0) |
| 20% | 25% | −13,9% (−21,3 … −7,4) | −7,7% (−8,4 … −7,0) | −14,9% (−16,9 … −12,8) | −13,9% (−21,3 … −7,4) |
| 40% | 5% | −20,8% (−26,1 … −15,7) | −14,1% (−16,2 … −12,6) | −21,0% (−24,4 … −19,1) | −20,8% (−26,1 … −15,7) |
| 40% | 10% | −22,6% (−25,7 … −17,5) | −15,4% (−16,4 … −13,9) | −22,8% (−25,8 … −21,2) | −22,6% (−25,7 … −17,5) |
| 40% | 25% | −25,0% (−29,2 … −18,1) | −17,1% (−17,8 … −16,2) | −26,4% (−28,3 … −22,8) | −25,0% (−29,2 … −18,1) |

### Vânzări încasate, cu FLOW față de fără FLOW (media pe 5 rulări, între paranteze minim … maxim)

| Aplicația | Urmează | Festival și concert pe Promenadă | Seară fără festival | Weekend de festival rock | Seară cu headliner |
|---|---|---|---|---|---|
| 10% | 5% | +0,2% (+0,2 … +0,3) | +0,5% (+0,4 … +0,6) | +0,1% (+0,0 … +0,2) | +0,2% (+0,2 … +0,3) |
| 10% | 10% | +0,2% (+0,1 … +0,3) | +0,5% (+0,4 … +0,6) | +0,1% (+0,1 … +0,2) | +0,2% (+0,1 … +0,3) |
| 10% | 25% | +0,3% (+0,2 … +0,4) | +0,6% (+0,5 … +0,7) | +0,1% (+0,1 … +0,2) | +0,3% (+0,2 … +0,4) |
| 20% | 5% | +0,2% (+0,1 … +0,3) | +0,7% (+0,6 … +0,8) | +0,0% (−0,1 … +0,1) | +0,2% (+0,1 … +0,3) |
| 20% | 10% | +0,2% (+0,1 … +0,3) | +0,7% (+0,6 … +0,8) | +0,0% (−0,1 … +0,2) | +0,2% (+0,1 … +0,3) |
| 20% | 25% | +0,4% (+0,2 … +0,5) | +0,8% (+0,7 … +0,9) | +0,1% (−0,0 … +0,2) | +0,4% (+0,2 … +0,5) |
| 40% | 5% | −0,2% (−0,2 … −0,1) | +0,5% (+0,4 … +0,6) | −0,5% (−0,6 … −0,4) | −0,2% (−0,3 … −0,1) |
| 40% | 10% | −0,1% (−0,1 … +0,0) | +0,6% (+0,5 … +0,7) | −0,4% (−0,6 … −0,3) | −0,1% (−0,2 … −0,0) |
| 40% | 25% | +0,2% (+0,0 … +0,3) | +0,7% (+0,6 … +0,9) | −0,2% (−0,4 … −0,1) | +0,1% (−0,0 … +0,3) |

### Vânzări pierdute la coadă, cu FLOW față de fără FLOW (media pe 5 rulări, între paranteze minim … maxim)

| Aplicația | Urmează | Festival și concert pe Promenadă | Seară fără festival | Weekend de festival rock | Seară cu headliner |
|---|---|---|---|---|---|
| 10% | 5% | +12,9% (+9,3 … +15,9) | +6,3% (+5,6 … +7,1) | +9,9% (+8,1 … +11,2) | +12,9% (+9,3 … +15,9) |
| 10% | 10% | +13,1% (+9,4 … +15,8) | +6,6% (+6,5 … +6,8) | +10,2% (+8,8 … +11,8) | +13,1% (+9,4 … +15,8) |
| 10% | 25% | +13,5% (+10,6 … +15,1) | +6,4% (+5,9 … +6,6) | +10,5% (+8,9 … +11,7) | +13,5% (+10,6 … +15,1) |
| 20% | 5% | +35,5% (+32,1 … +38,4) | +15,5% (+14,7 … +16,2) | +26,9% (+24,9 … +28,3) | +35,5% (+32,1 … +38,4) |
| 20% | 10% | +36,1% (+32,6 … +39,7) | +15,4% (+14,6 … +16,1) | +27,2% (+24,7 … +28,5) | +36,1% (+32,6 … +39,7) |
| 20% | 25% | +36,2% (+34,1 … +37,5) | +15,6% (+15,3 … +16,0) | +28,9% (+27,5 … +31,5) | +36,2% (+34,1 … +37,5) |
| 40% | 5% | +88,8% (+85,8 … +97,4) | +33,6% (+32,9 … +34,4) | +72,3% (+70,3 … +73,8) | +88,8% (+85,8 … +97,4) |
| 40% | 10% | +89,0% (+83,9 … +95,3) | +33,3% (+32,7 … +33,7) | +73,2% (+71,0 … +77,2) | +89,0% (+83,9 … +95,3) |
| 40% | 25% | +88,6% (+76,9 … +104,7) | +32,5% (+31,9 … +33,4) | +70,4% (+68,3 … +73,8) | +88,6% (+76,9 … +104,7) |

### Drumuri făcute degeaba, cu FLOW față de fără FLOW (media pe 5 rulări, între paranteze minim … maxim)

| Aplicația | Urmează | Festival și concert pe Promenadă | Seară fără festival | Weekend de festival rock | Seară cu headliner |
|---|---|---|---|---|---|
| 10% | 5% | −19,4% (−20,2 … −18,5) | −17,0% (−17,4 … −16,4) | −17,8% (−18,5 … −17,0) | −19,4% (−20,2 … −18,5) |
| 10% | 10% | −19,5% (−20,2 … −18,6) | −17,1% (−17,8 … −16,7) | −18,1% (−18,7 … −17,3) | −19,5% (−20,2 … −18,6) |
| 10% | 25% | −20,3% (−20,9 … −19,5) | −18,2% (−18,7 … −17,7) | −18,6% (−19,2 … −17,9) | −20,3% (−20,9 … −19,5) |
| 20% | 5% | −36,2% (−37,1 … −35,3) | −32,6% (−32,8 … −32,5) | −32,3% (−33,2 … −31,6) | −36,2% (−37,1 … −35,3) |
| 20% | 10% | −36,6% (−37,6 … −35,6) | −33,2% (−33,3 … −33,2) | −32,7% (−33,3 … −32,1) | −36,6% (−37,6 … −35,6) |
| 20% | 25% | −37,8% (−38,8 … −36,8) | −34,9% (−35,0 … −34,7) | −33,9% (−35,2 … −33,0) | −37,8% (−38,8 … −36,8) |
| 40% | 5% | −64,2% (−64,6 … −63,4) | −55,2% (−55,5 … −55,0) | −58,0% (−58,4 … −57,7) | −64,2% (−64,6 … −63,4) |
| 40% | 10% | −64,9% (−65,5 … −64,3) | −55,9% (−56,0 … −55,8) | −58,4% (−58,9 … −58,1) | −64,9% (−65,5 … −64,3) |
| 40% | 25% | −66,3% (−66,9 … −65,6) | −58,0% (−58,2 … −57,5) | −60,1% (−61,0 … −59,3) | −66,3% (−66,9 … −65,6) |
