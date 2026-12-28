import { CHAPTERS } from './constants.mjs?v=10'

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
