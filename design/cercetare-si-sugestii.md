# FLOW: ce spune cercetarea și ce propun să schimbăm (7.12.2026)

Completează `Desktop/Hackstage_AI/01_cercetare/crowd-control-festivaluri.md` (Roskilde, Glastonbury, Tomorrowland, pragurile lui Still), fără să-l repete. Răspunde și la patru dintre întrebările rămase deschise în `surse.md`.

**Cât de solidă e fiecare sursă:**
- **citite printr-un instrument care extrage textul paginii:** S1, S2, S3, S4. Tabelul pe mesaje din S1 și graficele din S2 nu au fost extrase, iar o parte din al doilea articol S4 a venit ca rezumat.
- **citite direct:** paginile despre grafice din ghidul de design instalat (S14); la hărți, notificări, mișcare și feedback am citit doar regulile principale.
- **doar rezumatul din căutare:** restul. Confirmați-le înainte să intre în pitch.

Nu am folosit YouTube.

**Întrebările deschise din `surse.md`:**

| Întrebare | Răspuns |
| --- | --- |
| Cât de des urmează oamenii o recomandare? | Parțial: S1 (intenții declarate) și S2 (câți trebuie să urmeze). **Nu am găsit niciun studiu de teren** cu rata reală într-o aplicație. Un test din Amsterdam cu sfaturi de traseu pe telefon a găsit că oamenii le urmează mai rar și rămân la obiceiuri (S16). |
| Ce date au organizatorii fără senzori? | Parțial: scanări la intrare, case de marcat, numărători manuale (S4, S10). |
| Cum informează festivalurile participanții despre cozi? | Slab: o singură căutare nu a găsit nicio aplicație de festival care să arate publicului o hartă vie a aglomerației. `solutii-existente.md` rămâne de completat. |
| Ghiduri de densitate | Parțial: Fruin și Weidmann (S8), pe lângă Still din notițele voastre. |
| GDPR pentru localizare | Parțial (S11). |
| Cum măsoară sponsorii activările? | Necercetat. |

## 1. Ce am aflat

### Cum reacționează oamenii la o recomandare

| Constatare | Sursa | Ce înseamnă pentru FLOW |
| --- | --- | --- |
| Fără recomandare, 49–51% aleg drumul scurt și 22% pe cel lung. Cu recomandare în aplicație, drumul scurt scade la 32–35%, iar pentru unele mesaje până la un om din patru. | S1: sondaj cu 1.365 de oameni (921 de suporteri, 444 de studenți și profesori) | Arată cât mută un mesaj alegerea celor care l-au văzut, ca intenție declarată. Nu spune câți au aplicația: autorii consideră improbabil ca toată lumea să poată fi atinsă. Susține M6, nu valoarea de 40% a adopției, care rămâne o alegere a noastră. |
| Singurul element care a ajutat de fiecare dată este **informația de aglomerație în timp real**, pe o hartă simplă, cu culori. Vederea de sus și apelul la „spiritul de echipă” au ajutat puțin și doar uneori. Toate trei la un loc nu au ajutat mai mult. | S1 | Cardul de recomandare trebuie să arate motivul (zona ta e la X%, alternativa la Y%). Mesaj scurt, fără elemente în plus. |
| Ajunge ca **aproximativ 1 din 5 oameni** să urmeze recomandarea ca să dispară blocajul, dacă recomandarea ține cont de densitatea curentă. | S2: simulare Vadere pe trei coridoare | FLOW nu trebuie să convingă pe toată lumea. Trebuie să convingă destui. |
| **Conformarea totală nu e optimă:** timpul median de parcurs a fost ~100 s când toți ascultă, față de ~60 s când ascultă 20–60%. | S2 | De verificat la noi cu M1: singura rulare cu adopție 80% a schimbat și reducerea, deci nu e o comparație curată. |
| Informația întârziată sau dată tuturor la fel produce supra-reacție: toți se mută pe aceeași alternativă și apar oscilații. Remedii citate: informație mediată în timp, dată doar unei părți din oameni, legată de densitate. | S5 | Exact defectul primei noastre versiuni. Dozarea trebuie păstrată și întărită. |

Limite: S1 și S2 sunt pe o stație de metrou și pe coridoare drepte. Autorii spun că cifrele nu se generalizează, doar direcția.

### Psihologia mulțimii

- **„Panica în masă” este în mare parte un mit.** În urgențe, oamenii cooperează, pentru că se simt parte din același grup. Cele patru principii citate: înțelege identitatea mulțimii, ajut-o să-și atingă scopul, comunică, nu trata pe toată lumea la fel (S6). Sursele sunt în mare parte ale grupului de cercetare care susține teoria.
- **Aglomerația resimțită nu este densitatea.** La festivaluri depinde mai mult de context decât de numărul de oameni, iar uneori prezența altora este o parte bună a experienței (S7).
- **Nu am găsit niciun studiu** care să arate că oamenii pleacă mai devreme sau cheltuie mai puțin din cauza aglomerației. Dacă punem asta în simulare, este o ipoteză a noastră.

### Psihologia cozii (Maister, 1985)

Satisfacția = ce percepi minus ce așteptai. Opt reguli (S3):

1. Timpul ocupat pare mai scurt decât cel neocupat.
2. Oamenii vor să simtă că au început.
3. Anxietatea lungește așteptarea.
4. Așteptarea cu durată necunoscută pare mai lungă decât una cunoscută.
5. Așteptarea neexplicată pare mai lungă decât una explicată.
6. Așteptarea nedreaptă pare mai lungă decât una echitabilă.
7. Cu cât serviciul e mai valoros, cu atât omul așteaptă mai mult.
8. Singur aștepți mai greu decât în grup.

### Densitate, flux, siguranță

- **Nivelurile de serviciu ale lui Fruin** (A–F) leagă spațiul pe persoană de fluxul pe metru de lățime. **Diagrama lui Weidmann** arată cum scade viteza de mers cu densitatea: 1,34 m/s liber, densitate maximă 5,4 persoane/m² (S8). În S2, 2 persoane/m² înseamnă nivelul E și 0,65 m/s.
- **DIM-ICE (Keith Still):** riscul se analizează pe Design, Informare, Management, în trei faze: intrare, circulație, ieșire (S9). Simularea noastră acoperă doar circulația.
- **Amsterdam (SAIL):** numărătoare cu camere, Wi-Fi și GPS, combinate. Camerele numără exact, dar nu dau trasee; Wi-Fi-ul prinde puține dispozitive (S10).
- **Date personale:** localizarea insuficient agregată nu este anonimă, iar urmărirea prin Wi-Fi este considerată dată personală (S11).

### Panoul operatorului

- **Câte alerte poate duce un om:** în medie ~6 pe oră e acceptabil, ~12 pe oră e maximul; peste 10 în 10 minute este „inundație”. O alertă cere cam un minut (S12, standarde din industria de proces).
- **Culoare doar pentru anormal:** fundal neutru, culoarea rezervată situațiilor care cer atenție, iar alarma codată redundant prin formă, culoare și text (S13).
- **Ce pun alții pe panou** (S4, blog de furnizor, fără dovezi): intrări scanate, timpi la cozi, incidente medicale și de securitate, vânzări la case, apă; praguri cu răspuns pregătit dinainte; redarea zilei la debrief.

### Oferte

- Efectele măsurate în teren sunt mici: o reducere de 20% a adus ~2 puncte procentuale de vânzări în plus la cinematografe; notificarea push a crescut folosirea cupoanelor cu 6% (S15).
- Un studiu în metrou a găsit că oamenii răspund mai bine la reclame pe telefon când e aglomerat (S15).
- Efectul de +0,8% din simularea noastră este în același ordin de mărime, dar contextele diferă.

## 2. Sugestii

Ordonate după cât aduc față de cât costă. „Mic” înseamnă ore, „mare” înseamnă o zi sau mai mult.

### Aplicația utilizatorului

| # | Ce | De ce | Efort |
| --- | --- | --- | --- |
| U1 | **Făcut pe 7.12.** **Motivul la vedere în cardul de recomandare:** „Central Stage 104% → Parc 43%, 3 min”, cu ora ultimei actualizări. | S1: informația de aglomerație este singurul element care a ajutat constant. Regula 5 a lui Maister. | mic |
| U2 | **Făcut pe 8.12** (P1-2, doar afișare, în telefonul din HUD, zilele cu FLOW). **Timp estimat de așteptare la standuri** și „cel mai rapid loc pentru mâncare acum”. | Maister 3 și 4. | mediu |
| U3 | **Coadă virtuală / comandă cu ridicare:** intri în rând din aplicație și vii când e gata. | Maister 1 și 2. Mută așteptarea în afara cozii fizice. | mare |
| U4 | **Program personal cu „pleacă acum”:** îți marchezi artiștii, iar aplicația îți spune când să pornești, ținând cont de aglomerație. | Dă un motiv de a deschide aplicația înainte de problemă. | mediu |
| U5 | **Făcut pe 8.12** (P1-3, Jackpot: premiu de la sponsor la preț întreg; bate reducerile doar cu ~20.000 de premii pe zi și dacă atrage la fel ca o reducere). **Oferte fără reducere:** produs bonus, prioritate la coadă, puncte. | În ziua de festival, ofertele au adus ~250.000 lei în vânzări, din care reducerile au consumat ~155.000 (circa 60%). | mic |
| U6 | **Notificări pe categorii:** siguranța pornită implicit, ofertele doar cu acord separat, niciodată marcate ca urgente. | S14 (ghidul de design). | mic |
| U7 | **„Ce știm despre tine”:** un ecran scurt: doar zona, nimic păstrat pe persoană. | S11 și regula 9.5 din regulament. | mic |
| U8 | **Funcționare fără semnal:** harta și programul rămân pe telefon. | Recomandare de furnizor (S4), fără măsurători: rețeaua mobilă e nesigură la evenimente mari. | mediu |
| U9 | **Făcut pe 8.12** (P2, cardul „Ne întâlnim?” în telefonul din HUD și în `/p`; zona prietenului e aleasă de mână). **Punct de întâlnire cu prietenii** într-o zonă liberă. | Maister 8; grupurile nu se despart. | mediu |

### Panoul operatorului

| # | Ce | De ce | Efort |
| --- | --- | --- | --- |
| O1 | **Făcut pe 7.12.** **Zonele libere în gri, culoare doar pe „Aglomerat” și „Foarte aglomerat”.** | S13. Acum harta e plină de verde și problema nu sare în ochi. | mic |
| O2 | **Alerte cu prioritate, grupate pe zonă, și „alerte pe oră” în raport.** | S12. **Făcut pe 7.12.** Media e mică (1,3–3 pe oră), dar ora de vârf are 6, 11 și 7 alerte în zilele 4, 5 și 6. Ziua 5 ajunge aproape de maximul de 12. | mic |
| O3 | **Trei răspunsuri pregătite la fiecare alertă:** trimite alternativa, marchează zona închisă temporar, cheamă echipa. | S4; ideea 2 din notițele voastre. | mediu |
| O4 | **Făcut pe 8.12** (P0-2: ținta sub 85%, 25% presupuși să urmeze, plafon la cei cu aplicația din zonă; ținta e atinsă în 22–39% din alertele cu ceva de mutat, iar aglomerația scade mai puțin decât cu penalizarea pentru toți în scenariile 2 și 3). **Câți oameni anunțăm:** operatorul vede câți trebuie redirecționați (de exemplu „~1.200”), iar FLOW trimite sugestia doar atâtora. Starea zonelor rămâne vizibilă tuturor; se dozează doar sugestia. | S2 și S5: destui, nu toți. | mediu |
| O5 | **Făcut pe 8.12** (P1-1, cardul „Ieșirea” la Operator; valul există doar în seara cu headliner, zilele 7–8). **Fazele serii:** intrare, circulație, ieșire, cu valul de după concert vizibil dinainte. | S9. | mare |
| O6 | **Jurnal de incidente și redarea zilei** la debrief. | S4; redarea există deja în Simulare. | mic |
| O7 | **Făcut pe 8.12** (P0-1: senzori simulați, estimare cu interval pe zonă, panoul „Surse de date”). **Sursa datelor la vedere:** ce vine din scanări, din case, din camere și cât de vechi este. | S10. Întrebarea juriului despre aplicabilitate. | mic |

### Simularea

| # | Ce | De ce | Efort |
| --- | --- | --- | --- |
| M1 | **Făcut pe 7.12.** **Mai multe rulări cu semințe diferite**, cu medie și interval în raport. | Acum raportăm o singură rulare; nu știm cât din ±1% e hazard. | mic |
| M2 | **Făcut pe 7.12 ca setare, oprită implicit.** Măsurat cu marja 10: schimbările de stare scad de la 57/106/59 la 41/54/45 pe zi, dar vânzările scad cu încă ~0,5 puncte și vânzările pierdute cresc. Alternativele erau deja diferite de la om la om în model. **Praguri cu histerezis** (devine „Aglomerat” la 60%, revine la „Liber” la 50%) și alternative diferite pentru oameni diferiți. | S5: evită oscilațiile. | mic |
| M3 | **Făcut pe 8.12 doar ca afișare** (P2: coloana „Oameni/m²” la Operator, pe suprafața reală din OpenStreetMap; deciziile rămân pe procente, deci baza nu s-a schimbat). **Densitate în persoane/m²** cu nivelurile lui Fruin, în loc de procent dintr-o capacitate aleasă de noi. | S8; ideea 1 din notițele voastre. Cere suprafața fiecărei zone. | mediu |
| M4 | **Cozi reale la standuri:** lungime, timp de așteptare, renunțare după lungimea cozii. | Face măsurabil argumentul „cozi mai scurte → mai multe vânzări”. Schimbă și ziua de bază, deci cere recalibrare. | mare |
| M5 | **Mers pe alei, cu viteză care scade cu densitatea** (Weidmann) și alei cu capacitate limitată. | S8. Blocajele reale apar pe alei, nu doar în zone. | mare |
| M6 | **Conformare ca probabilitate pe mesaj**, mai mare când mesajul arată aglomerația, plus întârzierea informației. | S1, S2, S5. | mediu |
| M7 | **Grupuri de 2–4 oameni** care nu se despart. | Limită numită în S1 și S2. | mediu |
| M8 | **Făcut pe 8.12 pentru ieșire** (P1-1: coada la cele două porți, măsurată în toate zilele, și valul de după headliner în zilele 7–8; intrarea nu e modelată). **Intrarea și ieșirea:** cozi la porți și valul de plecare. | S9. | mare |

### Aspect, interactivitate și corectitudine tehnică

„Văzut” înseamnă că l-am observat pe ecran în această sesiune; „din cod” înseamnă că rezultă din cum e scris, fără să-l fi verificat pe un dispozitiv.

| # | Problemă | Ce propun | Cum știu | Efort |
| --- | --- | --- | --- | --- |
| A1 | Cele 146 de locuri sunt puncte de 8 px, suprapuse în Food Corner. Detaliile apar la trecerea cu mouse-ul. | Gruparea punctelor apropiate la zoom mic și o fișă a locului la atingere, cu țintă de minimum 44 px. Ghidul cere gruparea punctelor suprapuse și marcarea clară a elementului selectat (S14). | suprapunerea: văzut; atingerea pe telefon: din cod | mediu |
| A2 | Atingerea unei zone nu face nimic. | Atingi zona și se deschide o fișă: stare, tendință, ce e acolo, alerte. Ghidul: harta trebuie să fie interactivă (S14). | din cod | mediu |
| A3 | Rapoartele sunt doar tabele. | Un grafic cu linii al densității pe zone de-a lungul zilei, cu pragul de 85% marcat și un titlu care spune concluzia („Food Corner: 140 de minute peste prag”). Datele pe pași există deja. Ghidul: grafice de tip obișnuit, simple, cu text descriptiv și etichete pentru cititoare de ecran (S14). | văzut | mediu |
| A4 | La zoomul inițial, zonele din Simulare arată doar procentul. | Numele scurt lângă procent, ca la harta live. | văzut | mic |
| A5 | Pe un ecran de ~416 px, bara de sus ocupă cam 30% din înălțime. | Ziua și ceasul pe un singur rând compact, restul sub un buton. | văzut | mic |
| A6 | O rulare a celor 6 zile blochează serverul ~6 secunde. | Rularea într-un fir separat (worker). | măsurat: 5,9 s; blocajul: din cod | mediu |
| A7 | Dimensiunile de text sunt în pixeli. | Unități relative, ca textul să urmeze setarea de mărime a utilizatorului. | din cod | mic |
| A8 | Starea se cere o dată pe secundă. | Flux de evenimente de la server (SSE), dacă întârzierea deranjează. | din cod | mediu |
| A9 | Zonele libere sunt verzi peste o hartă verde. | Vezi O1: gri pentru normal. | văzut | mic |

## 3. Ce aș face întâi

1. ~~U1 + O1 + O2~~ — făcute pe 7.12. Cifra de reper pentru alerte (S12) nu apare în aplicație, pentru că sursa nu a fost confirmată cuvânt cu cuvânt.
2. ~~M1 + M2~~ — făcute pe 7.12. Pe 5 rulări cu hazard diferit, vânzările ies −1,4%, −1,7% și −1,4% în cele trei scenarii, cu extreme la cel mult ±0,2 puncte de medie: scăderea nu e întâmplare. Intervalul măsoară doar hazardul; nu spune nimic despre cât de bune sunt ipotezele.
3. ~~**O4**~~ — făcut pe 8.12 (P0-2). FLOW anunță doar câți oameni trebuie. S2 propune același principiu, deci are sprijin în literatură.
4. ~~U2, U5, U9, O5, M3 (afișare), M8 (ieșirea)~~ — făcute pe 8.12, prin `design/master-prompt-flow-v2.md` (P0-3, P1 și P2). Tot atunci: prognoza pe 15 minute și banda „Următoarea oră”. Rezultatele sunt în `design/rezultate-flow-v2.md`.
5. **M4**, doar dacă vreți să susțineți că FLOW crește vânzările. Rezultatul se raportează cum iese.

M3, M4 și M5 schimbă și ziua de bază (fără FLOW), deci după fiecare trebuie recalibrată și reînghețată.

**Deja în notițele voastre, dar lipsesc din aplicația aceasta:** butonul „Ai nevoie de ajutor?”, mesajul „Oprește-te și uită-te în jur”, zona închisă temporar de operator, sectoarele din fața scenei și culoarele de evacuare (ideile 2–6 din `crowd-control-festivaluri.md`).

## 4. Cum pui informația în aplicație fără să o încarci (10.12.2026)

Cerută de echipă pe 10.12: documentare de pe internet și din aplicații reale, apoi comparația cu `/p`. Mai jos e ce am găsit, ce am măsurat la noi și ce propun. **Toate cele cinci propuneri sunt făcute pe 10.12 seara**, la cererea echipei; 4 și 5 după schița aprobată.

### Ce spun sursele

Calitatea surselor: NN/g, Apple și WCAG sunt surse primare, citite. Ghidurile Ticket Fairy sunt părerea unui vânzător de bilete, fără date proprii. Pagina Material 3 despre fișe și un articol Medium nu s-au putut citi. Aplicațiile au fost văzute doar în capturile lor din App Store, nu folosite.

- **Arată puțin, restul la o atingere** (NN/g, „progressive disclosure”): pe primul ecran stau doar lucrurile de care are nevoie aproape oricine; restul stă în spatele unui buton cu nume clar. **Cel mult două niveluri**; la trei, oamenii se pierd. Ce e pe primul ecran e citit ca „important”.
- **Nu ascunde ce ține de siguranță** și nici ce trebuie comparat dintr-o privire.
- **Fișa de jos** (NN/g, Apple): peste hartă, fișa nu blochează harta; are trepte, iar pe treapta mică stă ce contează cel mai mult. Are mereu un buton vizibil de închidere, nu doar mânerul. Butonul „Înapoi” al telefonului o închide. O singură fișă odată, fără fluxuri lungi în ea.
- **Ținte de atingere**: minimum 1 cm pe 1 cm (NN/g), adică în jur de 38 px; WCAG 2.2 cere minimum 24 px și recomandă 44 px la butoanele importante. Punctele dese pe o hartă sunt greu de nimerit, deci trebuie și o listă.
- **Text** (Apple, NN/g): taie orice cuvânt care nu ajută; butoanele încep cu un verb și spun ce se întâmplă; o stare goală spune ce poți face mai departe; textul greu se citește mai încet pe telefon, deci pe ecran mic rămâne esențialul.
- **Ordinea** (Apple): cel mai important sus; lucrurile care țin unul de altul stau grupate, cu spațiu între grupuri.
- **Aplicații de festival** (Ticket Fairy, păreri): harta și programul la o atingere; timpii de mers între locuri; o secțiune de siguranță ușor de găsit; text mare și contrast pentru soare și noapte; notificări rare.
- **Ce am văzut în capturi**: Glastonbury deschide cu „On now” și „Upcoming”, are cinci taburi, filtre cu pictogramă pe hartă și butoane rotunde plutitoare; fișa unui concert are X, titlu, două rânduri de text și două butoane late. Google Maps, în navigare, ține în fișă un singur lucru mare („6 min”) și un rând mic sub el. Sziget pune sub siglă un rând scurt, înclinat.
- **Colțurile de sus sunt cel mai greu de ajuns cu o mână** (NN/g spune că mijlocul ecranului e cel mai ușor). „Urgență” sus în dreapta e alegerea echipei; mai există în pagina Info și la capătul paginii Acasă.

### Ce am măsurat la `/p`, la lățimea unui telefon (375 px)

| Pagina | Cuvinte pe primul ecran | Cuvinte în total | Ecrane de derulat |
|---|---|---|---|
| Acasă | 48 | 303 | 8,4 |
| Hartă (fișa de răsfoire) | ~15 pe treapta mică | 101 | fișă |
| Fișa unui stand | 33 | 33 | fișă |
| Oferte | 39 | 39 | 1 |
| Info | 161 | 376 | 3,2 |
| Povestea | 78 | 497 | 6,4 |

- **Bine deja**: fișa hărții începe cu un singur lucru („Ești la … · ora · starea”); există listă pe lângă puncte; timpii de mers sunt peste tot; starea are și formă, nu doar culoare; nimic nu trece de două niveluri (tab, fișă, stand); „Urgență” are 62 px.
- **Info e pagina cea mai încărcată**: 161 de cuvinte pe primul ecran, din care ~60 doar în cardul „Urgență”.
- **Oferte se contrazice**: scrie mare „-20% la orice băutură” și imediat sub „Nicio ofertă activă acum”.
- **Acasă deschide cu prezentarea, nu cu „acum”**: fâșia cu zona și starea e ultimul lucru de pe primul ecran, iar pagina are 8,4 ecrane.
- **Fișa standului** se închide cu un buton lat „Închide”, jos; nu are X sus. Butonul „Înapoi” al telefonului nu o închide, ci pleacă de pe pagină: asta reiese din cod (selecția nu intră în istoricul browserului), nu am apăsat „Înapoi” ca să văd.
- **Etichetele zonelor**: corectat pe 10.12 seara, după măsurare. Pe harta mare nu se calcă între ele (375 px, cu fișa jos și la jumătate). Se calcă doar pe harta mică din Info: „Center Stage” peste „Parteneri” (14 × 17 px) și „Arena” peste „Acces” (11 × 4 px).

### Propuneri, în ordinea în care le-aș face

1. **Oferte**: când nu e nicio ofertă activă, cardul spune doar asta și ce urmează („Ofertele apar când…”), fără procentul mare.
2. **Fișa standului**: X sus în dreapta și închidere cu „Înapoi”.
3. **Info**: cardul „Urgență” rămâne cu o frază și butonul; explicația lungă trece sub „Cum funcționează”.
4. **Acasă**: fâșia „acum” urcă imediat sub titlu și primește zonele libere și următorul concert; pagina se scurtează. E schimbare de structură, deci întâi schiță.
5. **Harta mică din Info** cu numele punctelor de ajutor în locul zonelor, și filtre cu nume scurte pe harta mare (încap 4 în loc de 3; cu pictograme nu se câștigă nimic). Întâi schiță.

Schița pentru 4 și 5: `design/schite/acasa-acum-sus.html` (10.12 seara), cu patru decizii pentru echipă la sfârșit. **Aprobată de echipă pe 10.12 seara și legată în aplicație** (toate cele patru decizii: da). Măsurat după: Acasă are 4,8 ecrane și 242 de cuvinte (înainte 8,4 și 303); pe primul ecran, 57 de cuvinte.

Făcut pe loc pe 10.12, fiind greșeli de text: „Vezi ce cântă în tabul Program” a devenit „în Program” (`/p` nu are tab Program) și acordul din nota fișei („Descriere demonstrativă, scrisă”).

Surse pentru secțiunea 4: https://www.nngroup.com/articles/progressive-disclosure/ ; https://www.nngroup.com/articles/bottom-sheet/ ; https://www.nngroup.com/articles/touch-target-size/ ; https://www.nngroup.com/articles/mobile-content-is-twice-as-difficult/ ; https://developer.apple.com/design/human-interface-guidelines/sheets ; https://developer.apple.com/design/human-interface-guidelines/layout ; https://developer.apple.com/design/human-interface-guidelines/writing ; https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html ; https://www.ticketfairy.com/blog/app-ux-for-100000-festival-goers-real-time-updates-offline-maps-and-safety ; https://www.ticketfairy.com/blog/festival-app-ux-for-roots-music-fans-prioritizing-set-times-safety-inclusive-design ; capturi App Store: https://apps.apple.com/us/app/official-glastonbury-app-2025/id6502346488 , https://apps.apple.com/us/app/sziget-festival/id886794508 , https://apps.apple.com/us/app/google-maps/id585027354 , https://apps.apple.com/us/app/disneyland/id1022164656

## Surse

| # | Sursă | Stare |
| --- | --- | --- |
| S1 | Mayr, Templeton, Köster (2023), „Designing mobile application messages to impact route choice”, PLOS ONE. https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0284540 | citită, fără tabelul pe mesaje |
| S2 | „Guiding crowds when facing limited compliance: Simulating strategies”, PLOS ONE. https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0276229 | citită, fără grafice |
| S3 | David Maister (1985), „The Psychology of Waiting Lines”. https://davidmaister.com/articles/the-psychology-of-waiting-lines/ | citită |
| S4 | Ticket Fairy, blog de furnizor (exemplele lor sunt în mare parte fără sursă): aplicația participantului și panoul de operațiuni. https://www.ticketfairy.com/blog/2025/08/25/app-ux-for-100000-festival-goers-real-time-updates-offline-maps-and-safety/ și https://www.ticketfairy.com/blog/2025/08/24/festival-ops-dashboards-from-guessing-to-knowing/ | citită; opinie de furnizor |
| S5 | Supra-reacție și oscilații la informația de trafic: https://www.arxiv.org/pdf/1605.05146 ; https://www.econ.ku.dk/Kalender/seminarer/institutseminar11102010/Information_Lags_Induce_Cycles_in_Congestion_Games.pdf | doar rezumat |
| S6 | Drury, Cocking, Reicher: identitate socială în urgențe. https://www.sussex.ac.uk/research/labs/crowds-and-identities/projects/esrc ; https://digest.bps.org.uk/2009/08/26/emergencies-inspire-crowd-cooperation-not-panic/ | doar rezumat |
| S7 | Aglomerație resimțită la festivaluri: https://pure.psu.edu/en/publications/crowding-at-an-arts-festival-extending-crowding-models-to-the-fro/ ; https://pmc.ncbi.nlm.nih.gov/articles/PMC7485498 | doar rezumat |
| S8 | Fruin și Weidmann: https://www.fhwa.dot.gov/publications/research/safety/pedbike/98107/section3.cfm ; https://arxiv.org/pdf/physics/0506170 | doar rezumat |
| S9 | Keith Still, DIM-ICE: https://gkstill.com/Support/WhyModel/dimice.html | doar rezumat |
| S10 | Amsterdam, SAIL: https://repository.tudelft.nl/record/uuid:cb7f3340-074b-4475-a67f-6ca20d7f6672 | doar rezumat |
| S11 | Localizare și Wi-Fi: https://www.aepd.es/guides/wi-fi-tracking-technologies-guidance-for-data-controllers.pdf ; https://techcrunch.com/2020/04/22/eu-privacy-body-urges-anonymization-of-location-data-for-covid-19-tracking/ | doar rezumat |
| S12 | Managementul alarmelor (ISA 18.2, EEMUA 191): https://www.yokogawa.com/nl/library/resources/media-publications/implementing-alarm-management-per-the-ansi-isa-182-standard-control-engineering/ | doar rezumat |
| S13 | Afișaje pentru operatori (ISA-101): https://blog.isa.org/the-high-performance-hmi | doar rezumat |
| S14 | Apple Human Interface Guidelines: hărți, notificări, grafice, mișcare, feedback. Copie locală în `.claude/skills/apple-design/references/hig/` | grafice: citite; restul: doar regulile principale |
| S16 | Test de teren în Amsterdam cu sfaturi de traseu pe telefon: https://trid.trb.org/View/1394084 | doar rezumat |
| S15 | Cupoane pe mobil: https://www.chicagobooth.edu/review/do-aggressive-text-message-coupons-win-over-customers ; https://pubsonline.informs.org/doi/abs/10.1287/isre.2021.0206 ; https://link.springer.com/doi/10.1007/s11747-021-00784-0 | doar rezumat |
