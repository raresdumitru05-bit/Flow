// Textul paginii „Povestea FLOW”. Se editează aici, fără să atingi pagina.
// `todo` = loc liber: povestea e a echipei și nu se inventează. Ce e scris deja vine din jurnalul proiectului (CLAUDE.md)
// și din design/rezultate-flow-v2.md; dacă se schimbă modelul, se schimbă și cifrele de aici.

export interface Chapter {
  title: string
  /** De scris de echipă. */
  todo?: string
  /** Loc pentru o fotografie a echipei. */
  photo?: string
  /** Fapte din jurnalul proiectului: dată și ce s-a întâmplat. */
  log?: [string, string][]
  /** Fapte din documentele proiectului. */
  facts?: string[]
  /** Aici intră cifrele modelului. */
  results?: boolean
}

export const CHAPTERS: Chapter[] = [
  {
    title: 'Ideea',
    todo: 'Cum a pornit ideea. Trei sau patru fraze, la persoana întâi: unde erați, ce ați văzut, cine a zis primul „hai să facem asta”.',
    photo: 'Echipa, la lucru',
  },
  {
    title: 'De ce',
    todo: 'Ce v-a făcut să construiți FLOW și pentru cine. O întâmplare adevărată dintr-o mulțime spune mai mult decât o definiție.',
  },
  {
    title: 'Cum a crescut',
    log: [
      ['7 decembrie', 'Am măsurat o stare afișată mai stabilă: se schimbă mai rar, dar vânzările scad cu încă o jumătate de punct.'],
      ['8 decembrie', 'FLOW nu mai decide pe adevărul modelului, ci pe o estimare din senzori simulați.'],
      ['8 decembrie', 'Alertele anunță doar câți oameni trebuie, nu pe toată lumea din zonă.'],
      ['8 decembrie', 'Harta trece pe date reale: conturul, aleile și peluzele din OpenStreetMap.'],
      ['10 decembrie', 'Aplicația primește paginile de azi.'],
    ],
    todo: 'Ce s-a întâmplat în jurul acestor date: nopțile, certurile, momentul în care a mers prima oară.',
    photo: 'O captură veche a aplicației',
  },
  { title: 'Ce spune modelul', results: true },
  {
    title: 'Ce n-a mers',
    facts: [
      'Mecanismul a fost corectat de trei ori după rezultate: dozare pe zonă, coduri limitate pe stand, fără standuri pline.',
      'O reparație care părea logică a ieșit mai slab la măsurare și a fost scoasă din cod.',
      'În toate scenariile, FLOW costă puțin la vânzări. Raportăm cifra așa cum iese.',
    ],
    todo: 'Cu vorbele voastre: ce a fost cel mai greu și ce ați face altfel.',
  },
  {
    title: 'Ce urmează',
    facts: [
      'De cerut organizatorilor: capacitatea autorizată a zonelor și a porților de ieșire.',
      'Biletele vândute pe concert și plățile cashless, agregate pe stand.',
      'Cum pleacă oamenii spre parcări și autobuz.',
      'Permisiunea scrisă pentru nume și hartă.',
    ],
    todo: 'Ce vreți să devină FLOW.',
  },
]

/** Rezultatele modelului (design/rezultate-flow-v2.md, 8.12.2026): media pe 5 rulări, față de aceeași seară fără FLOW.
 *  `good` spune doar în ce parte a mers; nu se colorează cu verde sau roșu, acelea sunt culorile de stare. */
export const RESULTS: { value: string; label: string; good: boolean }[] = [
  { value: '−58,7%', label: 'timp petrecut de oameni în zone „Foarte aglomerat”', good: true },
  { value: '18,6 min', label: 'cu cât înainte află operatorul că o zonă trece de 85%', good: true },
  { value: '3,8%', label: 'eroarea medie a estimării din senzori, pe zonă', good: true },
  { value: '−1,1%', label: 'vânzări: FLOW costă puțin', good: false },
  { value: '+9,1%', label: 'vânzări pierdute la coadă', good: false },
  { value: '+5%', label: 'de câte ori o zonă trece de 85%: FLOW nu le rărește, le scurtează', good: false },
]

/** Aceleași măsuri pe cele patru scenarii. */
export const SCENARIOS = {
  head: ['Festival', 'Seară fără festival', 'Weekend rock', 'Seară cu headliner'],
  rows: [
    ['Timp în zone „Foarte aglomerat”', '−58,7%', '−41,8%', '−42,1%', '−58,7%'],
    ['Avansul alertei, minute', '18,6', '17,6', '18,5', '18,6'],
    ['Vânzări, cu reduceri', '−1,1%', '−1,8%', '−1,2%', '−1,2%'],
    ['Vânzări pierdute la coadă', '+9,1%', '+0,7%', '+2,5%', '+9,1%'],
    ['Timp la coada de ieșire', '−13%', '0%', '−10%', '−44%'],
  ],
}
