# FLOW v2: rezultate (simulare, 8.12.2026)

**Totul e SIMULAT**: model pe agenți, 100.000 de oameni pe seară, nu date NIBIRU. Cifrele sunt media pe 5 rulări cu hazard diferit, între paranteze minimul și maximul. Setări implicite: FLOW decide pe estimarea din senzori, 40% din public are aplicația, 25% urmează o sugestie, alerte pe prognoza la 15 minute, culoar de ieșire de 4 m pe poartă. Scenarii: **S1** festival (15 iulie), **S2** seară fără festival, **S3** weekend rock, **S4** seara cu headliner (o parte din public pleacă după concert; ipoteză).

## 1. Precizia estimării din senzori
- Eroarea medie a estimării pe zonă: **3,8 / 4,1 / 3,9 / 3,8%** (3,7–4,2).
- Adevărul e în intervalul de 95% în **91–94%** din timp: intervalul e puțin prea optimist.

## 2. Avansul alertelor
- Operatorul află cu **18,6 / 17,6 / 18,5 / 18,6 minute** (13,8–20,8) înainte ca o zonă să treacă de 85%. Regula veche avertiza cu 10,8 / 13,5 / 12,6 / 10,8.
- Alerte false pe zi: 4,2 / 3,8 / 3,4 / 4,2, cam cât la regula veche. Treceri fără alertă: 0,4 / 2 / 0,8 / 0,4, din 4 / 8,6 / 5 / 4.
- Banda „Următoarea oră” arată 95–100% din treceri cu 30–60 de minute înainte, dar doar 41–73% din zonele arătate trec de fapt: e o listă de „atenție”.

## 3. Timpul petrecut în zone „Foarte aglomerat” (minute-persoană)
- **−58,7 / −41,8 / −42,1 / −58,7%** față de aceeași seară fără FLOW (−64,2 … −39).
- FLOW nu scade de câte ori o zonă trece de 85% (+5 / −4 / +40 / +5%). Scade cât ține aglomerația și câți oameni prinde.

## 4. Coada la ieșire
| | S1 | S2 | S3 | S4, headliner |
|---|---|---|---|---|
| Vârful cozii, fără → cu FLOW | 2.834 (2.758–2.894) → 2.531 (2.463–2.572) | 1.507 (1.424–1.571) → 1.384 (1.369–1.418) | 2.583 (2.481–2.635) → 2.282 (2.135–2.345) | 1.423 (1.321–1.494) → 1.235 (1.159–1.287) |
| Așteptarea maximă, min | 8,6 (8,4–8,8) → 7,7 (7,5–7,8) | 4,6 (4,3–4,8) → 4,2 (4,2–4,3) | 7,9 (7,6–8,0) → 6,9 (6,5–7,1) | 4,3 (4,0–4,6) → 3,7 (3,5–3,9) |
| Minute-persoană la coadă | −13% | 0% | −10% | **−44%** |

- FLOW le arată celor cu aplicația poarta mai liberă. Coada cea mai mare e la închidere, iar aproape toți ies pe Poarta 2.
- Rezultatul depinde mult de capacitatea porților. Cu 2 m de culoar, în seara cu headliner, așteptarea scade de la 54,5 minute fără FLOW la 13,6 cu FLOW. Cu 8 m nu se face coadă.

## 5. Vânzările, în trei variante
| | Fără FLOW (lei, prima rulare) | FLOW cu reduceri | FLOW cu Jackpot |
|---|---|---|---|
| S1 | 11.289.233 | −1,1% (−1,3 … −1,0) | **−0,8%** (−0,9 … −0,7) |
| S2 | 12.921.379 | −1,8% (−2,0 … −1,5) | **−1,4%** (−1,7 … −1,2) |
| S3 | 11.656.639 | −1,2% (−1,3 … −1,1) | **−0,8%** (−0,9 … −0,7) |
| S4 | 11.174.820 | −1,2% (−1,3 … −1,0) | **−0,8%** (−0,9 … −0,7) |
| Vânzări pierdute la coadă | | +9,1 / +0,7 / +2,5 / +9,1% | +5,7 / −0,3 / 0 / +5,7% |
| Cost pe zi | | 120.000–154.000 lei din vânzările standurilor | ~96.000–100.000 lei de la sponsor |

- FLOW costă puțin la vânzări, pentru că oamenii merg mai mult spre zonele libere. Scopul e siguranța.
- Jackpot (premiu de la sponsor, preț întreg) pierde mai puțin decât reducerile **doar cu două ipoteze**: destule premii (20.000 pe zi; cu 2.000 se terminau până la 17:00 și Jackpot ieșea mai slab, −1,6%) și un Jackpot care atrage oamenii la stand cât o reducere de 15%. Dacă atrage doar pe jumătate, iese cam la fel ca reducerile la vânzări și mai slab la vânzările pierdute (+12,9% în S1).

## „De unde știți unde sunt oamenii?”
1. Porțile numără exact cine intră și cine iese, deci știm totalul din stațiune; Wi-Fi-ul, camerele din zonele mari, plățile cu brățara și cei care au aplicația ne spun cum se împart oamenii pe zone.
2. Combinăm sursele după cât de precisă e fiecare și le potrivim pe totalul de la porți; în simulare, estimarea greșește în medie cu ~4% pe zonă, iar FLOW ia toate deciziile pe estimare, nu pe adevărul modelului.
3. În prototip, din aplicație pleacă doar zona în care e omul, iar camerele și Wi-Fi-ul dau numere pe zonă; ce date se păstrează și cât timp e de stabilit cu organizatorii (brățara e nominală).

## Ce rămâne ipoteză și ce trebuie cerut organizatorilor
- **Ipoteze**:
  - preciziile senzorilor;
  - capacitățile zonelor, potrivite pe model;
  - adopția și rata de urmare;
  - cât atrag ofertele și Jackpot;
  - lățimea culoarelor de ieșire;
  - câți pleacă după concert;
  - programul orei de vârf din Arena.
- **De cerut organizatorilor**:
  - capacitatea autorizată a zonelor și a porților de ieșire;
  - biletele vândute pe concert;
  - plățile cashless agregate pe stand;
  - cum pleacă oamenii spre parcări și autobuz;
  - permisiunea scrisă pentru nume și hartă (Art. 9.1), inclusiv pentru cele 41 de construcții luate de pe harta oficială.

## Actualizare 9.12.2026: variantele A + B (implicite acum)

Secțiunile 3 și 5 de mai sus sunt cu setările de pe 8.12. Cu A (fără penalizare la „Aglomerat”) și B (sugestii din aceeași categorie), media pe 5 rulări:

| | S1 | S2 | S3 | S4, headliner |
|---|---|---|---|---|
| Vânzări încasate | +0,1% (−0,1 … +0,1) | +0,2% (+0,2 … +0,2) | −0,3% (−0,4 … −0,2) | 0,0% (−0,1 … +0,1) |
| Vânzări fără reducere | +1,4% | +1,1% | +0,9% | +1,3% |
| Tranzacții | +1,1% | +1,0% | +0,8% | +1,1% |
| Timp în „Foarte aglomerat” (minute-persoană) | −44% | −24% | −31% | −44% |
| Vânzări pierdute la coadă | +12% | +10% | +10% | +12% |
| Drumuri făcute degeaba | −40% | −57% | −38% | −40% |

- Compromisul: vânzările ajung la zero, iar FLOW reduce aglomerația ceva mai puțin (înainte −59 / −42 / −42 / −59%). Ambele variante se pot opri din Configurare.
- Punctul slab: vânzările pierdute la coadă cresc, pentru că oamenii sunt trimiși la standuri de mâncare mai mici.
