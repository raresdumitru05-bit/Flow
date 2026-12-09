# Harta reală NIBIRU: ce am găsit și cum am reface-o (8.12.2026)

**Scopul.** Simularea să ruleze pe NIBIRU așa cum e de fapt, nu pe harta pe care am desenat-o din ochi.

**Stare (8.12, seara):**
- Harta pe date reale e legată în aplicație: desen, aleile pentru drumuri, punctele de ajutor, hexagoanele pe conturul real. Vezi „Unde suntem” în CLAUDE.md.
- **Zonele simulării și capacitățile lor sunt încă cele vechi**, iar ziua de bază e neschimbată.
- Capacitățile din suprafața reală, din tabelul de mai jos, așteaptă decizia echipei.

## 1. Ce există

### OpenStreetMap (date libere, licență ODbL: se pot folosi cu mențiunea sursei)

- **Incinta „Nibiru”**, cu numele alternativ „Beach Please”: **20,5 ha**, 711 m pe direcția est–vest și 584 m pe nord–sud.
  - Are eticheta „internet_access=wlan”, adică are Wi-Fi.
  - Se potrivește cu cele 22 ha raportate pentru Beach, Please! 2026.
- **Două intrări: „General Access Faleza” și „General Access Parcare”.**
- **Înăuntru:** 19 alei pietonale pavate și iluminate (3,8 km), 25 de zone verzi (11,3 ha) și 3 zone cu iarbă (1,5 ha).
- **Lângă incintă:** campingul Beach Please (3,3 ha).
- **Lipsesc:** scenele, standurile și barurile.

### Harta digitală oficială de pe nibiru.net

E desenată de OMNIS peste OpenStreetMap și e inclusă în codul public al paginii nibiru.net/harta. Am citit-o în browser pe 8.12, doar ca să măsor.

- **750 de elemente, cu coordonate GPS reale:**
  - 243 de clădiri și standuri, 200 dintre ele cu nume;
  - 159 de suprafețe;
  - copaci și alte obiecte 3D.
- **Suprafețe măsurate:**

  | Ce | Suprafața reală | Pe harta noastră |
  |---|---|---|
  | Nibiru Arena (incinta) | 13.431 m² | 8.496 m² |
  | Beer Garden | 2.986 m² | 1.934 m² („Berăria”) |
  | Hype Play | 4.041 m² (site-ul spune 3.500) | 7.383 m² |
  | Center Stage (doar scena) | 852 m²; publicul stă în piațeta din față | — |
  | Scena 01 (cu 3 backstage-uri, lângă Beer Garden) și Scena 02 (lângă Arena) | 1.299 m² Scena 02 | nu există la noi |
  | Alei / piațete / terase / beton / iarbă | 6,8 / 3,6 / 0,8 / 2,4 / 11,2 ha | zonele noastre adunate: ~12 ha |
  | Parcări / camping / stația de autobuz | 4,5 + 4,3 / 3,3 / 1,5 ha | nu există la noi |

- **Așezare** (metri față de centrul incintei; x spre est, y spre nord):
  - **Poarta Acces 1** e la nord-vest (−79, 224), lângă Beer Garden, Scena 01 și drumul spre parcări și stația de autobuz.
  - **Poarta Acces 2** e la sud-est (148, −165).
  - **Arena** e în centru-sud (−19, −77), cu Scena 02 lângă ea.
  - **Center Stage** e la est (246, 82), iar Help Desk tot la est (229, −8).
  - **2 puncte medicale:** cortul medical la nord-vest și „Medical” la sud-est.
  - **2 blocuri de toalete.**
  - **16 puncte de top-up** pentru cardul NIBIRU: așadar plățile cashless există.
- **Scara hărții noastre e aproape bună.** Conturul nostru are ~18,7 ha la 0,5 m pe unitate, iar în realitate are 20,5 ha. Greșite sunt mărimea și locul zonelor din interior.

## 2. Problema de drepturi

Harta oficială e a NIBIRU și a OMNIS, nu e o hartă liberă. Faptul că e în codul public al paginii nu înseamnă că o putem copia în aplicație. În plus, notițele voastre spun că Art. 9.1 interzice harta NIBIRU fără permisiune scrisă.

- **Fără permisiune:** folosim OpenStreetMap (conturul, aleile, porțile), cu mențiunea sursei. Din harta oficială luăm doar fapte măsurate (suprafețe, poziții aproximative ale zonelor), ca să calibrăm desenul nostru.
- **Cu permisiune scrisă de la organizatori** (HACKSTAGE e organizat de firma lui Selly): putem folosi direct harta digitală, cu fiecare stand la locul lui. Rezultatul ar fi cel mai apropiat de realitate.

## 3. Cum am refăcut harta (pașii 1–6 făcuți pe 8.12; pasul 7, recalibrarea, așteaptă decizia)

1. **Coordonate reale.** Harta trece pe metri reali, aliniată pe conturul OpenStreetMap; scara nu mai e ghicită.
2. **Zonele simulării.** Cele 14 zone devin poligoane pe suprafețele reale. Capacitatea fiecăreia = suprafața × densitatea (nivelul 2 din `propunere-date-realiste.md`).
3. **Locurile.**
   - Cu permisiune: fiecare stand la poziția lui.
   - Fără permisiune: rămân pozițiile citite de pe harta-imagine, mutate în zona corectă.
4. **Porțile, autobuzul și parcările.** Doar două porți reale, cu stația de autobuz și parcările spre nord-vest. Asta pregătește valul de ieșire (P1-1).
5. **Aleile și punctele de ajutor.** Aleile din OpenStreetMap; toaletele, punctele medicale și Help Desk la locurile reale.
6. **Desenul 2.5D.** Se reface pe geometria reală. E o schimbare vizuală mare, deci întâi o schiță separată, ca la harta de acum.
7. **Recalibrare.** Ziua de bază se schimbă, deci se aplică varianta aleasă din `propunere-date-realiste.md` (set nou sau înlocuire).

**Efort:** cam o zi de lucru pentru pașii 1–5, plus schița și desenul (pasul 6). Concursul e în 4 zile, iar P0-3 și propunerea de date realiste așteaptă și ele.

## 3b. Rezultat: alinierea pe OSM (8.12, varianta aprobată „Încep cu OSM”)

Schița: `design/schite/harta-reala-nibiru.html`.

**Harta noastră e fidelă realității.**
- **Cum am aliniat-o:** 85 de locuri le-am potrivit cu poziția lor reală (măsurată pe harta oficială) printr-o singură transformare.
- **Rezultatul:**
  - scara reală e 0,503 m pe unitate (noi presupusesem 0,5);
  - harta e rotită cu −19,5° față de nord;
  - **eroarea mediană a pozițiilor e de 6 m** (media 13 m).
- **Excepții:** două nume dublate, „American Ice Cream” și „Red Bull”, care pe harta oficială sunt în alte locuri.
- **Concluzie:** desenul 2.5D și pozițiile locurilor pot rămâne cum sunt. **Greșite sunt doar granițele zonelor:** dreptunghiurile acoperă ~12 din cele 20,5 ha.

**Capacități din suprafața reală.**
- **Metoda:** fiecare punct al incintei OSM e dat zonei celei mai apropiate. Suprafața pe tipuri vine din harta oficială.
- **Densități (ipoteze):**
  - Arena și piațeta din fața Center Stage: 2 oameni/m²;
  - alei, piațete, terase, beton, nisip: 1/m²;
  - iarbă și suprafețe nemarcate: 0,5/m²;
  - Beer Garden: 1.500 de locuri;
  - Hype Play și magazinul Lidl: 0,5/m² din clădire.

| Zonă | Suprafața dată zonei | Acum | Propus |
|---|---|---|---|
| Acces NV | 3.636 m² | 2.500 | 3.000 |
| Berăria / Beer Garden | 5.994 m² | 3.000 | 3.800 |
| Parc de distracții | 9.243 m² | 4.500 | 6.600 |
| Food nord | 9.252 m² | 8.000 | 7.600 |
| Sport și parteneri | 11.124 m² | 9.000 | 7.600 |
| Central Stage | 11.304 m² | 10.000 | 13.800 |
| Food & Fashion | 12.006 m² | 17.000 | 10.300 |
| Lidl | 3.663 m² | 1.500 | 2.600 |
| Planete (vestul incintei) | 79.200 m² | 14.000 | 39.700 |
| Piațeta | 13.068 m² | 8.000 | 8.800 |
| Promenada | 14.553 m² | 9.500 | 10.400 |
| Arena (13.122 m² în interior) | 17.496 m² | 26.000 | 28.700 |
| Hype Play | 10.260 m² | 4.000 | 6.800 |
| Acces SE | 5.985 m² | 2.500 | 4.000 |
| **Total** | **204.489 m²** | **119.500** | **153.700** |

**Ce nu știm:** vestul incintei (zona Planete) are 4 ha de iarbă și 2,7 ha nemarcate pe harta oficială. Pe latura de sud, conturul OSM are câteva „degete” înguste. Le-am socotit la jumătate de densitate.

## 4. Ce ne trebuie de la organizatori (pentru o zi de Beach, Please!)

1. Permisiunea de a folosi harta digitală NIBIRU în prototip (și reconfirmarea pentru Art. 9.1).
2. **Unde sunt scenele Beach, Please! 2027.** Scena principală nu încape în Arena: 13.400 m² nu țin 155.000 de oameni, nici măcar o parte din ei.
3. Capacitatea autorizată a zonelor și programul pe ore al unei zile de festival.
4. Dacă se numără și ieșirile, nu doar intrările; câți utilizatori activi are aplicația; dacă datele cashless pe stand pot fi folosite agregat.
