import { CHAPTERS } from './constants.mjs?v=5'

const types = {
  w: 'wall', o: 'obsidian', f: 'fragile_block', e: 'energy_orb',
  a: 'portal_a', b: 'portal_b', x: 'bomb', 1: 'mob_1', 2: 'mob_2', 3: 'mob_3'
}
export function parse(layout) {
  const tiles = [], items = []
  for (const token of layout.split(' ')) {
    const [,code,x,y,ice] = /^([a-z123]|TL|TR|BL|BR)(\d)(\d)([TBRLD]?)$/.exec(token)
    const obj = { id: x+y, type: types[code] ?? 'wedge', x: +x, y: +y }
    if (obj.type === 'wedge') obj.orientation = code
    if (ice) obj.ice_mirror = ice
    if (['wall','wedge','obsidian','fragile_block'].includes(obj.type)) tiles.push(obj)
    else items.push(obj)
  }
  return { tiles, items }
}

// [par, FIFO capacity, first angle in degrees, cell layout]
// Each token encodes kind, column, row and optional permanent mirror side.
const data = [
  // Forest
  [2, 2, 61.8, 'w16 w15 w56 w55 w35 133 w12 w52'],
  [2, 2, 90, 'w13 w53 w32 135 133 146 154'],
  [3, 2, 66.8, 'TL15 w37 136 w12 w22 w52 w54 126 146'],
  [3, 2, 118.2, 'w16 w15 w56 w55 242 135 133'],
  [4, 2, 61.8, 'w16 w15 w56 w55 242 222'],
  [4, 3, 74.2, 'w16 w15 w56 w55 w35 x33 232 243 123 126 146'],
  [2, 3, 65, 'TR54 w37 x35 234 x25 114 126'],
  [4, 3, 104.6, 'w16 w15 w56 w55 233 x25 213 x14 223 142'],
  // Lava
  [3, 2, 50, 'TL57 o55 TL67 w63 BL23 w26 215 235 TR12 w42'],
  [4, 2, 90, 'TL34 w46 TR45 TL33 w14 BR54 w04 TR03 253 f36 144 o62'],
  [4, 2, 70.6, 'BR53 TL17 BR16 o52 TR25 w36 w22 TR33 206 x46 255'],
  [4, 2, 91, 'w54 BR65 TL35 TL53 BL16 BL56 264 e45 355 o21 w12 x26 225'],
  [5, 2, 35.2, 'w67 TL23 BL47 BR13 TL25 TR35 BL22 TR32 254 f57 o12 x16 205'],
  [4, 2, 70.6, 'TL26 BR56 BR42 TL63 w14 BL06 w07 o34 w27 205 x46 255'],
  [4, 3, 124.4, 'w17 BL23 w52 TL53 o64 BL44 222 235 f27 TR15 w62'],
  [4, 3, 50, 'o65 TL57 w07 w26 w34 o43 314 235 246 TR12 BL54'],
  // Glacier
  [3, 2, 90, 'BL45B BR47 TL27 w17 w42 BL13 w64 TL43 326 f36'],
  [4, 2, 55.6, 'BL23 w56 TR16 TL62 TR45D w27 TL36 324 f47 o12 x17 226'],
  [3, 2, 63.4, 'w27 w52 w03 w66L w36 TL47 335 x17 216 o14 BR42'],
  [3, 2, 90, 'TR34D TL14 BL63 TR43 TL03 BR25 BL27 315 324 116 e36 f37 w55'],
  [3, 3, 91, 'w47 w24 TR55D BR56 TL35 o12 w26 w03 346 245'],
  [5, 3, 120, 'TL27 w53 w03 TL35D BR47 BR52 356 o12 345 f46'],
  [4, 3, 90, 'TR36D w04 TL27 w47 BL26 TR32 313 o34 w53 f37 BR64'],
  [4, 3, 91, 'TR35 BR46 w12 w64 TR47 TR27 TL36D w65 353 x16 225 o43 f26 w21'],
  // Desert
  [3, 2, 119.4, 'a27 b24 TL13D BR43 BL44 w45 w35 w12 w53 TR05 315 223 o63 f46 x56 265'],
  [3, 2, 90, 'a35 b43 TL25 TL61 w14 TL04 BL63L 324 253 f36 w32 o55 TR16'],
  [3, 2, 70.6, 'a26 b33 BR61 w35 BL22D BR20 w43 341 TL14 w54 o15 x46 255'],
  [3, 2, 109.4, 'a57 b42 w55 BL23 TR35 BL45B w13 TR43 w41 350 351 x26 215 TL16 o24'],
  [4, 3, 124.4, 'a15 b34 w55 w12 w45 TL63 BL40 TL04D BL50 353 f27 144 o23'],
  [4, 3, 109.4, 'a46 b33 w65 w54 BL34D TR50 BR43 w64 w44 352 o23 x26 215 w14'],
  [5, 3, 55.6, 'a46 b45 BL54 BR12 w24 TR43D BL13 BR03 341 322 f47 o35 w52 x26 215'],
  [5, 3, 67.6, 'a15 b33 TR44 TL54 w62 BL13 o10 w23R BR50 w42 353 263 f46 TL16 x26 325'],
]

export const levels = data.map(([par,fifoLimit,hintAngle,layout],index) => ({
  id: index+1, chapterId: CHAPTERS[Math.floor(index/8)],
  par, maxBalls: par+2, fifoLimit, hintAngle, ...parse(layout)
}))
