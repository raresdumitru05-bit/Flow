# P0-3, runda de reparații (8.12.2026, seara)

Aprobată de echipă („Da, fă-le”) după măsurarea alertelor la 20 de minute. **Variantele și criteriile de mai jos sunt scrise înainte de orice măsurare**, ca FLOW să nu fie potrivit pe rezultate. Toate variantele se raportează, și cele respinse.

**Punctul de plecare:** starea de după P0-3 (cifrele din CLAUDE.md, „Rezultatul simulării la setările implicite”). Setări implicite, 5 rulări cu aceleași seminții (2027–2031). Ziua de bază nu are voie să se schimbe (testul cu cele trei vânzări).

## Schimbările

- **R1. Măsura „treceri peste 85%”, doar în raport.** O trecere = zona ajunge pe adevăr la cel puțin 85% după cel puțin 30 de minute sub prag (aceeași definiție ca la avansul alertelor). Se numără în fiecare zi; raportul compară ziua fără FLOW cu cea cu FLOW. Nu schimbă nimic în model.
- **R2. Prognoza pe program ține cont de bilete și are o limită de sus.** Cât ține un eveniment cu bilet, atracția locului se înmulțește cu ponderea biletelor vândute (`ticketShare`). Ipoteză: organizatorii știu câte bilete s-au vândut, nu și cine le are. Prognoza nu trece de 110% din capacitate: în model, zona e „plină” la 110%. Nu schimbă FLOW, doar banda și măsurătoarea.
- **R3. Prag minim la alertă.** Alerta pornește doar dacă zona e deja la cel puțin 70% (după ce vede FLOW) și prognoza liniară la 20 de minute trece de 85%. Aceeași regulă și pentru alertele pe adevăr, din măsura preciziei.
- **R4. Dozarea ocolește zonele care se umplu.** O zonă poate primi sugestiile unei alerte doar dacă prognoza ei liniară la 20 de minute e sub 60% (sub „Aglomerat”).
- **R5. Fără standuri pline după o alertă.** Cine urmează sugestia unei alerte alege doar standuri care nu sunt pline. E regula pe care restul sugestiilor FLOW o au deja („fără standuri pline”, una dintre cele trei corecturi din CLAUDE.md); dozarea din P0-2 o ocolea.

## Criteriile

**R2:** banda rămâne pe program (decizia echipei) dacă, în media celor 3 scenarii, prognoza pe program nu e mai slabă decât cea liniară cu mai mult de 2 puncte la niciuna dintre: „treceri arătate cu 30–60 de minute înainte” și „zone arătate care chiar trec”. Altfel, propun banda pe prognoza liniară.

**R3, R4, R5** (schimbă FLOW) se măsoară fiecare singură, față de punctul de plecare. O schimbare se păstrează doar dacă, **în fiecare scenariu**:
- minute-persoană în „Foarte aglomerat” nu iese mai slab cu mai mult de 1 punct;
- vânzările pierdute la coadă nu cresc cu mai mult de 1 punct;
- vânzările încasate nu scad cu mai mult de 0,5 puncte;

și dacă își atinge scopul, în media celor 3 scenarii:
- R3: scad alertele false (măsurate pe ziua fără FLOW), iar avansul regulii rămâne de cel puțin 15 minute în fiecare scenariu;
- R4: scad trecerile peste 85% cu FLOW sau minute-persoană în „Foarte aglomerat”;
- R5: scad vânzările pierdute la coadă.

La final se măsoară împreună schimbările păstrate. Dacă împreună încalcă un criteriu, raportez și întreb echipa înainte să aleg.

## Rezultate (măsurate pe 8.12, după scrierea criteriilor)

Media pe 5 rulări, scenariile 1 / 2 / 3. Diferențele sunt cu FLOW față de fără FLOW. Ziua de bază a rămas neschimbată în toate variantele (11.289.233 / 12.921.379 / 11.656.639 lei).

| Varianta | Vânzări | Minute-persoană „Foarte aglomerat” | Vânzări pierdute | Treceri peste 85% | Alerte false (precizie) |
|---|---|---|---|---|---|
| Punctul de plecare | −1,1 / −1,8 / −1,2% | −56,4 / −42,1 / −42,8% | +11,4 / +5,3 / +5,4% | +5 / −6,7 / +40% | 10,8 / 15 / 9,4 |
| R3 (prag 70%) | −1,1 / −1,8 / −1,2% | −56,6 / −42,3 / −43,1% | +10,5 / +5,4 / +5,4% | +5 / −6,7 / +28% | 7,6 / 7 / 4,4 |
| R4 (ocolește zonele care se umplu) | −1,2 / −1,8 / −1,2% | −58,9 / −42,4 / −43,5% | +12,4 / +5,3 / +5,0% | +15 / −6,7 / +28% | 11,2 / 14,2 / 9,2 |
| R5 (fără standuri pline) | −1,1 / −1,8 / −1,2% | −59,0 / −41,8 / −42,7% | +9,9 / +0,9 / +2,2% | +5 / −4,4 / +40% | 9,4 / 15 / 9,6 |
| R3 + R4 + R5 (doar informativ) | −1,1 / −1,8 / −1,2% | −58,5 / −42,7 / −42,2% | +11,1 / +0,8 / +2,5% | +5 / −6,7 / +28% | 7 / 6,4 / 4,4 |
| R4 + R5 (doar informativ) | −1,1 / −1,8 / −1,2% | −57,1 / −41,7 / −43,7% | +10,8 / +1,0 / +2,2% | 0 / −6,7 / +40% | 10,6 / 15 / 9,8 |

**Păstrată: doar R5** (în cod din 8.12 seara; cifrele finale sunt rândul R5).

Notă despre criterii: în conversație am spus „o păstrăm doar dacă nu crește aglomerația”; criteriul scris aici, înainte de măsurare, permite 1 punct. După formularea din conversație, R5 n-ar fi trecut în scenariul 2 (−41,8% față de −42,1%). Se aplică cel scris.

**R1 (măsura).** Fără FLOW, o zonă trece de 85% de 4, 8,6 și 5 ori pe zi. **FLOW nu scade numărul trecerilor:** în scenariul 3 le crește (+28…40%), în celelalte le lasă cam la fel. Ce scade e cât țin și câți oameni prind: minute-persoană −42…−57%. Așa trebuie spus și juriului.

**R2 (prognoza pe program cu bilete) — păstrată; banda rămâne pe program.**
- Banda, pe program față de liniară: treceri arătate cu 30–60 de minute înainte 95 / 97,5 / 100% față de 75 / 70 / 76%; zone arătate care chiar trec 41 / 73 / 48% față de 30 / 65 / 39%; ora greșită cu ~8 / 5 / 6 minute față de ~6 / 6 / 7.
- Eroarea prognozei la 15 / 30 / 60 de minute: pe program ~11–12 / 18–19 / 33–35%, liniară ~12–14 / 22–25 / 44–47%. Înainte de R2, prognoza pe program era mai slabă la 60 de minute (47–53%).
- Prima versiune era greșită pentru că presupunea că la un concert cu bilet vine toată lumea căreia îi place; la Berărie prezicea de 10 ori capacitatea.

**R3 (prag 70%) — respinsă.** Scade alertele false pe ziua fără FLOW (6,6 / 6 / 6,8 → 5,4 / 4,6 / 4,6) și pe cele din precizie. Dar avansul coboară la 13,6 / 18,8 / 14,5 minute: sub 15 minute în scenariile 1 și 3, deci pică criteriul. Celelalte criterii le trecea.

**R4 (ocolește zonele care se umplu) — respinsă.** Aglomerația scade în toate scenariile (media −48,3% față de −47,1%), dar vânzările pierdute cresc în scenariul 1 cu 1,02 puncte (+12,45% față de +11,43%, socotit fără rotunjire), peste limita de 1 punct. Rotunjit, păruse exact 1 și o trecusem întâi ca păstrată; am corectat după ce am recalculat. Nici împreună cu R5 nu aduce ceva în plus față de R5 singură. Problema rămâne în regulă: dozarea poate trimite spre o zonă care urmează să se umple. Exemplul de la 21:45 (sugestii spre Central Stage chiar înainte de concert) nu mai apare după R5, pentru că alerta aceea nu mai mută pe nimeni.

**R5 (fără standuri pline) — păstrată.** Nu e exact ce am propus în conversație („locul liber socotit și după casele standurilor”): am făcut varianta mai simplă, pe stand, care aplică o regulă FLOW existentă.
- Vânzările pierdute scad: +9,9 / +0,9 / +2,2% față de +11,4 / +5,3 / +5,4%. Vânzările încasate nu se schimbă.
- Costul: se mută mai puțini oameni. Dintre cei care acceptă sugestia pleacă de fapt ~3.300 / 12.600 / 3.300 pe zi, față de ~4.300 / 12.400 / 5.800; dacă toate standurile din zona primită sunt pline, omul rămâne pe loc. Vânzările din sugestii scad la ~29.000 / 12.600 / 31.600 de lei pe zi (față de ~37.000 / 38.000 / 46.000).
- Aglomerația: −59,0 / −41,8 / −42,7%, adică mai bine în scenariul 1 și cu 0,3 și 0,01 puncte mai slab în 2 și 3 (sub toleranța de 1 punct).

**Găsit pe drum, nereparat:** multe alerte nu mută pe nimeni (în prima rulare, 12 din 22, 11 din 41 și 15 din 26 în zilele 4–6), dar pornesc pauza de 45 de minute a zonei. Exemplu: alerta Berăriei de la 21:20, în ziua 4, nu a mutat pe nimeni, iar următoarea a venit abia la 22:10, după ce zona trecuse de 85% (22:05). E o cauză probabilă pentru care alertele mai devreme nu au scăzut aglomerația. O schimbare (de exemplu, o alertă fără nimic de mutat să nu pornească pauza) cere criterii noi.

**Tot găsit pe drum, nefolosit:** alertele pe prognoza pe program (după R2) ar avea avans 19,2 / 17,8 / 20,1 minute cu 5 / 4,6 / 5,8 alerte false pe zi, față de liniară: 18,6 / 20,8 / 21,4 minute și 6,6 / 6 / 6,8. Regula de alertă a fost aleasă de echipă (liniară), iar varianta nu a fost scrisă dinainte, deci nu o schimb fără decizie și criterii noi.

## După rundă: alertele la 15 minute în loc de 20 (8.12, seara)

**Decizia echipei** („Da, pe 15”), luată după ce a văzut măsurătoarea; nu e un criteriu scris dinainte. Motivul: alertele false erau ce deranja; aglomerația era deja bună, iar vânzările totale nu sunt scopul acum. Am verificat alegerea pe un set nou de 5 rulări, cu alt hazard (seed 2032–2036), care nu fusese folosit înainte.

Media pe cele trei scenarii, cu R5 în ambele:

| Alerta se uită înainte | Alerte false pe zi (ziua fără FLOW) | Avans | Treceri ratate pe zi | Alerte false în precizie |
|---|---|---|---|---|
| 20 min, setul obișnuit | 6,6 / 6 / 6,8 | 18,6 / 20,8 / 21,4 min | 0,8 / 2,8 / 0,8 | 9,4 / 15 / 9,6 |
| 17 min, setul obișnuit | 5,2 / 4,6 / 5 | 19,2 / 19,3 / 19,6 min | 0,6 / 2,2 / 0,4 | 8,6 / 9,8 / 8,2 |
| **15 min, setul obișnuit** | **4,2 / 3,8 / 3,4** | **18,6 / 17,6 / 18,5 min** | **0,4 / 2 / 0,8** | **7,4 / 8,6 / 4,2** |
| 20 min, set nou | 6,2 / 6,4 / 6,2 | 20,9 / 22,6 / 19,5 min | 0,6 / 3,8 / 0,6 | 9 / 15,4 / 7,8 |
| 15 min, set nou | 4 / 4 / 3 | 18,4 / 19,6 / 17,2 min | 0,2 / 1,8 / 0,6 | 6,2 / 9,8 / 4 |

- Aglomerația (minute-persoană) și vânzările pierdute ies la fel, în limita a 1–2 puncte, pe ambele seturi.
- Notificările trimise în alerte după care zona n-a trecut de 85% în 30 de minute: pe setul obișnuit scad cu 71 / 49 / 18%; pe setul nou −25 / −6 / +6%. Nu e un câștig sigur.
- De ce ajută: la 20 de minute, unele alerte veneau prea devreme (cu 35–50 de minute înainte). Se numărau false, iar pauza de 45 de minute o bloca pe următoarea, deci trecerea ieșea și „ratată”.
- Am încercat și pragul de 70% la 17 și 20 de minute (doar informativ, pe setul obișnuit): avansul coboară la 14–19 minute, fără câștig clar față de 15 minute fără prag.

## R6: alerta fără nimic de mutat se retrage (8.12, noaptea)

Cerută de echipă („Da, repară-le”). **Varianta și criteriile de mai jos sunt scrise înainte de măsurare.**

**Problema.** Alerta pornește când prognoza trece de 85%, iar operatorul o aprobă după 5 minute. Dacă între timp prognoza a coborât sub țintă, planul nu mai mută pe nimeni, dar alerta rămâne „activă” 30 de minute și zona nu mai poate primi alta 45 de minute. În prima rulare, 8 din 15, 10 din 33 și 9 din 21 de alerte (zilele 4–6) sunt așa.

**R6.** Dacă la aprobare nu mai e nimic de mutat (și „acum”, și prognoza sunt sub țintă), alerta se retrage: nu se publică, nu rămâne activă și nu pornește pauza. Zona poate primi altă alertă de la pasul următor. Alertele retrase se numără separat. Alertele care au de mutat, dar nu pot (nimeni cu aplicația sau niciun loc liber), rămân cum sunt. Aceeași regulă pentru alertele pe adevăr, din măsura preciziei.

**Criterii**, față de starea de acum, pe media a 5 rulări cu setările implicite, socotit fără rotunjire. R6 se păstrează doar dacă, în fiecare din cele 4 scenarii:
- minute-persoană în „Foarte aglomerat” nu iese mai slab cu mai mult de 1 punct;
- vânzările pierdute la coadă nu cresc cu mai mult de 1 punct;
- vânzările încasate nu scad cu mai mult de 0,5 puncte;
- alertele false din precizie nu cresc cu mai mult de 1 pe zi;
- ce are operatorul de aprobat (alerte publicate plus retrase) nu crește cu mai mult de 50%;

și dacă își atinge scopul: în media celor 4 scenarii, minute-persoană în „Foarte aglomerat” scad.

Dacă R6 se păstrează, aceeași regulă intră și în măsurarea avansului (`scoreForecasts`), iar cifrele din rezumat se refac.

### Rezultat R6: respinsă (măsurat după scrierea criteriilor)

Media pe 5 rulări, scenariile 1 / 2 / 3 / 4, fără rotunjire. Ziua de bază a rămas neschimbată.

| | Acum | Cu R6 |
|---|---|---|
| Minute-persoană „Foarte aglomerat” | −58,75 / −41,82 / −42,10 / −58,75% | −57,59 / −42,28 / −41,20 / −57,59% |
| Vânzări pierdute la coadă | +9,08 / +0,72 / +2,50 / +9,06% | +8,93 / +1,33 / +2,67 / +8,94% |
| Vânzări încasate | −1,13 / −1,80 / −1,21 / −1,16% | −1,14 / −1,73 / −1,21 / −1,17% |
| Alerte false în precizie, pe zi | 7,4 / 8,6 / 4,2 / 7,4 | 3,6 / 9,8 / 3,4 / 3,6 |
| De aprobat de operator, pe zi | 16,2 / 34,6 / 20,2 / 16,2 | 23,0 / 40,4 / 23,6 / 23,0 (din care retrase 13,2 / 13,4 / 7,6 / 13,2) |

- **Pică trei criterii:** aglomerația iese mai slab cu 1,16 puncte în scenariile 1 și 4 (limita: 1); alertele false cresc cu 1,2 pe zi în scenariul 2 (limita: 1); scopul nu e atins (media aglomerației: −49,67% față de −50,36% acum).
- Trecea: vânzările, vânzările pierdute și încărcarea operatorului (+17…+42%, sub 50%).
- **Concluzia:** presupunerea că pauza de 45 de minute de după o alertă fără nimic de mutat împiedică FLOW să reducă aglomerația nu s-a confirmat. Mai mulți oameni au fost anunțați (au acceptat sugestia ~4.300 / 14.600 / 8.100 pe zi, față de ~3.100 / 12.500 / 7.100), fără câștig la aglomerație. Codul R6 a fost scos.

Tot atunci, reparat (doar afișare): textul planului nu mai arată zone cu „0%” (o zonă cu foarte puțin loc primea sub 0,5% din sugestii).
