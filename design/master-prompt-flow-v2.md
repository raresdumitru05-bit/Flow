# Master prompt: FLOW v2 — de la „simulăm aglomerația” la „știm, prezicem și mutăm oamenii”

Lucrezi în proiectul FLOW (acest folder). Înainte de orice, citește în întregime `CLAUDE.md` și `design/cercetare-si-sugestii.md`. Tot ce scrie la „Reguli care nu se negociază” rămâne valabil și are prioritate față de acest prompt. Dacă o cerință de aici intră în conflict cu ele, te oprești și întrebi echipa.

Concursul este pe 12 decembrie. Lucrăm pe faze, în ordinea de mai jos. Termini și verifici o fază înainte să o începi pe următoarea. Dacă timpul nu ajunge, faza P0 singură trebuie să fie gata de prezentat.

## Cum lucrezi (pentru fiecare fază)

1. Întâi un plan scurt: fișierele atinse, tipurile noi și ce teste adaugi. Îl arăți echipei și aștepți „da”.
2. Schimbările vizuale mari se fac întâi ca schiță separată și se leagă în aplicație abia după aprobare (regula echipei din CLAUDE.md).
3. După fiecare fază:
   - `npm test` și `npm run typecheck` trec;
   - zilele 1–3 (fără FLOW) dau exact aceleași vânzări ca înainte, la prima rulare: 11.289.233, 12.921.379 și 11.656.639 lei. Dacă se schimbă, ai atins baza înghețată: te oprești și raportezi;
   - testul „adopție 0 ⇒ ziua cu FLOW identică cu perechea ei” trece în continuare;
   - rulezi simularea completă și raportezi cifrele noi exact cum ies, inclusiv când sunt mai proaste;
   - actualizezi secțiunea „Unde suntem” din CLAUDE.md.
4. Tot ce e aglomerație, senzori sau estimare se marchează vizibil „SIMULAT”. Nu inventezi date reale NIBIRU sau Beach, Please!.
5. AI-ul rămâne doar componentă de formulare (`server/ai.ts`): nu decide praguri, nu calculează cifre. Orice eșec cade pe reguli.
6. Nimic nu ajunge la participant fără aprobarea operatorului (`publicView`). Excepție: butonul „Urgență”, care funcționează ca acum.

---

## P0-1. Stratul de date: „de unde știm unde sunt oamenii” (cel mai important)

**Problema.** Acum densitatea vine direct din model, adică din adevăr. Juriul va întreba cum ar afla FLOW asta în realitate. Construim un strat de senzori simulați și un estimator, iar deciziile FLOW se iau pe **estimare**, nu pe adevăr.

**`shared/sensors.ts`** (nou). Funcții pure care primesc adevărul unui pas (oameni pe zonă, intrări și ieșiri pe porți, tranzacții pe stand) și un `seed`, și întorc observații zgomotoase. Fiecare sursă are parametrii ei, toți marcați ca ipoteze:

- **porti**: intrările și ieșirile la cele două porți de acces sunt exacte. Ele dau totalul exact din stațiune (ancora). Opțional, porți RFID la intrarea în zonele mari (Arena, Central Stage), cu numărătoare exactă de flux.
- **case**: tranzacțiile cashless pe stand. Brățara este nominală, iar plata se face cu ea. Sunt un indicator al prezenței în zonă (tranzacții / rata de cumpărare), cu zgomot.
- **wifi**: dispozitive detectate pe zonă = oameni × factor (implicit 0,7) × zgomot (±25%). Factorul se calibrează din zonele cu porți.
- **aplicatie**: eșantionul opt-in. O parte din adoptatori (implicit 15% din public) își trimit zona. Dă *proporția* pe zone, nu totalul.
- **camere**: doar pe zonele alese (implicit Arena, Central Stage, Food Corner central), ±8%, cu numărătoare pe edge (doar numărul pleacă din cameră).

**`shared/estimator.ts`** (nou). Pe fiecare zonă și pas:
- combină sursele ponderat cu inversul varianței;
- constrânge suma pe zone la totalul exact de la porți;
- netezește în timp (filtru Kalman simplu sau medie exponențială, documentat);
- întoarce `{ estimate, low, high, sources: string[], ageSec }`.

**Integrare în `server/daysim.ts`:**
- `SimConfig.estimator: 'adevar' | 'senzori'`, cu valoarea implicită `'senzori'` după ce măsori. Starea publicată de FLOW, alertele și dozarea (`areaSlots`) folosesc estimarea. Raportul păstrează adevărul pentru KPI.
- Ziua de bază nu folosește FLOW, deci nu se schimbă. Verifică.
- Raport nou, „Precizia estimării”: eroarea medie pe zone (MAPE), cât din timp a fost adevărul în interval, și câte alerte au fost false sau ratate față de rularea pe adevăr.
- Teste: cu zgomot 0 la toate sursele, estimarea este egală cu adevărul și rezultatele sunt identice cu `'adevar'`. Suma estimărilor este egală cu totalul de la porți.

**UI:**
- Operator: la fiecare zonă, „~8.400 (7.600–9.100) · porți, camere, case · acum 30 s”. Este punctul O7 din cercetare.
- Un panou „Surse de date” care explică, într-un ecran, ce măsoară fiecare sursă și cât de precisă e. Pentru juriu.

## P0-2. „Câți oameni anunțăm” (O4)

Dozarea există deja (`areaSlots`, coduri limitate pe stand). O facem vizibilă și o folosim explicit:
- pentru o alertă, calculează câți oameni trebuie să plece din zonă ca densitatea estimată să coboare sub pragul de „Aglomerat” în orizontul de predicție;
- împarte la rata de urmare presupusă (setare, implicit 25%, interval 20–35% din S1/S2) ca să afli câtor oameni trimiți sugestia;
- împarte sugestiile pe mai multe zone libere, proporțional cu locul liber din fiecare, niciodată toți spre aceeași (S5, oscilații);
- operatorul vede: „~1.200 de redirecționat → sugestie trimisă la ~4.800, împărțită: Parc 40%, Planete 35%, Piațeta 25%”;
- aceeași logică în demo-ul live (`server/sim.ts`) și în simularea pe zile;
- raportează cât de des s-a atins ținta.

## P0-3. Predicție bazată pe program

Acum `forecast10` este extrapolare liniară. Festivalul are program, deci folosește-l:
- `shared/forecast.ts`: predicție la 15, 30 și 60 de minute, din densitatea estimată + tendință + evenimentele care încep sau se termină în orizont (pull-ul din `world.ts` și `fixture.ts`);
- alertele pornesc pe predicție (de exemplu „Arena trece de 85% în ~25 min”), cu un timp de avans măsurat în raport: cu câte minute înainte de vârf a venit alerta;
- operatorul primește o bandă „Următoarea oră”, cu zonele care devin critice și ora estimată;
- comparație în raport: predicția pe program față de extrapolarea liniară (eroare și avans).

---

## P1-1. Valul de ieșire după headliner (cel mai periculos moment)

- Măsoară, fără să schimbi comportamentul de bază: coada și timpul de așteptare la porțile de ieșire, pe pas, din orele de plecare. Măsurătoarea nu are voie să schimbe vânzările zilei de bază (verifică cifrele).
- FLOW, doar pentru adoptatori:
  - recomandă poarta de ieșire mai liberă, ținând cont de distanță;
  - pentru o parte dozată din public, propune „mai stai 20–30 de minute”: un set la altă scenă sau o ofertă la food court (prin `dealGate`).
  - Plecarea întârziată se modelează ca ipoteză, cu o setare pentru rata de acceptare.
- KPI noi: vârful cozii la porți, minute-persoană la coadă la ieșire, vânzări în fereastra de după concert.
- Operator: faza serii (intrare, circulație, ieșire), cu valul de ieșire vizibil dinainte (O5).

## P1-2. Timp de așteptare la standuri

- Din cererea și capacitatea de servire deja modelate (`served`, `COMMERCE.rate`, `lost`), calculează un timp de așteptare estimat pe stand. Doar afișare, fără să schimbi baza (cozile reale, M4, rămân în afara acestui prompt fără acordul echipei).
- Telefon: „Cel mai rapid loc pentru mâncare acum” și minutele de așteptare în fișa standului (U2, regulile 3–4 ale lui Maister).

## P1-3. Jackpot

Echipa vrea partea de conținut „Jackpot”. O legăm de mecanism, nu o lipim pe deasupra:
- Jackpot este o recompensă care apare **doar** în zone „Liber” cu loc dozat și trece prin aceleași reguli ca ofertele (`dealGate`: niciodată în zone „Foarte aglomerat” și niciodată în modul urgență);
- recompensa nu e reducere (U5): spin, puncte, merch, acces prioritar, finanțate de sponsor, cu un cost fix pe premiu setabil. Cercetarea arată că reducerile au consumat ~60% din vânzările aduse de oferte;
- în simulare e un tip nou de ofertă, cu `dealUplift` propriu și cost fix în loc de discount; ambele sunt ipoteze, marcate;
- raportul compară trei variante: fără FLOW, FLOW cu reduceri, FLOW cu Jackpot. Rezultatul se raportează cum iese;
- telefon: tab sau card „Jackpot” cu ce e activ acum, unde și cât mai durează. Operatorul vede câte premii mai sunt și le poate opri.

---

## P2 (dacă rămâne timp)

1. **Densitate în persoane/m² (M3), doar ca afișare** lângă procent: suprafața din `w × h × METERS_PER_UNIT²`, cu nivelurile Fruin. Pragurile de decizie nu se schimbă.
2. **„Ce știm despre tine” (U7):** un ecran în telefon (doar zona, nimic păstrat pe persoană, datele brute șterse după 24–48 de ore) și o casetă la operator cu aceleași reguli. Zonele sau hexagoanele cu sub k oameni estimați nu afișează cifre (k-anonimitate, k setabil).
3. **`/p` la nivelul telefonului din HUD:** standuri, fișe, Jackpot, timpi de așteptare. Echipa a lăsat întrebarea deschisă: întreabă întâi.
4. **Punct de întâlnire cu prietenii (U9)** într-o zonă liberă, opt-in și temporar.
5. **Scenariu „seară cu headliner Beach, Please!”** în `world.ts`, cu public apropiat de 150.000 (limita din `clampConfig`) și o pereche fără/cu FLOW. Este o bază nouă, deci nu atinge zilele existente; o calibrezi o dată și o îngheți. Întreabă echipa înainte.

## Ce nu faci

- Nu ajustezi ziua de bază ca să iasă FLOW mai bine.
- Nu elimini demo-ul live (aprobare manuală, QR, AI).
- Nu prezinți ipoteze ca date reale. Fiecare parametru nou are un comentariu „ipoteză” și o setare.
- Nu schimbi regula Art. 9.1 (nume reale NIBIRU); o semnalezi doar ca de reconfirmat.

## La final

Un rezumat pentru prezentare, de o pagină, în `design/rezultate-flow-v2.md`:
- precizia estimării din senzori;
- avansul alertelor;
- minute-persoană în „Foarte aglomerat”;
- vârful cozii la ieșire;
- vânzări pe cele trei variante.

Toate ca medie pe 5 rulări, cu intervalul. Plus trei fraze pentru întrebarea juriului „de unde știți unde sunt oamenii?”.
