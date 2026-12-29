import { CHAPTERS } from './constants.mjs?v=15'

const types = {
  w: 'wall', o: 'obsidian', f: 'fragile_block', e: 'energy_orb',
  g: 'oneway_gate', u: 'anemone_bumper', p: 'spore_pad', m: 'spore_mine',
  c: 'crystal_prism', h: 'phase_barrier', r: 'rotary_relay', k: 'clock_gear',
  a: 'portal_a', b: 'portal_b', x: 'bomb', 1: 'mob_1', 2: 'mob_2', 3: 'mob_3'
}
export function parse(layout) {
  const tiles = [], items = []
  for (const token of layout.split(' ')) {
    const [,code,x,y,flag] = /^([a-z123]|TL|TR|BL|BR)(\d)(\d)([TBRLDNSEWAvsd0-3]?)$/.exec(token)
    const obj = { id: x+y, type: types[code] ?? 'wedge', x: +x, y: +y }
    if (obj.type === 'wedge') obj.orientation = code
    if (code==='g') obj.orientation=flag
    else if (code==='h') obj.phase=Number(flag)
    else if (code==='r') obj.angle=Number(flag)*45
    else if (flag && obj.type.startsWith('mob_')) {
      if (flag==='A') obj.linkId=flag
      else if (flag==='s') obj.trait='splitter'
      else if (flag==='v' || flag==='d') {
        obj.trait='volatile'
        if (flag==='d') obj.pattern='diagonal'
      } else obj.shieldDir=flag
    } else if (flag) obj.ice_mirror=flag
    if (['wall','wedge','obsidian','fragile_block'].includes(obj.type)) tiles.push(obj)
    else items.push(obj)
  }
  return { tiles, items }
}

// [par, FIFO capacity, first angle in degrees, cell layout]
// Each token encodes kind, column, row and optional permanent mirror side.
const data = [
  // Forest
  [2, 2, 61.8, 'w15 w16 w06 w55 w56 w66 w35 w02 w62 w12 w13 w52 w53 133'],
  [3, 2, 90, 'w15 w16 w05 w55 w56 w65 w02 w03 w04 w62 w63 w64 242 135'],
  [3, 2, 61.4, 'w12 w22 w32 w52 w53 w54 w55 w57 w67 w14 w15 w16 265'],
  [3, 2, 130, 'w36 w35 w34 w33 w23 w16 w17 w07 w57 w67 w52 w62 203'],
  [4, 2, 50, 'w21 w22 w23 w24 w05 w04 w03 w12 w02 w56 w57 w35 w36 263 125'],
  [3, 2, 112.2, 'w46 w56 w66 w04 w14 TL26 BR36 w31 w41 w51 w52 w53 222'],
  [4, 2, 109.4, 'w44 w45 w46 w42 w43 w33 TL23 w16 w15 w14 w66 w67 263 x26 135'],
  [4, 2, 90, 'TL23 w33 w43 w53 w17 w07 w46 w47 w15 w16 w21 w22 w12 w61 w51 w41 255 x36 x25 114'],
  // Lava
  [3, 2, 50, 'TL57 w67 w66 o65 w63 w62 BL23 w13 w12 w26 w27 215 235 w42 w41'],
  [4, 2, 90, 'TL34 w46 TR45 TL33 w14 BR54 w04 w03 w02 253 f36 144 o62 w61 w32 w22'],
  [4, 2, 70.6, 'BR53 TL17 BR16 o52 TR25 w36 w22 TR33 206 x46 255 w12 w11 w21 w51 w61 w35'],
  [4, 2, 55.6, 'w55 w54 w65 w64 w06 w07 w31 w21 w12 w13 w14 w04 w27 w26 w25 TR46 BL36 343 f47'],
  [5, 2, 35.2, 'w67 TL23 BL47 BR13 TL25 TR35 BL22 TR32 254 f57 o12 x16 205 w11 w21 w31 w66 w65'],
  [4, 3, 130, 'w36 w46 w45 w44 w15 w05 w21 w20 w66 w65 w64 w54 w17 w07 342'],
  [5, 3, 55.6, 'w21 w22 w23 BL24 w27 o17 o07 w55 w45 w35 BR53 w43 w33 w57 o67 304 f47'],
  [4, 3, 50, 'o65 TL57 w67 w66 o07 o06 o05 w26 o27 w34 o43 w33 w32 314 235 246 TR12 w11 w10 BL54 w53'],
  // Glacier
  [3, 2, 130, 'w54 w53 w52 w42 w12 w22 BR32 w24 w25L w26 w36 w05 w06 BR07 203 f17'],
  [3, 2, 109.4, 'w34 w35 w36 w54 w55B w57 w67 w11 w12 w22 w32 w13 w03 365 x26 215'],
  [3, 2, 63.4, 'w27 w52 w03 w66L w36 TL47 135 x17 206 w13 o14 BR42 w02 w12 w53 w65 w64 w26'],
  [2, 2, 90, 'TR34D TL14 BL63 TR43 TL03 BR25 BL27 315 324 e36 w55 w02 w01 w11 w41 w42 w65 w54 w64 w17 w07'],
  [4, 3, 55.6, 'w42 w52 w55L w65 TL57 w67 w66 w26 w36 w61 w51 322 f47'],
  [4, 3, 70.6, 'w21 w20 o35 w64 TL45 w31 w22 w12 w02 w07 w06 w05R w04 w66 w67 TL26 w27 o57 324 x46 255'],
  [4, 3, 50, 'w57 w67 TL35 w36R w04 w05 w03 w13 w55 w54 w53 w52 w51 w61 w62 w63 333 x26 215'],
  [4, 3, 124.4, 'o67 o66 w62 w61 w51 w35 w25 w15 w05 w13 w03 w47T w57 w07 w17 TL16 355 236 f27'],
  // Desert
  [3, 3, 106.2, 'a35 b56 w21 w22 w23 w13 w27 w17 w07 w06 BL44 w54B w64 BR65 TL51 w52 w62 w63 BL53 304'],
  [3, 3, 61.6, 'a47 b42 w61 w02 w62 w03 BR13 o64 w54 w44 BR27 w17 BL24 BR34D w15 w16 w31 w51 w04 TR41 311'],
  [4, 3, 109.4, 'a16 b32 w52 w42 w47 w46 TL23D w24 w05 w15 w14 w02 w12 365 x26 235'],
  [4, 3, 90, 'a47 b41 w21 w11 w05 w15 w12 w02 w54 w53 w43 w36 w26 w16 BL17D 362 x57 266'],
  [4, 3, 124.4, 'a15 b34 w55 w12 w45 TL63 TL04D 353 f27 144 o23 w22 w21 w31 w41 w03 w02 w56 w65'],
  [4, 3, 61.6, 'a36 b55 TR32 BL22 w44 w43 TR53D w13 w03 w02 w12 w27 o17 o07 BR66 w06 w05 w45 364 x47 257'],
  [5, 3, 90, 'a15 b36 w13 w14 w24 BL17D BR27 w67 w57 o47 f37 w22 w21 w31 w41 w51 304'],
  [6, 3, 112.4, 'a47 b15 BL17 o16 w06 o05 BR26 w32 o31 w61 w62 w51 o52 o42 w35 w36B 313 x56 265'],
]

export const levels = data.map(([par,fifoLimit,hintAngle,layout],index) => ({
  id: index+1, chapterId: CHAPTERS[Math.floor(index/8)],
  par, maxBalls: par+2, fifoLimit, hintAngle, ...parse(layout)
}))

// [layout, verified three-star route in degrees, optional tutorial key].
// Mob flags: compass = shield, v/d = burst (cross/diagonal), s = split, A = pair.
// Gate suffix = free direction, barrier = parity, relay = 45° steps.
const expansion = [
  // Sunken Temple
  ['w02 w03 w13 TL23 TR43 w53 w63 w62 w06 w16 w56 w66 g36N 232 115', [90, 113.4], 'gate'],
  ['w01 w11 TL12 TR52 w51 w61 w32 w33 w65 w66 w05 w06 g26N 214 u36 227', [93.2, 113.4], 'bumper'],
  ['w01 w11 w51 w61 TL23 TR43 w06 w16 w56 w66 g36N 232 114E u46 244', [90, 81.4, 113.4], 'shield'],
  ['w01 w02 w12B TL22 w54 w55 w65 w16 w17 w07 g46N 243 136S g25W 247', [130, 125, 86.8, 132.8]],
  ['w15 w16 w06 w55 w56 w66 w02 w12B w52 w62 TL23 TR43 g37N 333 134N', [80, 90, 82.2]],
  ['w02 TL12 w01 w34 w35 w36B w55 w65 w66 w17 w07 g26N 213N u46 e47 357', [108.4, 66.4]],
  ['w12 w22 TL23 w52 w53 w54 w66 w67 w07 w06 g37N 133S 215 a46 b25 u14 x04 216 103', [35.8, 38.4, 121.8, 71.6]],
  ['w01 w11 TL12 w05 w06 w16 w56 w66 w65 TR52 w51 w61 g37N u36 114N 154E e35 x23 327 347', [100.2, 86.8, 67.2, 93.2]],
  // Mushroom Caves
  ['w12 w13 TL23 TR43 w53 w52 w06 w16 w56 w66 p36 f34 332 115', [90, 113.4], 'pad'],
  ['w01 w02 TL12 TR52 w62 w61 w35 w34 w06 w16 w56 w66 p26 214S m45 242', [74.2, 110], 'mine'],
  ['w02 w12 TL22 TR42 w52 w62 w06 w07 w17 BR16 BL56 w57 w67 w66 w30 w40 w20 p36 m34 114v 154 331 155 215', [90, 66.6], 'volatile'],
  ['w05 w14B TL25 TR45 w55 w65 w02 e26 w52 w62 p37 136v 316 356 m33 231 115S', [90, 123.8, 124.6]],
  ['w01 w11 w51 w61 w35 w34 w16R w06 w56 w66 p26 m24 f23 221 m44 341 154v 115', [68.4, 103.8, 113.4]],
  ['w02 w03 w13 TL23 TR43 w53 w63 w62 w06 w16 w56 w66 a36 b32 m31 111v 151v 115 f24 255 p46', [90, 66.6, 113.4]],
  ['w02 TL12 w01 w34 w35 w36 w55 w65 w66 w17 w07 p26 124S m22 f32 342 m45 252 144v', [74.4, 108.6, 104.8]],
  ['w02 w03R w62 w63 TL24 TR44 w06 w07 w67 w66 a37 b33 m32 112v 152v 216 356 f14 x54 164 145 225 p27 131S', [67.4, 133.8, 134.4]],
  // Crystal Citadel
  ['w02 o12 TL22 TR42 o52 w62 w06 w16 w56 w66 c36 113 153', [90], 'prism'],
  ['w01 w11 w51 w61 w34 w33 w06 w16 w56 w66 TL22 TR42 c36 h241 h440 113 153', [91.8, 88.2], 'phase'],
  ['w02 w12 TL22 TR42 w52 w62 w06 w05 w07 BR16 BL56 w67 w65 w66 w30 w40 w20 c36 h231 h430 114s 154 233', [61.8, 62.2, 94.2], 'splitter'],
  ['w03 w13 w52 w63 TL22 TR42 w07 w17 w57 w67 136s 114 153 131 h350 a46 b32', [73.2, 111.8, 85.8]],
  ['w12 w22 w42 w52 w05 TL15 TR55 w64 w34 c26 h251 124 244 e46 w65L 116 123', [114.2, 75.4]],
  ['w01 w10 TL23 w05 w06 w16 w56 w66 w65 TR43 w50 w61 a37 b34 c33 h241 113 153 m32 212 252', [76.6, 80, 69.4]],
  ['w12 w13 w52 w53 TL23 TR43 w06 w16 w56 w66 136s 114v 154s h340 224 m44 241', [118.2, 91, 116]],
  ['w02 w10 TL21 TR41 w50 w62 w06 w07R w05 BR16 BL56 w57 w67 w66 c36 h231 117 h430 114s 154v m34 215 251 224', [147.8, 103]],
  // Clock Tower
  ['w02 w12 w51 w62 TL23 TR43 w06 w16 w56 w66 r351 155 115', [90, 113.4], 'relay'],
  ['w01 w11 w51 w61 w32 w33 w65 w66 w05 w06 k36 r252 h340 155 114 247', [112.2, 86.8, 62.4], 'gear'],
  ['w01 o12 TL21 TR41 o52 w61 w06 w16 w56 w66 c36 113A 153A 155', [90, 66.6], 'twins'],
  ['w02 w12 w52 w62 w05 w06 w07 w17 BR16 BL56 w57 w67 w66 w65 w30 w40 w20 w10 w50 TL22 TR42 211A 251A r361 k45 314 254 m31 124v', [100.6, 90]],
  ['w02 w10 TL03 TR63 w50 w62 w07 w17 w57 w67 a37 b35 c34 h451 111A 151A 115 155 k36', [62.6, 117.4, 89]],
  ['w01 w02 TL23 w05 w06 w16 w56 w66 w65 TR43 w62 w61 r351 155v 152A 112A 115 k34 m32 145v 127', [61.8, 64.6]],
  ['w02 w03 w13 TL23 TR43 w53 w63 w62 w06 w16 w56 w66 a37 b31 132v 112A 152A k35 r261 c46 115 155', [60.8, 103.8, 75]],
  ['w01 w02 TL23D w05 w06 w16R w56 w66 w65 TR43D w62 w61 a37 b34 c33 h361 112A 152A 215 255 r261 m32 k46 w30B 117 257', [141, 115.6, 80, 66.6]],
]
for (const [layout,solution,tip] of expansion) {
  const id=levels.length+1, par=solution.length
  levels.push({id,chapterId:CHAPTERS[Math.floor((id-1)/8)],par,maxBalls:par+2,
    fifoLimit:3,solution,hintAngle:solution[0],tip,...parse(layout)})
}
