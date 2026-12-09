// Descrieri și meniuri DEMONSTRATIVE pentru locurile de pe hartă. Sunt scrise de noi după numele și
// categoria locului, nu luate de la NIBIRU sau de la branduri: produsele și prețurile sunt inventate.
import type { Cat, Venue } from './world'

export type Menu = [item: string, lei: number][]

const BAR: Menu = [['Bere', 14], ['Cocktail', 32], ['Limonadă', 16], ['Apă', 8]]

// Prima potrivire din nume câștigă.
const FOOD: [RegExp, string, Menu][] = [
  [/pizza|domino|trenta/, 'Pizza la felie sau întreagă, scoasă din cuptor pe loc.', [['Pizza Margherita', 38], ['Pizza Diavola', 44], ['Felie de pizza', 15], ['Limonadă', 16]]],
  [/churros|donut|waffle|vafe|sweet|baklava|cannol|ice cream|popcorn|bâlci/, 'Ceva dulce, de luat din mers.', [['Porție clasică', 22], ['Porție cu topping', 28], ['Înghețată', 15], ['Apă', 8]]],
  [/burg|vitium|meat|bbq/, 'Burgeri și carne la grătar, făcute la comandă.', [['Burger clasic', 42], ['Cheeseburger dublu', 54], ['Cartofi prăjiți', 16], ['Limonadă', 16]]],
  [/chicken|kfc/, 'Pui crocant, la bucată sau în meniu.', [['Crispy strips', 32], ['Aripioare picante', 36], ['Meniu sandviș', 44], ['Suc', 12]]],
  [/greek|ikaria/, 'Bucătărie grecească: gyros, souvlaki și salate.', [['Gyros', 36], ['Souvlaki', 40], ['Salată grecească', 30]]],
  [/noodles|bao|japanos/, 'Mâncare asiatică gătită la wok.', [['Noodles cu pui', 40], ['Bao, 3 bucăți', 38], ['Edamame', 18]]],
  [/taco|sombrero/, 'Mâncare mexicană, de mâncat în picioare.', [['Taco, 3 bucăți', 36], ['Burrito', 40], ['Nachos', 26]]],
  [/doner|shaorm|pleșcavi|mici|jambon|transalpina|krust|kranz|cartof|rumenit/, 'Grătar și mâncare de stradă.', [['Mici, 4 bucăți', 28], ['Pleșcaviță', 34], ['Shaorma', 34], ['Cartofi prăjiți', 16]]],
  [/./, 'Stand de mâncare din Food Corner.', [['Meniul zilei', 45], ['Gustare', 25], ['Băutură', 12]]],
]

const PLACES: [RegExp, string][] = [
  [/hype play/, 'Sală de jocuri și experiențe interactive.'],
  [/parc de distracții/, 'Carusel, roată și jocuri pentru toate vârstele.'],
  [/muzeul planetelor/, 'Plimbare în aer liber printre planete uriașe.'],
  [/roata/, 'Roată panoramică, cu vedere peste stațiune și mare.'],
  [/space theatre/, 'Proiecții sub cupolă.'],
  [/tiroliana/, 'Tiroliană peste promenadă.'],
  [/reptile/, 'Expoziție de reptile.'],
  [/stand-up/, 'Sală de stand-up comedy.'],
  [/gaming|lounge/, 'Calculatoare și console, la oră.'],
  [/tattoo/, 'Tatuaje temporare și permanente.'],
  [/codițe/, 'Codițe împletite pe loc.'],
]

const BY_CAT: Record<Cat, string> = {
  scena: 'Scenă de concerte. Vezi ce cântă în tabul Program.',
  experienta: 'Experiență din stațiune.',
  sport: 'Teren deschis, se joacă pe rând.',
  music: 'Music spot cu DJ și bar.',
  food: '',
  cafe: 'Bar cu băuturi reci și cocktailuri.',
  fashion: 'Magazin de haine și accesorii pe Fashion Street.',
  partener: 'Standul unui partener: jocuri, mostre și premii.',
}

export function venueInfo(v: Venue): { about: string; menu?: Menu } {
  const name = v.name.toLowerCase()
  if (v.cat === 'food') {
    const [, about, menu] = FOOD.find(([re]) => re.test(name))!
    return { about, menu }
  }
  if (v.cat === 'cafe')
    return /coffee|kaf|5 to go|book/.test(name)
      ? { about: 'Cafea de specialitate și ceva de ronțăit.', menu: [['Espresso', 10], ['Cappuccino', 14], ['Latte rece', 18], ['Croissant', 12]] }
      : { about: BY_CAT.cafe, menu: BAR }
  if (v.cat === 'music') return { about: BY_CAT.music, menu: BAR }
  return { about: PLACES.find(([re]) => re.test(name))?.[1] ?? BY_CAT[v.cat] }
}
