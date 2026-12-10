# FLOW v2: rezultate (simulare, refăcut pe 10.12.2026)

**Totul e SIMULAT**: model pe agenți, 100.000 de oameni pe seară, nu date NIBIRU. Cifrele sunt media pe 5 rulări cu hazard diferit, între paranteze minimul și maximul, dintr-o singură rulare completă din 10.12 seara (~2 min). Setări implicite: modelul cu realism și stiluri de decizie (`REALISM` și `STYLES` din `shared/world.ts`, vezi `design/realism-festivaluri.md`), FLOW cu variantele A + B din 9.12, FLOW decide pe estimarea din senzori, 40% din public are aplicația, 25% urmează o sugestie, alerte pe prognoza la 15 minute, culoar de ieșire de 4 m pe poartă. Scenarii: **S1** festival (15 iulie), **S2** seară fără festival, **S3** weekend rock, **S4** seara cu headliner (o parte din public pleacă după concert; ipoteză). Cifrele de pe 8.12 și 9.12 sunt la final.

**Cât de aproape de realitate e modelul:** `reports/Realismul simulării FLOW.md` (studiu cu surse). Pe scurt: structura fizică are sprijin în ghiduri și măsurători, dar debitele sunt la marginea optimistă, iar adopția, rata de urmare și precizia senzorilor nu au măsurători pe teren.

## 1. Precizia estimării din senzori
- Eroarea medie a estimării pe zonă: **3,6 / 3,7 / 3,5 / 3,6%** (3,4–3,8). E un rezultat al modelului: pe teren, cel mai bun senzor verificat în studiu are ~12%.
- Adevărul e în intervalul de 95% în **92–94%** din timp: intervalul e puțin prea optimist.

## 2. Avansul alertelor
- Operatorul află cu **17,1 / 16,9 / 18,3 / 17,1 minute** (11,3–21) înainte ca o zonă să treacă de 85%. Regula veche avertiza cu 15,4 / 12,2 / 13,9 / 15,4.
- Alerte false pe zi: 5,8 / 4 / 2,4 / 5,8, cam cât la regula veche (5 / 3 / 2,2 / 5). Treceri fără alertă: 1,8 / 0 / 1 / 1,8, din 6,2 / 7 / 7 / 6,2.
- Banda „Următoarea oră” arată 89–100% din treceri cu 30–60 de minute înainte, dar doar 49–63% din zonele arătate trec de fapt: e o listă de „atenție”.

## 3. Timpul petrecut în zone „Foarte aglomerat” (minute-persoană)
- **−25,0 / −17,1 / −26,4 / −25,0%** față de aceeași seară fără FLOW (−29,2 … −16,2).
- **Depinde mult de câți au aplicația** (`design/sensibilitate-flow.md`): cu 10–20% care au aplicația și 5–10% care urmează, doar −4…−13%.
- FLOW nu scade de câte ori o zonă trece de 85% (+23 / +17 / +14 / +23%). Scade cât ține aglomerația și câți oameni prinde.

## 4. Coada la ieșire
| | S1 | S2 | S3 | S4, headliner |
|---|---|---|---|---|
| Vârful cozii, fără → cu FLOW | 2.505 (2.414–2.543) → 2.363 (2.275–2.406) | 2.157 (2.084–2.207) → 1.818 (1.780–1.890) | 2.234 (2.194–2.265) → 2.187 (2.124–2.232) | 1.130 (1.029–1.178) → 1.197 (1.097–1.250) |
| Așteptarea maximă, min | 7,6 (7,4–7,8) → 7,2 (6,9–7,3) | 6,6 (6,4–6,7) → 5,5 (5,4–5,8) | 6,8 (6,7–6,9) → 6,7 (6,5–6,8) | 3,4 (3,1–3,6) → 3,6 (3,3–3,8) |
| Minute-persoană la coadă | −3% | −10% | −1% | **−40%** |

- FLOW le arată celor cu aplicația poarta mai liberă. Coada cea mai mare e la închidere, iar aproape toți ies pe Poarta 2.
- În seara cu headliner, FLOW scade timpul total la coadă cu 40%, dar vârful cozii crește puțin (+6%). „Mai stai” nu pornește în nicio rulare.
- Rezultatul depinde mult de capacitatea porților. Pe 8.12 (nerefăcut): cu 2 m de culoar, în seara cu headliner, așteptarea scădea de la 54,5 minute fără FLOW la 13,6 cu FLOW; cu 8 m nu se făcea coadă.
- Ieșirea se oprește la poartă: autobuzele (ultimul pe la 00:00) și trenurile nu sunt în model.

## 5. Vânzările, în trei variante
| | Fără FLOW (lei, prima rulare) | FLOW cu reduceri | FLOW cu Jackpot |
|---|---|---|---|
| S1 | 10.623.499 | +0,2% (0 … +0,3) | **+0,7%** (+0,5 … +0,8) |
| S2 | 12.018.002 | +0,7% (+0,6 … +0,9) | **+1,0%** (+0,9 … +1,2) |
| S3 | 10.979.799 | −0,2% (−0,4 … −0,1) | **+0,2%** (+0,1 … +0,3) |
| S4 | 10.506.432 | +0,1% (0 … +0,3) | **+0,6%** (+0,4 … +0,8) |
| Vânzări pierdute la coadă | | +88,6 / +32,5 / +70,4 / +88,6% | +80,9 / +30,9 / +68,1 / +80,9% |
| Cost pe zi | | 93.000–122.000 lei din vânzările standurilor | ~76.000–100.000 lei de la sponsor |

- Vânzările rămân pe loc: redirecționarea mută −0,7…+0,3 puncte, ofertele aduc +0,4…+0,5. La preț întreg, vânzările cresc cu +0,9…+1,5%, iar tranzacțiile cu +1,4…+2,0%.
- **Prețul e la coadă:** cu FLOW renunță la coadă cu +33…+89% mai mulți oameni, pentru că cei trimiși spre standuri libere le umplu. Baza e mică (~5.000 de renunțări în S1 fără FLOW), dar creșterea e mare.
- Jackpot (premiu de la sponsor, preț întreg) iese mai bine decât reducerile **doar cu două ipoteze**: destule premii (20.000 pe zi) și un Jackpot care atrage oamenii la stand cât o reducere de 15%. Pe 8.12 (nerefăcut): cu 2.000 de premii se terminau până la 17:00, iar cu jumătate din atracție Jackpot ieșea cam ca reducerile.

## „De unde știți unde sunt oamenii?”
1. Porțile numără exact cine intră și cine iese, deci știm totalul din stațiune; Wi-Fi-ul, camerele din zonele mari, plățile cu brățara și cei care au aplicația ne spun cum se împart oamenii pe zone.
2. Combinăm sursele după cât de precisă e fiecare și le potrivim pe totalul de la porți; în simulare, estimarea greșește în medie cu ~4% pe zonă, iar FLOW ia toate deciziile pe estimare, nu pe adevărul modelului.
3. În prototip, din aplicație pleacă doar zona în care e omul, iar camerele și Wi-Fi-ul dau numere pe zonă; ce date se păstrează și cât timp e de stabilit cu organizatorii (brățara e nominală).

## Ce rămâne ipoteză și ce trebuie cerut organizatorilor
- **Ipoteze**:
  - preciziile senzorilor;
  - capacitățile zonelor: din suprafața reală, dar cu densitățile pe tip de zonă și cu 70% suprafață utilă alese de noi;
  - adopția și rata de urmare;
  - benzile de intrare (20 pe poartă), toaletele, toleranțele la coadă și stilurile de decizie;
  - cât atrag ofertele și Jackpot;
  - lățimea culoarelor de ieșire;
  - câți pleacă după concert;
  - programul orei de vârf din Arena.
- **De cerut organizatorilor**:
  - intrările pe oră la porți (înlocuiesc cele mai multe ipoteze);
  - capacitatea autorizată a zonelor și a porților de ieșire;
  - biletele vândute pe concert;
  - plățile cashless agregate pe stand;
  - numărul și amplasarea toaletelor;
  - cum pleacă oamenii spre parcări și autobuz;
  - permisiunea scrisă pentru nume și hartă (Art. 9.1), inclusiv pentru cele 41 de construcții luate de pe harta oficială.

## Istoric: aceleași măsuri pe 8.12 și 9.12

| | 8.12 (modelul inițial) | 9.12 (FLOW cu A + B) | 10.12, doar `REALISM` | 10.12, `REALISM` + `STYLES` (acum) |
|---|---|---|---|---|
| Vânzări cu FLOW, S1 / S2 / S3 / S4 | −1,1 / −1,8 / −1,2 / −1,2% | +0,1 / +0,2 / −0,3 / 0,0% | +0,6 / +1,5 / +0,3 / +0,5% | +0,2 / +0,7 / −0,2 / +0,1% |
| Timp în „Foarte aglomerat” | −58,7 / −41,8 / −42,1 / −58,7% | −44 / −24 / −31 / −44% | −24,0 / −17,0 / −27,4 / −24,0% | −25,0 / −17,1 / −26,4 / −25,0% |
| Vânzări pierdute la coadă | +9,1 / +0,7 / +2,5 / +9,1% | +12 / +10 / +10 / +12% | +15…+24% (o rulare) | +88,6 / +32,5 / +70,4 / +88,6% |
| Lei de persoană, fără FLOW | 113,0 / 129,3 / 116,7 / 111,8 | la fel | 108,4 / 121,5 / 111,8 / 107,2 | 106,3 / 120,2 / 109,7 / 105,1 |

- „Vânzări pierdute la coadă” nu înseamnă același lucru peste tot: până la `REALISM`, cei peste plafonul standului într-un pas de 5 minute; cu `REALISM`, cei care văd coada și renunță.
- Pe 8.12: eroarea estimării 3,8 / 4,1 / 3,9 / 3,8%, avansul alertelor 18,6 / 17,6 / 18,5 / 18,6 minute, coada la ieșire −13 / 0 / −10 / −44%, Jackpot −0,8 / −1,4 / −0,8 / −0,8% la vânzări.
- Variantele A + B din 9.12 se pot opri din Configurare; comutatoarele `REALISM` și `STYLES` din `shared/world.ts` (cu ambele oprite, rezultatele sunt exact cele din 9.12).
