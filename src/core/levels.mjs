import { CHAPTERS } from './constants.mjs'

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
  [3, 2, 75.4, 'w16 w15 o56 o55 233 x45 254 244 146'],
  [4, 2, 90, 'w14 w54 f36 133 145 125 o32'],
  [3, 2, 90, 'o14 o54 w31 e36 234 125 145'],
  [4, 2, 67.6, 'w02 w62 TL15 TR55 236 f26 f46 132'],
  [3, 3, 90, 'o13 w56 e26 214 233 f36 e35'],
  [4, 2, 90, 'w16 o55 f36 x34 223 243 e26 214 146'],
  [4, 3, 90, 'w16 w15 w56 o55 242 f36 e35 233'],
  [4, 2, 60.8, 'w16 w15 w56 w55 o35 f26 233 146 131'],
  // Glacier
  [3, 2, 117, 'w16R w56 o35 233 146 131 w55 w12'],
  [3, 2, 56.6, 'TR34D w66 w64 e24 o67 314 123 156 w52'],
  [3, 2, 77.4, 'TL33D TR46D BL24 BR15 e36 o42 326 143 125'],
  [3, 2, 90, 'w21B TR44D w32 w43 e45 o33 325 156 f35'],
  [3, 3, 90, 'w27 TR32D w21 TL02 e22 o61 312 154 f37'],
  [3, 3, 65, 'w31 TL33D TR63 w16 o51 364 122'],
  [4, 3, 70.2, 'w05 TR15D BR06 w42 o41 327 112 146'],
  [3, 3, 90, 'BL24D TL05D TR34 w44 e15 347 135 223'],
  // Desert
  [4, 2, 90, 'a36 b13 w33 w34 112 146 154 126 145 w24 w51'],
  [3, 2, 90, 'a57 b35 w55 BL32D w22 TR23 w45 e27 o66 156 234 f26'],
  [3, 2, 39.4, 'a57 b24 w46 TR32D w34 w53 e21 o01 223 133'],
  [3, 2, 90.6, 'a55 b21 TL32D TR22D TL35 TR23 e37 o05 231 142 136'],
  [4, 3, 120, 'a37 b22 w65 TL26D TL27 w42 o33 121 145 f57 132'],
  [4, 3, 119.6, 'a14 b27 BR03 w51 BR21 e16 o46 113 136 f25 133 156'],
  [4, 2, 69.6, 'a26 b43 BR32 TR25D w53 w04 o15 x41 331 352 233 e36 146'],
  [4, 3, 66.8, 'a14 b64 TL05D w22B TR37 BL41 e27 o32 234 252 f16 x46 356 f55 125'],
]

export const levels = data.map(([par,fifoLimit,hintAngle,layout],index) => ({
  id: index+1, chapterId: CHAPTERS[Math.floor(index/8)],
  par, maxBalls: par+2, fifoLimit, hintAngle, ...parse(layout)
}))
