// Colours and forms read off photographs, by map id (see NOTES.md). Buildings that are not listed get
// colours that are common on campus; those are estimates.
export const SCHEMES = [ // cream, weathered white, pale blue-grey
  { wall: 0xdccb9a, trim: 0xe6dfca, base: 0x8c8375 }, { wall: 0xc4bda9, trim: 0xd8d5ca, base: 0x7a6d60 }, { wall: 0xe0cf98, trim: 0xe9e3cf, base: 0x8f7a5c },
  { wall: 0xcfccc0, trim: 0xe0ddd2, base: 0x7d7a74 }, { wall: 0xb9c2c9, trim: 0xdcdfde, base: 0x777a7c }, { wall: 0xd4cbb2, trim: 0xe4dfd0, base: 0x7c786a },
];
const TOWN = [0xcbb892, 0xb9a48c, 0xa9b7ae, 0xc7a78f, 0xd3cdbd, 0x9fb0bd, 0xbfae7a, 0xb58d7c].map(wall => ({ wall, trim: 0xd6d0c0, base: 0x7b7266 })), TIN = { wall: 0xb7a184, trim: 0x8f9294, base: 0x85776a };
export function schemeOf(b, r) { return b.area < 70 && b.nLevels === 1 ? (r() < .5 ? TIN : TOWN[r()*8|0]) : b.unmapped || b.area < 300 ? TOWN[r()*8|0] : SCHEMES[r()*SCHEMES.length|0]; }
const W = (wall, trim = 0xe9e8e2, base = 0x8a877e) => ({ wall, trim, base });
export const STYLE = {
  // Faculty of Fine Arts: white main block (its porch is modelled in art.js); the old single-storey house carries murals
  r14505254: { style: W(0xe6eaea, 0xf0f2f1, 0x8b8f90), veranda: false, court: true, n: 3, nosign: true }, 554384014: { style: W(0xd98a4a, 0xd7c9a2, 0x7c4a3a), veranda: false, n: 1, nosign: true },
  // First Science: white galleries behind red columns, white perforated balustrades
  1095670064: { style: W(0xdedcd3), pier: 0x93392f, rail: 'jali', veranda: true, n: 3, floor: 3.9 },
  // Second Science: the same family, four floors
  1095670065: { style: W(0xdedcd3), pier: 0x8f382e, rail: 'jali', veranda: true, court: true, n: 4, floor: 3.6 },
  // Rabindranath Tagore building: grey-cream bands with solid parapets
  1095670059: { style: W(0xc9c5ba, 0xdad7cd, 0x86837b), veranda: true, court: true, rail: 'solid' },
  // Third Science: white open galleries, solid parapets
  1095670066: { style: W(0xdfe2e3, 0xeceeec, 0x86888a), veranda: true, court: true, rail: 'solid' },
  // Agrani Bank: ochre, IBA: white with a wide columned portico, post office: cream under a blue-grey fascia, cafeteria: white and red
  554378048: { style: W(0xc2aa74, 0xd3c08e, 0x37392f), veranda: false }, 527498518: { style: W(0xe6e8ea, 0xf0f1f1, 0x8a8a88), veranda: false, n: 4, canopy: [6.5, 6] },
  1096904635: { style: W(0xddd6bf, 0x7f97ab, 0x5f646b), veranda: false, n: 1, floor: 3.6 }, 1046815174: { style: W(0xe2e0d8, 0xe9e7df, 0x9a4436), veranda: false, n: 1, floor: 4 },
  // Under construction, floor counts from news reports: bare frame
  x361_587: { frame: true, n: 12, nosign: true }, 1095670073: { frame: true, n: 8, nosign: true },
  // Rajshahi University School: brick red with white bands
  1046802510: { style: W(0x9a5049, 0xd8d0c8, 0x6f4a44), veranda: false, n: 2 },
  // Habibur Rahman Hall: brick-red blocks with a pale ground floor, seen across its pond
  1095670068: { frontAt: [376, -693], style: W(0x864640, 0xcbb1a6, 0xc9bfb4), veranda: false, court: true },
  // Shah Makhdum Hall: blue-grey bands, white sunshades
  1095670077: { style: W(0xa3b0bc, 0xe4e5e2, 0x8a8a86), veranda: false, court: true },
  // Madar Bux Hall: red brick with rows of slim vertical fins
  1095670070: { style: W(0x87403c, 0x8f4a44, 0x6e3733), pier: 0x84403b, veranda: true, court: true },
  // Ameer Ali Hall: long white galleries
  1095670078: { style: W(0xe0dfd8, 0xecebe5, 0xb9b5a9), veranda: true, court: true },
  // Women's halls, after drone and gate photographs (west.js builds the gates and Rokeya Hall's front).
  // Monnujan: white and pale blue; Rokeya: white bands, long galleries, four floors; Khaleda Zia: grey-cream plaster over brick piers
  1089382026: { style: W(0xb9d3df, 0xeef0ee, 0x7f8c93), veranda: true, court: true, rail: 'solid', n: 4 },
  r14505247: { style: W(0xdfe8e6, 0xeef2f0, 0x8a9492), veranda: true, court: true, rail: 'solid', n: 4, noporch: true, nosign: true }, 'x-218_518': { skip: true, n: 1, nosign: true },
  1046802516: { style: W(0x7c2a34, 0x8fb7cc, 0x5b4a48), veranda: false, n: 1 },
  1189593867: { style: W(0xcbbca4, 0xe0dccf, 0x7f4a3d), pier: 0x8a5445, veranda: true, court: true },
  // July-36: grey-blue tower blocks with white solid balconies; the block beside the gate is brick red
  1189588517: { style: W(0x9aa3ab, 0xe6ebee, 0x7d8286), veranda: true, court: true, rail: 'solid', signBg: '#17181a', signFg: '#e4c06a' }, '1189588517_1': { style: W(0x9aa3ab, 0xe6ebee, 0x7d8286), veranda: true, court: true, rail: 'solid' }, '1189588517_2': { style: W(0x93473f, 0xcdb9ae, 0x6a3a34), veranda: false },
  1095670062: { style: W(0xe0d3b0, 0xeee8d6, 0x8a4133), veranda: true, court: true, rail: 'solid' },
  // Tapashi Rabeya: low brick front, weathered cream blocks
  553987348: { style: W(0x8a4f43, 0xcdc4b4, 0x6a3f36), veranda: false, n: 1, signBg: '#a32630', signFg: '#f6f0e4' }, 553987356: { style: W(0xcfc5ae, 0xddd6c4, 0x7d776b), veranda: true }, 553987353: { style: W(0xcfc5ae, 0xddd6c4, 0x7d776b), veranda: true }, 553987355: { style: W(0xcfc5ae, 0xddd6c4, 0x7d776b), veranda: true }, 553987344: { style: W(0xcfc5ae, 0xddd6c4, 0x7d776b), veranda: true },
  // Auditorium: modelled in marks.js
  205107715: { skip: true, n: 2, floor: 4.2, nosign: true },
  // Siraji building: pale violet-blue and white, solid white parapets round two garden courts
  1095670058: { style: W(0xb4bcd2, 0xe9e9e6, 0x8a8a90), veranda: true, court: true, rail: 'solid', n: 4 },
  // Deans Complex: grey-cream, blank walls with perforated panels, flat entrance canopy
  553976142: { frontAt: [50.5, -88.5], style: W(0xcdc4b4, 0xd9d2c4, 0x55524e), veranda: false, n: 3, floor: 3.7, panel: 12, canopy: [4.5, 5] },
  // Model school: the open south side is the front
  553976156: { frontAt: [-185, -188], style: W(0xd6d9d8), veranda: false, n: 1 },
  // Gymnasium: grey concrete, hall with a pitched tin roof (added in marks.js) above a one-storey ring
  554378066: { style: W(0xa9a69d, 0xbab7ae, 0x6f6d68), veranda: false, n: 1, floor: 3.8 },
  // Medical centre: yellow with dark blue trim and barrel vaults (marks.js)
  1046815143: { style: W(0xd9bf78, 0x474a58, 0x33343c), veranda: false, n: 1 }, 1046815142: { style: W(0xdcc47e, 0x474a58, 0x33343c), veranda: false, n: 1 },
  1117638178: { skip: true, n: 1, nosign: true },
  // Central temple: modelled in marks.js
  1046815146: { skip: true, n: 1, nosign: true },
  // Fourth Science: ochre walls, white-framed windows
  r7911373: { style: W(0xd0b98a, 0xdfd2ac, 0x6e6252), veranda: false, court: true, canopy: [7, 7] },
  // Agriculture: white with a projecting centre
  1189583470: { style: W(0xe6e6e3, 0xf1f1ee, 0x8d8c88), veranda: false },
  // Administration building 2: four cream storeys, arched windows behind galleries
  554378059: { style: W(0xe6d49a, 0xf0e6c4, 0x2e3038), veranda: true, arched: true }, 553499557: { style: SCHEMES[2], veranda: false } };
