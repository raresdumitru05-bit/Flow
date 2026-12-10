// Lumea simulării pe zile: tot ce apare în legenda „Hărții oficiale 2026” NIBIRU, cu numele reale
// (decizia echipei). Pozițiile sunt citite de pe imagine și sunt aproximative. Capacitățile, prețurile,
// ritmul de servire, personalitățile și comportamentul oamenilor sunt IPOTEZE de simulare, nu date NIBIRU.

export type Cat = 'scena' | 'experienta' | 'sport' | 'music' | 'food' | 'cafe' | 'fashion' | 'partener'

export const CAT_LABEL: Record<Cat, string> = {
  scena: 'Scene și concerte',
  experienta: 'Experiențe',
  sport: 'Sport',
  music: 'Music spot',
  food: 'Food Corner',
  cafe: 'Cafenea / Bar',
  fashion: 'Fashion Street',
  partener: 'Parteneri',
}

/** Poziții în pixelii imaginii originale (3840 × 2016); harta lucrează în unități de 2000 × 1050. */
const PX = 1.92
type Raw = [name: string, px: number, py: number]
const list = (cat: Cat, rows: Raw[]) => rows.map(([name, px, py]) => ({ name, cat, x: px / PX, y: py / PX }))

const RAW = [
  ...list('scena', [
    ['NIBIRU Arena', 2585, 1620],
    ['NIBIRU Central Stage', 3208, 683],
    ['Berăria NIBIRU by Ursus', 1772, 732],
  ]),
  ...list('experienta', [
    ['The Fool Stand-up Comedy', 2941, 1302],
    ['Hype Play', 3037, 1408],
    ['Parc de distracții', 2070, 552],
    ['Muzeul Planetelor', 2239, 1349],
    ['Roata Panoramică', 2011, 892],
    ['NIBIRU Space Theatre', 2870, 1077],
    ['Tiroliana Lidl', 2367, 1167],
    ['Internet Cafe: Aryo Gaming / No Name Lounge', 3035, 1046],
    ['Expo Reptile', 1978, 1102],
    ['Soundwaves Tattoo', 3101, 1084],
    ['Codițe Afro by Nazra', 2787, 974],
  ]),
  ...list('sport', [
    ['Teren de basket by BT', 2312, 823],
    ['Terenuri de padel by Lidl', 2414, 830],
    ['Roller Rink by Energy Games', 1748, 1015],
  ]),
  ...list('music', [
    ['Eclipse Music Spot', 2643, 905],
    ['Domeniile Mitroi', 2248, 618],
    ['The Bus', 2100, 1010],
    ['Piațeta NIBIRU', 2802, 1130],
  ]),
  ...list('food', [
    ['American Ice Cream', 2128, 756],
    ['Eat Here Donuts', 2154, 756],
    ['Famous Waffles', 2182, 745],
    ['Pizza Vibe', 2352, 610],
    ['Nikos Greek Taverna', 2395, 610],
    ['Burgr Factory', 2446, 610],
    ['August Rumenit', 2546, 610],
    ['Splendid Chicken', 2593, 610],
    ['Cartofisserie', 2642, 610],
    ['La Mici', 2690, 610],
    ['Treevi & Bao House', 2754, 610],
    ['The Food Story', 2807, 610],
    ['Sea You Noodles', 2857, 610],
    ['Dominos', 2384, 753],
    ['Trenta Pizza', 2528, 733],
    ['Shaormeria Băneasa', 2591, 748],
    ['Pizza Mafia', 2408, 892],
    ['Burgerini', 2667, 848],
    ['Dabo', 2701, 838],
    ['KFC', 2738, 864],
    ['Taco Bell', 2800, 857],
    ['Cannoleria', 2888, 820],
    ['Macaroni', 2912, 838],
    ['Reina', 2954, 846],
    ['Bulevard Doner', 2961, 885],
    ['Texas BBQ', 2997, 892],
    ['Meat Inc', 3034, 965],
    ['Panadrino', 3057, 985],
    ['Vafe Obraznice', 2997, 1016],
    ['Pure Vibe', 3026, 1009],
    ['Pokka Churros', 3081, 1009],
    ['Buzz Over', 3037, 1093],
    ['Ruby', 3037, 1118],
    ['Kranz', 3059, 1075],
    ['Lotto', 3090, 1112],
    ['Dooz', 3067, 1172],
    ['Vitium Burgers', 3005, 1181],
    ['Boutique Sweet', 2970, 1198],
    ['La Bâlci', 2980, 1225],
    ['Galactic Popcorn', 2057, 620],
    ['Japanos', 2542, 987],
    ['Gold Baklava', 2555, 1012],
    ['Sombrero', 2584, 997],
    ['Ikaria', 2719, 999],
    ['Le Jambon', 2749, 999],
    ['Transalpina', 2773, 999],
    ['Krust', 2799, 1008],
    ['Pleșcavița', 1741, 623],
  ]),
  ...list('cafe', [
    ['5 to Go', 2622, 853],
    ['Pick Up Coffee', 2997, 1043],
    ['Tanz', 2807, 896],
    ['KAF', 2278, 758],
    ['Daiana Dines', 2840, 837],
    ['Book Zone + Cafenea', 2522, 785],
    ['Domeniile Ostrov', 2587, 965],
    ['Altos Bar', 2624, 885],
    // punctele „BAR” din secțiunea Facilități a legendei
    ['Bar 1', 2134, 552],
    ['Bar 2', 2208, 593],
    ['Bar 3', 2285, 618],
    ['Bar 4', 1677, 737],
    ['Bar 5', 1837, 737],
    ['Bar 6', 2312, 770],
    ['Bar 7', 2255, 987],
    ['Bar 8', 2388, 1070],
    ['Bar 9', 3011, 698],
    ['Bar 10', 3197, 880],
    ['Bar 11', 2959, 955],
    ['Bar 12', 3278, 1092],
    ['Bar 13', 2358, 1298],
    ['Bar 14', 2428, 1427],
    ['Bar 15', 2423, 1603],
    ['Bar 16', 2845, 1252],
    ['Bar 17', 3092, 1143],
    ['Bar 18', 3040, 1236],
    ['Bar 19', 3225, 1288],
    ['Bar 20', 2750, 1590],
  ]),
  ...list('fashion', [
    ['PORC', 2432, 760],
    ['Bogas', 2342, 896],
    ['Neovista', 2876, 863],
    ['Made by Society', 3098, 1183],
    ['Noriel', 3271, 1212],
    ['Young Rich White', 2531, 958],
    ['Ice Concept', 2560, 958],
    ['Eau Dubai', 2610, 958],
    ['Flash Art', 2629, 958],
    ['Secret Fashion Society', 2648, 958],
    ['Signature by G', 2668, 958],
    ['Modish', 2690, 972],
    ['Lainer', 2704, 950],
    ['FDA', 2715, 972],
    ['Party Shop', 2731, 950],
    ['Urban Brands', 2750, 948],
    ['Maws Shop', 2760, 972],
    ['Waves', 2814, 968],
    ['Girl Code', 2838, 968],
    ['Hamza', 2836, 896],
    ['Miniso', 2760, 900],
    ['Dahlia', 2736, 900],
    ['Art Area', 2713, 900],
    ['Southside', 2690, 890],
    ['Barner', 2668, 900],
    ['Grim', 2660, 922],
    ['Miniso (2)', 2783, 900],
  ]),
  ...list('partener', [
    ['Ursus Cooler', 2230, 760],
    ['Ursus Sports Bar', 2348, 763],
    ['Ursus Remix', 3271, 1046],
    ['Lidl', 2147, 962],
    ['Magazin Lidl', 3341, 841],
    ['Coca Cola', 1846, 978],
    ['glo hilo Join the Circle', 2403, 1507],
    ['BT', 1994, 1000],
    ['eMAG', 2006, 794],
    ['Essence', 1987, 838],
    ['Sprite', 2041, 827],
    ['Bump App', 2108, 857],
    ['Takis', 2080, 893],
    ['Bumbu', 2154, 900],
    ['Oppo', 2206, 908],
    ['Velo', 2168, 791],
    ['Head & Shoulders + Old Spice', 2217, 817],
    ['Jägermeister', 2412, 1136],
    ['Stay Fit', 2426, 1182],
    ['Red Bull', 2069, 775],
    ['Kent', 2848, 1190],
    ['Promotors', 2925, 883],
  ]),
]

export interface Area {
  id: string
  name: string
  /** Numele scurt, pentru eticheta de pe harta mică a telefonului. */
  short: string
  /** Capacitate de simulare la „100%” (cu `REALISM`: din m² utili × densitatea tipului de zonă), nu capacitate NIBIRU. */
  cap: number
  x: number
  y: number
  w: number
  h: number
}
/** 10.12: realismul din planurile festivalurilor reale (design/realism-festivaluri.md). `false` = modelul de până pe 9.12, identic:
 *  capacitățile alese de echipă, mers cu 75 m/min în linie dreaptă, fără coadă la intrare, fără coadă care rămâne la standuri,
 *  fără toalete. Comutatorul e unul singur, ca baza veche să poată fi reprodusă oricând. */
export const REALISM = true

/** Tipul zonei decide densitatea la „100%” (oameni pe m² de suprafață utilă). Surse: planurile Longitude 2024 și Beyond the Pale
 *  2023 calculează capacitatea zonelor de vizionare cu 0,5 m² de om (2 oameni/m²). Pentru zonele mixte (mâncare, promenadă,
 *  atracții) și pentru parc, valorile sunt ipoteze ale noastre, mai mici, pentru că o parte din suprafață e circulație și mobilier. */
export type AreaKind = 'scena' | 'mixt' | 'parc'
export const DENSITY_AT_100: Record<AreaKind, number> = { scena: 2, mixt: 1, parc: 0.5 }
/** Ce parte din suprafața zonei e utilă pentru oameni (fără clădiri, peluze închise, standuri). Ipoteză. */
export const USABLE_SHARE = 0.7

/** Suprafața reală dată fiecărei zone (m²): fiecare punct al incintei OpenStreetMap e dat zonei celei mai apropiate
 *  (design/harta-reala-nibiru.md, 3b). Cu `REALISM`, capacitățile se calculează din ea; altfel e doar pentru afișarea densității. */
export const AREA_M2: Record<string, number> = {
  gate_nv: 3636,
  beraria: 5994,
  distractii: 9243,
  food_nord: 9252,
  sport: 11124,
  center: 11304,
  food_central: 12006,
  lidl: 3663,
  parc: 79200,
  piateta: 13068,
  prom_est: 14553,
  arena: 17496,
  hype: 10260,
  gate_se: 5985,
}
/** Suprafața utilă (m²), pe care se calculează densitatea în oameni/m². */
export const usableM2 = (id: string) => AREA_M2[id] * USABLE_SHARE
/** Capacitatea la „100%” din suprafață: m² utili × densitatea tipului de zonă. */
export const capFromM2 = (id: string, kind: AreaKind) => Math.round(usableM2(id) * DENSITY_AT_100[kind])

const area = (id: string, name: string, short: string, legacyCap: number, kind: AreaKind, px: number, py: number, pw: number, ph: number): Area => ({
  id,
  name,
  short,
  cap: REALISM ? capFromM2(id, kind) : legacyCap,
  x: px / PX,
  y: py / PX,
  w: pw / PX,
  h: ph / PX,
})

export const AREAS: Area[] = [
  area('gate_nv', 'Acces rapid nord-vest', 'Acces NV', 2500, 'mixt', 1488, 360, 192, 156),
  area('beraria', 'Berăria NIBIRU', 'Berăria', 3000, 'mixt', 1680, 672, 216, 132),
  area('distractii', 'Parc de distracții', 'Parc', 4500, 'mixt', 1775, 434, 413, 221),
  area('food_nord', 'Food Corner nord', 'Food nord', 8000, 'mixt', 2208, 557, 652, 91),
  area('sport', 'Sport și parteneri', 'Sport', 9000, 'mixt', 1922, 714, 576, 214),
  area('center', 'Central Stage', 'Central Stage', 10000, 'scena', 3120, 528, 288, 240),
  area('food_central', 'Food Corner și Fashion Street', 'Food & Fashion', 17000, 'mixt', 2520, 792, 504, 216),
  area('lidl', 'Magazin Lidl', 'Lidl', 1500, 'mixt', 3312, 768, 180, 156),
  area('parc', 'Muzeul Planetelor', 'Planete', 14000, 'parc', 1560, 936, 792, 958),
  area('piateta', 'Piațeta și Space Theatre', 'Piațeta', 8000, 'mixt', 2544, 1032, 456, 312),
  area('prom_est', 'Promenada est', 'Promenada', 9500, 'mixt', 3004, 960, 296, 420),
  area('arena', 'NIBIRU Arena', 'Arena', 26000, 'scena', 2364, 1392, 360, 348),
  area('hype', 'Hype Play', 'Hype Play', 4000, 'mixt', 2856, 1404, 336, 324),
  area('gate_se', 'Acces rapid sud-est', 'Acces SE', 2500, 'mixt', 3312, 1716, 144, 156),
]


const distToArea = (a: Area, x: number, y: number) =>
  Math.hypot(Math.max(a.x - x, 0, x - (a.x + a.w)), Math.max(a.y - y, 0, y - (a.y + a.h)))

export interface Venue {
  id: number
  name: string
  cat: Cat
  x: number
  y: number
  /** Indexul zonei în care se află (cea care îl conține sau cea mai apropiată). */
  area: number
}

export const VENUES: Venue[] = RAW.map((v, id) => {
  let best = 0
  for (let i = 1; i < AREAS.length; i++) if (distToArea(AREAS[i], v.x, v.y) < distToArea(AREAS[best], v.x, v.y)) best = i
  return { ...v, id, area: best }
})

export const venueByName = (name: string) => VENUES.find((v) => v.name === name)!.id


/** Cât din vizitele unei seri merg spre fiecare categorie, înainte de gusturile personale (ipoteză).
 *  Atracția unei categorii se împarte egal între locurile ei. */
export const CAT_SHARE: Record<Cat, number> = {
  scena: 1,
  food: 2,
  cafe: 1.3,
  fashion: 0.9,
  experienta: 0.9,
  sport: 0.3,
  music: 0.5,
  partener: 0.7,
}

/** Ipoteze comerciale pe categorie: preț mediu (lei), șansa de a cumpăra, clienți serviți în 5 minute, minute petrecute. */
export const COMMERCE: Record<Cat, { price: number; buy: number; rate: number; dwell: [number, number]; deals: boolean }> = {
  scena: { price: 0, buy: 0, rate: 0, dwell: [45, 90], deals: false },
  experienta: { price: 30, buy: 0.8, rate: 120, dwell: [20, 40], deals: false },
  sport: { price: 25, buy: 0.5, rate: 18, dwell: [30, 55], deals: false },
  music: { price: 28, buy: 0.75, rate: 120, dwell: [30, 60], deals: false },
  food: { price: 45, buy: 0.95, rate: 38, dwell: [20, 35], deals: true },
  cafe: { price: 22, buy: 0.95, rate: 36, dwell: [15, 35], deals: true },
  fashion: { price: 110, buy: 0.35, rate: 10, dwell: [10, 20], deals: true },
  partener: { price: 0, buy: 0, rate: 0, dwell: [8, 15], deals: false },
}

export interface Persona {
  id: string
  name: string
  about: string
  /** Ponderea implicită în public. */
  share: number
  /** Cât de mult îl atrage fiecare categorie. */
  likes: Record<Cat, number>
  budget: number
  /** Ora medie de sosire (minute de la miezul nopții) și durata medie a vizitei (minute). */
  arrive: number
  stay: number
}

export const PERSONAS: Persona[] = [
  {
    id: 'concert',
    name: 'Fan de concerte',
    about: 'Vine pentru scene, mănâncă repede între seturi.',
    share: 0.25,
    likes: { scena: 5, music: 2, food: 1.5, cafe: 1.5, fashion: 0.3, experienta: 0.5, sport: 0.2, partener: 0.5 },
    budget: 130,
    arrive: 19 * 60 + 30,
    stay: 300,
  },
  {
    id: 'party',
    name: 'Petrecăreț',
    about: 'Vine târziu, stă la baruri și music spoturi.',
    share: 0.2,
    likes: { scena: 3, music: 3.5, cafe: 3, food: 1.5, partener: 1.5, fashion: 0.4, experienta: 0.6, sport: 0.3 },
    budget: 180,
    arrive: 21 * 60,
    stay: 300,
  },
  {
    id: 'family',
    name: 'Familie',
    about: 'Vine devreme, caută experiențe și masă liniștită.',
    share: 0.18,
    likes: { experienta: 4, food: 3, cafe: 1.5, sport: 1, fashion: 1, scena: 0.8, music: 0.4, partener: 0.8 },
    budget: 150,
    arrive: 17 * 60 + 30,
    stay: 240,
  },
  {
    id: 'foodie',
    name: 'Gurmand',
    about: 'Vine pentru mâncare și încearcă mai multe standuri.',
    share: 0.12,
    likes: { food: 5, cafe: 2.5, music: 1, scena: 1, fashion: 0.6, experienta: 0.8, sport: 0.2, partener: 1 },
    budget: 200,
    arrive: 19 * 60,
    stay: 240,
  },
  {
    id: 'shopper',
    name: 'Shopper',
    about: 'Ia la rând Fashion Street și activările partenerilor.',
    share: 0.1,
    likes: { fashion: 5, partener: 2.5, cafe: 2, food: 1.5, scena: 0.8, music: 0.6, experienta: 0.8, sport: 0.2 },
    budget: 320,
    arrive: 18 * 60 + 30,
    stay: 210,
  },
  {
    id: 'explorer',
    name: 'Explorator',
    about: 'Vrea să încerce tot: atracții, sport, activări.',
    share: 0.15,
    likes: { experienta: 3.5, sport: 2.5, partener: 2, food: 1.5, scena: 1.5, music: 1, cafe: 1, fashion: 0.6 },
    budget: 160,
    arrive: 18 * 60,
    stay: 270,
  },
]

export interface SimEventDef {
  venue: string
  name: string
  /** Minute de la miezul nopții; peste 24:00 pentru după miezul nopții. */
  start: number
  end: number
  /** De câte ori mai atractiv decât un loc obișnuit, pentru cineva care iubește scenele. */
  pull: number
  /** Ponderea publicului care are bilet; lipsa înseamnă acces liber. */
  ticketShare?: number
}

export interface Scenario {
  id: string
  title: string
  date: string
  about: string
  events: SimEventDef[]
  /** Doar în ziua cu headliner (P1-1): la finalul acestui eveniment, o parte din cei de la concert pleacă acasă (`SimConfig.exitShare`). */
  exitWave?: { event: string }
}

const h = (hh: number, mm = 0) => hh * 60 + mm

// Programul (evenimente, locații, ore) este cel publicat pe nibiru.net/calendar la 7 decembrie 2026.
// Ora de vârf din interiorul festivalurilor nu este publicată: fereastra „headliner” este o ipoteză.
export const SCENARIOS: Scenario[] = [
  {
    id: 'festival',
    title: 'Festival și concert pe Promenadă',
    date: 'Joi, 15 iulie 2027',
    about: 'Galaxia Festival în Arena, Irina Rimes la Central Stage și Iuly Neamțu la Berărie, toate la 22:00.',
    events: [
      { venue: 'NIBIRU Arena', name: 'Galaxia Festival', start: h(16), end: h(27), pull: 5, ticketShare: 0.35 },
      { venue: 'NIBIRU Arena', name: 'Galaxia · oră de vârf (ipoteză)', start: h(22, 30), end: h(24, 30), pull: 12, ticketShare: 0.35 },
      { venue: 'NIBIRU Central Stage', name: 'Irina Rimes', start: h(22), end: h(23), pull: 2.2 },
      { venue: 'Berăria NIBIRU by Ursus', name: 'Iuly Neamțu', start: h(22), end: h(24), pull: 8, ticketShare: 0.06 },
    ],
  },
  {
    id: 'promenada',
    title: 'Seară fără festival',
    date: 'Luni, 19 iulie 2027',
    about: 'Arena este închisă. Tot publicul stă pe Promenadă, iar Smiley cântă la Central Stage la 22:00.',
    events: [
      { venue: 'NIBIRU Central Stage', name: 'Smiley', start: h(22), end: h(23), pull: 3 },
      { venue: 'Berăria NIBIRU by Ursus', name: 'Alex Botea', start: h(22), end: h(24), pull: 8, ticketShare: 0.06 },
    ],
  },
  {
    id: 'rock',
    title: 'Weekend de festival rock',
    date: 'Duminică, 1 august 2027',
    about: 'Rock Days în Arena de la 18:00, Alex Velea la Central Stage și Tzancă Uraganu la Berărie.',
    events: [
      { venue: 'NIBIRU Arena', name: 'Rock Days', start: h(18), end: h(27), pull: 5, ticketShare: 0.3 },
      { venue: 'NIBIRU Arena', name: 'Rock Days · oră de vârf (ipoteză)', start: h(21, 30), end: h(23, 30), pull: 12, ticketShare: 0.3 },
      { venue: 'NIBIRU Central Stage', name: 'Alex Velea', start: h(22), end: h(23), pull: 2.2 },
      { venue: 'Berăria NIBIRU by Ursus', name: 'Tzancă Uraganu', start: h(22), end: h(24), pull: 9, ticketShare: 0.07 },
    ],
  },
]

/** Ziua nouă din P1-1 (zilele 7–8): programul din 15 iulie, plus plecarea spre casă după ora de vârf din Arena.
 *  E o bază separată, calibrată o dată și înghețată; zilele 1–6 nu se schimbă. */
export const HEADLINER: Scenario = {
  id: 'headliner',
  title: 'Seară cu headliner',
  date: 'Joi, 15 iulie 2027',
  about:
    'Programul din 15 iulie. În plus, la 00:30, când se termină ora de vârf Galaxia, o parte din publicul Arenei pleacă acasă în 30 de minute (ipoteză).',
  events: SCENARIOS[0].events,
  exitWave: { event: 'Galaxia · oră de vârf (ipoteză)' },
}
export const ALL_SCENARIOS: Scenario[] = [...SCENARIOS, HEADLINER]
/** Ordinea zilelor în HUD: 1–3 fără FLOW, 4–6 cu FLOW (aceleași scenarii, același public), 7–8 seara cu headliner fără și cu FLOW. */
export const DAYS: { scenario: number; flow: boolean }[] = [
  ...SCENARIOS.map((_, k) => ({ scenario: k, flow: false })),
  ...SCENARIOS.map((_, k) => ({ scenario: k, flow: true })),
  { scenario: SCENARIOS.length, flow: false },
  { scenario: SCENARIOS.length, flow: true },
]
/** Ziua fără FLOW și ziua cu FLOW ale unui scenariu, ca indici în DAYS. */
export const dayOf = (scenario: number, flow: boolean) => DAYS.findIndex((d) => d.scenario === scenario && d.flow === flow)

/** Ieșirea din stațiune (P1-1). Ipoteze:
 *  - porțile scot `SimConfig.exitLaneM` metri de culoar × 82 de oameni pe metru pe minut (debitul maxim după Fruin);
 *  - oamenii merg ~75 m pe minut până la poartă;
 *  - FLOW propune „mai stai” când așteptarea la o poartă trece de 10 minute, pentru 20–30 de minute,
 *    dar nu în ultima jumătate de oră dinainte de închidere. */
export const EXIT = { flowPerM: 82, walkMPerMin: 75, maxWaitMin: 10, stayMin: [20, 30] as [number, number], lastStayMin: 30 }

/** 10.12: stilurile de decizie, luate din simularea colegului (campus-sim, cele 10 profiluri). Personalitățile de mai sus spun
 *  CE îi place omului; stilul spune CUM alege: cât îl costă un drum, o zonă aglomerată, un preț mare, cât așteaptă la coadă,
 *  cât de repede merge și cât de des alege la întâmplare. Fiecare om are o personalitate și un stil, independente (fanul
 *  headlinerului apare de două ori mai des la „Fan de concerte”). Ponderile vin din campus-sim; fiecare om le are înmulțite cu
 *  un factor între 0,6 și 1,5, ca acolo. `false` = toți aleg la fel, ca până acum. */
export const STYLES = true

export type StyleId = 'fan' | 'grabit' | 'econom' | 'apropiere' | 'aglomeratie' | 'grup' | 'obisnuit' | 'produs' | 'explorator' | 'spontan'
export interface Style {
  id: StyleId
  name: string
  about: string
  /** Ponderi de cost, ca în campus-sim: timp, mers în plus, aglomerație, preț, noutate. */
  w: { time: number; walk: number; crowd: number; price: number; novel: number }
  /** Răbdarea la coadă (× toleranța categoriei), viteza de mers (×) și cât de des alege la întâmplare (× zgomotul alegerii). */
  patience: number
  speed: number
  noise: number
  /** Bugetul (×). */
  budget: number
}
export const STYLE_LIST: Style[] = [
  { id: 'fan', name: 'Fanul headlinerului', about: 'întârzierea la concert îl costă cel mai mult; renunță primul la cumpărături', w: { time: 1, walk: 0.1, crowd: 0.2, price: 0.2, novel: 0 }, patience: 0.8, speed: 1, noise: 1, budget: 1 },
  { id: 'grabit', name: 'Grăbitul', about: 'minimizează timpul total, merge mai repede, are răbdare puțină', w: { time: 1.3, walk: 0, crowd: 0, price: 0.1, novel: 0 }, patience: 0.6, speed: 1.12, noise: 1, budget: 1 },
  { id: 'econom', name: 'Economul', about: 'acceptă un ocol pentru un preț mai mic', w: { time: 0.7, walk: 0.1, crowd: 0, price: 2.5, novel: 0 }, patience: 1, speed: 1, noise: 1, budget: 0.6 },
  { id: 'apropiere', name: 'Preferă apropierea', about: 'fiecare minut de mers îl costă mai mult decât unul de stat la coadă', w: { time: 1, walk: 1.6, crowd: 0, price: 0.3, novel: 0 }, patience: 1, speed: 1, noise: 1, budget: 1 },
  { id: 'aglomeratie', name: 'Evită aglomerația', about: 'ocolește zonele pline și cozile lungi, chiar dacă se mișcă repede', w: { time: 1, walk: 0, crowd: 1.6, price: 0.3, novel: 0 }, patience: 1, speed: 1, noise: 1, budget: 1 },
  { id: 'grup', name: 'Ține grupul împreună', about: 'mers mai încet și ocoluri scumpe, ca grupul să rămână laolaltă', w: { time: 1, walk: 0.4, crowd: 0.3, price: 0.4, novel: 0 }, patience: 1, speed: 0.92, noise: 1, budget: 1 },
  { id: 'obisnuit', name: 'Obișnuitul locului', about: 'cunoaște locul, alege mai sigur', w: { time: 1, walk: 0, crowd: 0.2, price: 0.4, novel: 0 }, patience: 1, speed: 1, noise: 0.7, budget: 1 },
  { id: 'produs', name: 'Vrea un produs precis', about: 'nu acceptă un înlocuitor și are mai multă răbdare', w: { time: 1, walk: 0.1, crowd: 0.1, price: 0.2, novel: 0 }, patience: 1.6, speed: 1, noise: 1, budget: 1 },
  { id: 'explorator', name: 'Exploratorul', about: 'preferă locuri în care n-a fost, chiar mai îndepărtate', w: { time: 0.7, walk: 0, crowd: 0.2, price: 0.3, novel: 1.5 }, patience: 1, speed: 1, noise: 1, budget: 1 },
  { id: 'spontan', name: 'Spontanul', about: 'între variante apropiate alege la întâmplare mai des', w: { time: 0.8, walk: 0.2, crowd: 0.2, price: 0.3, novel: 0.5 }, patience: 1, speed: 1, noise: 1.5, budget: 1 },
]
/** Media ponderilor de drum (timp + mers) și de preț pe toate stilurile: costul unui om mediu rămâne cel de până acum. */
export const STYLE_MEAN = {
  dist: STYLE_LIST.reduce((t, s) => t + s.w.time + s.w.walk, 0) / STYLE_LIST.length,
  price: STYLE_LIST.reduce((t, s) => t + s.w.price, 0) / STYLE_LIST.length,
}

/** 10.12, cu `REALISM`: intrarea. Sursa: planul Beyond the Pale 2023 (600–800 de oameni pe oră pe bandă de bilete) și ghidul SGSA
 *  (cel mult 660 pe oră pe punct de intrare); luăm capul de jos, 600. Câte benzi are fiecare poartă NIBIRU nu știm: ipoteză.
 *  La 90% din capacitatea totală a stațiunii intră câte un om doar când iese altul (pragul din același plan). */
export const ENTRY = { perLanePerHour: 600, lanesPerGate: 20, fullShare: 0.9 }

/** 10.12, cu `REALISM`: viteza de mers scade cu densitatea zonei (diagrama Weidmann: γ = 1,913 m², densitate maximă 5,4 oameni/m²).
 *  Viteza liberă rămâne cea de până acum, 75 m/min (1,25 m/s, mers de agrement). Sub 0,15 m/s nu coborâm, ca drumul să se termine. */
export const WALKING = { freeMPerS: 1.25, gamma: 1.913, maxDensity: 5.4, minMPerS: 0.15 }
/** Viteza de mers (m/min) la densitatea dată (oameni/m²). */
export function walkSpeed(density: number): number {
  const { freeMPerS, gamma, maxDensity, minMPerS } = WALKING
  if (density <= 0) return freeMPerS * 60
  const v = freeMPerS * (1 - Math.exp(-gamma * (1 / Math.min(density, maxDensity) - 1 / maxDensity)))
  return Math.max(minMPerS, v) * 60
}

/** 10.12, cu `REALISM`: cozile de la standuri rămân de la un pas la altul. Omul se uită la coadă și renunță dacă așteptarea trece
 *  de toleranța lui: toleranța categoriei × un factor între 0,5 și 1,5. Valorile sunt ipoteze (nu am găsit date publice); ordinea
 *  urmează regula lui Maister: cu cât serviciul e mai valoros, cu atât omul așteaptă mai mult. */
export const QUEUE_TOLERANCE_MIN: Record<Cat, number> = {
  scena: 0,
  partener: 0,
  experienta: 25,
  sport: 20,
  food: 20,
  music: 10,
  cafe: 10,
  fashion: 10,
}

/** 10.12, cu `REALISM`: toaletele. Câte cabine are NIBIRU și unde nu știm (harta oficială arată doar două clădiri WC, care singure ar
 *  face cozi de peste o oră); presupunem normele Purple Guide pentru un eveniment: femei 1 la 100, bărbați 1 la 500 plus un pisoar
 *  la 150, public 50/50, cabinele puse unde sunt oamenii (o singură coadă pe toată stațiunea). O folosire durează ~3 minute. Omul merge la toaletă după
 *  2 băuturi (cafenea, bar, music spot) sau la 3 ore de la ultima vizită. */
export const TOILETS = { womenPer: 100, menPer: 500, urinalPer: 150, useMin: 3, afterDrinks: 2, everyMin: 180, drinkCats: ['cafe', 'music'] as Cat[] }

/** Timpul de așteptare la standuri (P1-2), doar afișare. Ipoteze: la un stand care nu e plin aștepți cât ești servit (~2 minute);
 *  cei care în model renunță la coadă în pasul ăsta ar fi stat la ea, deci minutele cresc cu surplusul pasului față de ritmul de
 *  servire. Surplusul nu se adună de la un pas la altul: cine renunță încearcă în altă parte și ar fi numărat de două ori.
 *  Peste ~30 de minute oamenii nu mai stau: afișăm „peste 30 de minute” (valoarea maxMin + 1). */
export const WAIT = { serviceMin: 2, maxMin: 30, cats: ['food', 'cafe'] as Cat[] }

const CAT_COUNT = {} as Record<Cat, number>
for (const v of VENUES) CAT_COUNT[v.cat] = (CAT_COUNT[v.cat] ?? 0) + 1

/** Cât de tare trage un loc la un moment dat: 0 fără eveniment, urcă în cele 30 de minute dinainte, apoi rămâne la `pull`. */
export function eventPull(events: SimEventDef[], venue: string, min: number): number {
  let best = 0
  for (const e of events) {
    if (e.venue !== venue) continue
    if (min >= e.start && min < e.end) best = Math.max(best, e.pull)
    else if (min >= e.start - 30 && min < e.start) best = Math.max(best, (e.pull * (min - (e.start - 30))) / 30)
  }
  return best
}

/** Atracția unui loc pentru o personalitate la un moment dat. Aceeași formulă pentru simulare și pentru ce vede utilizatorul. */
export function venueWeight(persona: Persona, v: Venue, events: SimEventDef[], min: number): number {
  return ((persona.likes[v.cat] * CAT_SHARE[v.cat]) / CAT_COUNT[v.cat]) * (v.cat === 'scena' ? eventPull(events, v.name, min) : 1)
}

/** Ziua simulată: 16:00 – 03:00, în pași de 5 minute. */
export const DAY = { startMin: h(16), endMin: h(27), stepMin: 5 }
export const STEPS = (DAY.endMin - DAY.startMin) / DAY.stepMin
export const clockOf = (step: number) => {
  const m = DAY.startMin + step * DAY.stepMin
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
export const METERS_PER_UNIT = 0.5
