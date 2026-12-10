// Textul paginii „Povestea FLOW”. Se editează aici, fără să atingi pagina.
// `todo` = loc liber: povestea e a echipei și nu se inventează. Ce e scris deja vine din jurnalul proiectului (CLAUDE.md),
// din design/realism-festivaluri.md și design/sensibilitate-flow.md; dacă se schimbă modelul, se schimbă și cifrele de aici.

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
      ['9 decembrie', 'FLOW ocolește doar zonele „Foarte aglomerat” și propune locuri din aceeași categorie: vânzările trec de pe minus pe zero.'],
      ['10 decembrie', 'Simularea devine mai realistă: capacități din suprafața reală, cozi la intrare, la standuri și la toalete, mers pe alei și zece stiluri de a alege.'],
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
      'După schimbările din 9 decembrie și modelul mai realist din 10 decembrie, FLOW scurtează timpul în zone foarte aglomerate cu 25%, nu cu 59% ca la început.',
      'Cu FLOW renunță mai mulți oameni la coadă: îi trimitem spre standuri libere, iar acelea se umplu. Raportăm cifra așa cum iese.',
    ],
    todo: 'Cu vorbele voastre: ce a fost cel mai greu și ce ați face altfel.',
  },
  {
    title: 'Ce urmează',
    facts: [
      'De cerut organizatorilor: intrările pe oră la porți, capacitatea autorizată a zonelor și a porților de ieșire.',
      'Biletele vândute pe concert și plățile cashless, agregate pe stand.',
      'Cum pleacă oamenii spre parcări și autobuz.',
      'Permisiunea scrisă pentru nume și hartă.',
    ],
    todo: 'Ce vreți să devină FLOW.',
  },
]

/** Rezultatele modelului (setările implicite din 10.12.2026, cu REALISM și STYLES; o rulare completă din 10.12): media pe
 *  5 rulări, față de aceeași seară fără FLOW. Plaja cu mai puțini utilizatori: design/sensibilitate-flow.md.
 *  `good` spune doar în ce parte a mers; nu se colorează cu verde sau roșu, acelea sunt culorile de stare. */
export const RESULTS: { value: string; label: string; good: boolean }[] = [
  { value: '−25,0%', label: 'timp petrecut de oameni în zone „Foarte aglomerat”, când 40% au aplicația (cu 10–20%, doar −4…−13%)', good: true },
  { value: '17,1 min', label: 'cu cât înainte află operatorul că o zonă trece de 85%', good: true },
  { value: '3,6%', label: 'eroarea medie a estimării din senzorii simulați, pe zonă', good: true },
  { value: '+0,2%', label: 'vânzări: practic neschimbate', good: true },
  { value: '+88,6%', label: 'vânzări pierdute la coadă: cei trimiși spre standuri libere le umplu', good: false },
  { value: '+23%', label: 'de câte ori o zonă trece de 85%: FLOW nu le rărește, le scurtează', good: false },
]

/** Aceleași măsuri pe cele patru scenarii. */
export const SCENARIOS = {
  head: ['Festival', 'Seară fără festival', 'Weekend rock', 'Seară cu headliner'],
  rows: [
    ['Timp în zone „Foarte aglomerat”', '−25,0%', '−17,1%', '−26,4%', '−25,0%'],
    ['Avansul alertei, minute', '17,1', '16,9', '18,3', '17,1'],
    ['Vânzări, cu reduceri', '+0,2%', '+0,7%', '−0,2%', '+0,1%'],
    ['Vânzări pierdute la coadă', '+88,6%', '+32,5%', '+70,4%', '+88,6%'],
    ['Timp la coada de ieșire', '−3%', '−10%', '−1%', '−40%'],
  ],
}
