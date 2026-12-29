# Графика игры · версия 13

Манифест содержит 112 WebP. К 68 исходным изображениям добавлены
44 файла для четырёх новых тем и восьми интерактивных объектов.
Новые фоны сохранены с качеством 88, остальные новые изображения с качеством 94.
У всех четырёх новых рамок прозрачны внешние углы и центральный проём.
Для стен и полов новых тем используются процедурные материалы.

**Общий вес** — 4 017 022 байт, включая 4 014 200 байт изображений и 2 822 байт манифеста.

## Назначение

- Красная кнопка Play используется в меню продолжения, при переходе к следующему уровню и на метках видео. Общий ключ `ui/ad_badge` сохранён.
- Пушка и счётчик шаров используют один спрайт для каждого биома. Голубой шар `ui/orb_icon` закреплён за пустыней, зелёный за лесом, огненный за лавой, ледяной за ледниками.
- Золотые кольца с кристаллом обозначают орб +1. Фиолетовый камень с шипами поглощает выстрел. Камень с расколом разрушается. Альтернативный вариант лавовой стены чередуется с основным по координатам клетки.
- У лесных противников первый слот занимает красный бес, второй — зелёный в шлеме, третий — фиолетовый король. Бейджи ×2 и ×3 показывают требуемый множитель удара.

## Таблица соответствий

| Исходный JPEG | Файл игры | Размер, пикс. | Байт |
|---|---|---:|---:|
| `1.jpeg` | `assets/tiles/forest_floor_a.webp` | 160×160 | 3 728 |
| `2.jpeg` | `assets/tiles/forest_floor_b.webp` | 160×160 | 3 362 |
| `3.jpeg` | `assets/tiles/forest_wall.webp` | 160×160 | 4 810 |
| `4.jpeg` | `assets/tiles/forest_wedge.webp` | 160×160 | 3 492 |
| `5.jpeg` | `assets/tiles/lava_floor_a.webp` | 160×160 | 5 878 |
| `6.jpeg` | `assets/tiles/lava_floor_b.webp` | 160×160 | 5 246 |
| `7.jpeg` | `assets/tiles/lava_wall.webp` | 160×160 | 7 146 |
| `8.jpeg` | `assets/tiles/lava_wedge.webp` | 160×160 | 4 534 |
| `9.jpeg` | `assets/tiles/glacier_floor_a.webp` | 160×160 | 6 368 |
| `10.jpeg` | `assets/tiles/glacier_floor_b.webp` | 160×160 | 5 850 |
| `11.jpeg` | `assets/tiles/glacier_wall.webp` | 160×160 | 6 994 |
| `12.jpeg` | `assets/tiles/glacier_wedge.webp` | 160×160 | 4 492 |
| `13.jpeg` | `assets/tiles/desert_floor_a.webp` | 160×160 | 4 388 |
| `14.jpeg` | `assets/tiles/desert_floor_b.webp` | 160×160 | 4 182 |
| `15.jpeg` | `assets/tiles/desert_wall.webp` | 160×160 | 5 240 |
| `16.jpeg` | `assets/tiles/desert_wedge.webp` | 160×160 | 3 060 |
| `Gemini_Generated_Image_1ea6889d7d7deb26.jpeg` | `assets/frames/frame_forest.webp` | 384×384 | 30 126 |
| `Gemini_Generated_Image_1ea6889d7d7deb26 (1).jpeg` | `assets/frames/frame_lava.webp` | 384×384 | 23 400 |
| `Gemini_Generated_Image_1ea6889d7d7deb26 (2).jpeg` | `assets/frames/frame_glacier.webp` | 384×384 | 26 616 |
| `Gemini_Generated_Image_1ea6889d7d7deb26 (3).jpeg` | `assets/frames/frame_desert.webp` | 384×384 | 30 282 |
| `Gemini_Generated_Image_2884346bdb99e664.jpeg` | `assets/tiles/lava_wall_alt.webp` | 160×160 | 8 118 |
| `Gemini_Generated_Image_42c8c385eb4232d5.jpeg` | `assets/cannons/base_forest.webp` | 256×256 | 22 070 |
| `Gemini_Generated_Image_42c8c385eb4232d5 (1).jpeg` | `assets/cannons/base_glacier.webp` | 256×256 | 21 812 |
| `Gemini_Generated_Image_42c8c385eb4232d5 (2).jpeg` | `assets/cannons/base_lava.webp` | 256×256 | 20 220 |
| `Gemini_Generated_Image_42c8c385eb4232d5 (3).jpeg` | `assets/cannons/base_desert.webp` | 256×256 | 24 148 |
| `Gemini_Generated_Image_6641651b174ab387 (3).jpeg` | `assets/objects/fragile_block.webp` | 160×160 | 6 610 |
| `Gemini_Generated_Image_943a3197b6ff7f30.jpeg` | `assets/ui/ad_badge.webp` | 192×192 | 9 940 |
| `Gemini_Generated_Image_943a3197b6ff7f30 (1).jpeg` | `assets/ui/star_empty.webp` | 190×192 | 7 228 |
| `Gemini_Generated_Image_943a3197b6ff7f30 (2).jpeg` | `assets/ui/star_full.webp` | 192×187 | 7 250 |
| `Gemini_Generated_Image_943a3197b6ff7f30 (3).jpeg` | `assets/ui/btn_pause.webp` | 192×192 | 21 592 |
| `Gemini_Generated_Image_98147482b573b903.jpeg` | `assets/mobs/desert_1.webp` | 224×186 | 12 068 |
| `Gemini_Generated_Image_98147482b573b903 (1).jpeg` | `assets/mobs/desert_2.webp` | 224×203 | 13 776 |
| `Gemini_Generated_Image_98147482b573b903 (2).jpeg` | `assets/mobs/desert_3.webp` | 167×224 | 12 504 |
| `Gemini_Generated_Image_9873824bd82ef485.jpeg` | `assets/tiles/obsidian_wall.webp` | 160×160 | 9 442 |
| `Gemini_Generated_Image_9c89dfec4dbaa581.jpeg` | `assets/objects/portal_b.webp` | 256×256 | 20 290 |
| `Gemini_Generated_Image_9c89dfec4dbaa581 (1).jpeg` | `assets/objects/energy_orb.webp` | 256×225 | 21 132 |
| `Gemini_Generated_Image_9c89dfec4dbaa581 (2).jpeg` | `assets/objects/ice_mirror.webp` | 256×66 | 6 434 |
| `Gemini_Generated_Image_9dcd58493ba7010b.jpeg` | `assets/bg/bg_forest.webp` | 1280×720 | 99 844 |
| `Gemini_Generated_Image_9dcd58493ba7010b (1).jpeg` | `assets/bg/bg_lava.webp` | 1280×720 | 79 172 |
| `Gemini_Generated_Image_9dcd58493ba7010b (2).jpeg` | `assets/bg/bg_glacier.webp` | 1280×720 | 93 700 |
| `Gemini_Generated_Image_9dcd58493ba7010b (3).jpeg` | `assets/bg/bg_desert.webp` | 1280×720 | 110 878 |
| `Gemini_Generated_Image_d67bba3831018a1c.jpeg` | `assets/bg/bg_forest_mobile.webp` | 720×1280 | 79 326 |
| `Gemini_Generated_Image_d67bba3831018a1c (1).jpeg` | `assets/bg/bg_lava_mobile.webp` | 720×1280 | 63 670 |
| `Gemini_Generated_Image_d67bba3831018a1c (2).jpeg` | `assets/bg/bg_glacier_mobile.webp` | 720×1280 | 70 460 |
| `Gemini_Generated_Image_d67bba3831018a1c (3).jpeg` | `assets/bg/bg_desert_mobile.webp` | 720×1280 | 92 156 |
| `Gemini_Generated_Image_da5e5d6ecbd52123.jpeg` | `assets/ui/btn_undo.webp` | 192×192 | 18 180 |
| `Gemini_Generated_Image_da5e5d6ecbd52123 (1).jpeg` | `assets/ui/btn_hint.webp` | 192×192 | 15 586 |
| `Gemini_Generated_Image_da5e5d6ecbd52123 (2).jpeg` | `assets/ui/btn_super.webp` | 192×192 | 28 770 |
| `Gemini_Generated_Image_da5e5d6ecbd52123 (3).jpeg` | `assets/ui/btn_restart.webp` | 192×192 | 27 788 |
| `Gemini_Generated_Image_dd56ef42dc10ff0a.jpeg` | `assets/mobs/forest_1.webp` | 204×224 | 10 640 |
| `Gemini_Generated_Image_dd56ef42dc10ff0a (1).jpeg` | `assets/mobs/forest_2.webp` | 187×224 | 11 694 |
| `Gemini_Generated_Image_dd56ef42dc10ff0a (2).jpeg` | `assets/mobs/forest_3.webp` | 224×222 | 13 890 |
| `Gemini_Generated_Image_dd56ef42dc10ff0a (3).jpeg` | `assets/objects/bomb.webp` | 210×256 | 11 756 |
| `Gemini_Generated_Image_e3b245f92a5f5ce2.jpeg` | `assets/mobs/glacier_1.webp` | 224×219 | 10 902 |
| `Gemini_Generated_Image_e3b245f92a5f5ce2 (1).jpeg` | `assets/mobs/glacier_2.webp` | 193×224 | 13 526 |
| `Gemini_Generated_Image_e3b245f92a5f5ce2 (2).jpeg` | `assets/mobs/glacier_3.webp` | 200×224 | 12 008 |
| `Gemini_Generated_Image_eec059410deddad1.jpeg` | `assets/cannons/barrel_forest.webp` | 189×256 | 12 896 |
| `Gemini_Generated_Image_eec059410deddad1 (1).jpeg` | `assets/cannons/barrel_desert.webp` | 136×256 | 11 924 |
| `Gemini_Generated_Image_eec059410deddad1 (2).jpeg` | `assets/cannons/barrel_glacier.webp` | 155×256 | 11 680 |
| `Gemini_Generated_Image_eec059410deddad1 (3).jpeg` | `assets/cannons/barrel_lava.webp` | 202×256 | 13 730 |
| `Gemini_Generated_Image_eee4cd49c66fa6ef.jpeg` | `assets/ui/orb_icon.webp` | 191×192 | 11 210 |
| `Gemini_Generated_Image_eee4cd49c66fa6ef (1).jpeg` | `assets/ui/orb_icon_forest.webp` | 191×192 | 10 674 |
| `Gemini_Generated_Image_eee4cd49c66fa6ef (2).jpeg` | `assets/ui/orb_icon_glacier.webp` | 191×192 | 10 376 |
| `Gemini_Generated_Image_f550e8b81e286c2e.jpeg` | `assets/mobs/lava_1.webp` | 193×224 | 10 660 |
| `Gemini_Generated_Image_f550e8b81e286c2e (1).jpeg` | `assets/mobs/lava_2.webp` | 181×224 | 12 210 |
| `Gemini_Generated_Image_f550e8b81e286c2e (2).jpeg` | `assets/mobs/lava_3.webp` | 203×224 | 12 264 |
| `Gemini_Generated_Image_fa0fd439b1a5622a.jpeg` | `assets/objects/portal_a.webp` | 256×256 | 20 348 |
| `Gemini_Generated_Image_fa0fd439b1a5622a (1).jpeg` | `assets/ui/orb_icon_lava.webp` | 191×192 | 10 224 |
| `Gemini_Generated_Image_21e00f5b14523eb1 (3).jpeg` | `assets/bg/bg_sunken.webp` | 1280×720 | 206 360 |
| `Gemini_Generated_Image_21e00f5b14523eb1 (2).jpeg` | `assets/bg/bg_mushroom.webp` | 1280×720 | 167 488 |
| `Gemini_Generated_Image_21e00f5b14523eb1 (1).jpeg` | `assets/bg/bg_crystal.webp` | 1280×720 | 208 928 |
| `Gemini_Generated_Image_21e00f5b14523eb1.jpeg` | `assets/bg/bg_clockwork.webp` | 1280×720 | 235 784 |
| `Gemini_Generated_Image_42143e28d3e00c5c (3).jpeg` | `assets/bg/bg_sunken_mobile.webp` | 720×1280 | 230 086 |
| `Gemini_Generated_Image_42143e28d3e00c5c (2).jpeg` | `assets/bg/bg_mushroom_mobile.webp` | 720×1280 | 163 556 |
| `Gemini_Generated_Image_42143e28d3e00c5c (1).jpeg` | `assets/bg/bg_crystal_mobile.webp` | 720×1280 | 205 198 |
| `Gemini_Generated_Image_42143e28d3e00c5c.jpeg` | `assets/bg/bg_clockwork_mobile.webp` | 720×1280 | 206 432 |
| `Gemini_Generated_Image_d473daf49f6eac0b (3).jpeg` | `assets/ui/orb_icon_sunken.webp` | 128×128 | 10 380 |
| `Gemini_Generated_Image_d473daf49f6eac0b (2).jpeg` | `assets/ui/orb_icon_mushroom.webp` | 128×128 | 10 144 |
| `Gemini_Generated_Image_d473daf49f6eac0b (1).jpeg` | `assets/ui/orb_icon_crystal.webp` | 128×128 | 10 302 |
| `Gemini_Generated_Image_d473daf49f6eac0b.jpeg` | `assets/ui/orb_icon_clockwork.webp` | 128×128 | 11 616 |
| `Gemini_Generated_Image_3b7a6e0a16e586b7 (3).jpeg` | `assets/cannons/barrel_sunken.webp` | 117×256 | 16 558 |
| `Gemini_Generated_Image_3b7a6e0a16e586b7 (2).jpeg` | `assets/cannons/barrel_mushroom.webp` | 106×256 | 16 540 |
| `Gemini_Generated_Image_3b7a6e0a16e586b7 (1).jpeg` | `assets/cannons/barrel_crystal.webp` | 127×256 | 19 294 |
| `Gemini_Generated_Image_3b7a6e0a16e586b7.jpeg` | `assets/cannons/barrel_clockwork.webp` | 118×256 | 18 808 |
| `Gemini_Generated_Image_07d04bd406defda8 (3).jpeg` | `assets/cannons/base_sunken.webp` | 256×256 | 35 014 |
| `Gemini_Generated_Image_07d04bd406defda8 (2).jpeg` | `assets/cannons/base_mushroom.webp` | 256×256 | 32 360 |
| `Gemini_Generated_Image_07d04bd406defda8 (1).jpeg` | `assets/cannons/base_crystal.webp` | 256×256 | 36 440 |
| `Gemini_Generated_Image_07d04bd406defda8.jpeg` | `assets/cannons/base_clockwork.webp` | 256×256 | 35 388 |
| `Gemini_Generated_Image_33b14e6fb2423f09 (3).jpeg` | `assets/frames/frame_sunken.webp` | 384×384 | 53 484 |
| `Gemini_Generated_Image_33b14e6fb2423f09 (2).jpeg` | `assets/frames/frame_mushroom.webp` | 384×384 | 60 628 |
| `Gemini_Generated_Image_33b14e6fb2423f09 (1).jpeg` | `assets/frames/frame_crystal.webp` | 384×384 | 41 252 |
| `Gemini_Generated_Image_33b14e6fb2423f09.jpeg` | `assets/frames/frame_clockwork.webp` | 384×384 | 44 044 |
| `Gemini_Generated_Image_18d6f386e052e88c (3).jpeg` | `assets/mobs/sunken_1.webp` | 224×175 | 17 648 |
| `Gemini_Generated_Image_18d6f386e052e88c (2).jpeg` | `assets/mobs/sunken_2.webp` | 200×224 | 21 950 |
| `Gemini_Generated_Image_18d6f386e052e88c (1).jpeg` | `assets/mobs/sunken_3.webp` | 224×210 | 22 848 |
| `Gemini_Generated_Image_18d6f386e052e88c.jpeg` | `assets/objects/oneway_gate.webp` | 256×100 | 14 108 |
| `Gemini_Generated_Image_e81471cc25b8d707 (3).jpeg` | `assets/mobs/mushroom_1.webp` | 208×224 | 19 156 |
| `Gemini_Generated_Image_e81471cc25b8d707 (2).jpeg` | `assets/mobs/mushroom_2.webp` | 224×223 | 24 806 |
| `Gemini_Generated_Image_e81471cc25b8d707 (1).jpeg` | `assets/mobs/mushroom_3.webp` | 152×224 | 18 828 |
| `Gemini_Generated_Image_e81471cc25b8d707.jpeg` | `assets/objects/spore_pad.webp` | 251×256 | 29 412 |
| `Gemini_Generated_Image_85f166032681564f (3).jpeg` | `assets/mobs/crystal_1.webp` | 208×224 | 19 646 |
| `Gemini_Generated_Image_85f166032681564f (2).jpeg` | `assets/mobs/crystal_2.webp` | 223×224 | 24 200 |
| `Gemini_Generated_Image_85f166032681564f (1).jpeg` | `assets/mobs/crystal_3.webp` | 204×224 | 28 678 |
| `Gemini_Generated_Image_85f166032681564f.jpeg` | `assets/objects/crystal_prism.webp` | 239×256 | 34 328 |
| `Gemini_Generated_Image_2282d15bc10992a2 (3).jpeg` | `assets/mobs/clockwork_1.webp` | 206×224 | 20 428 |
| `Gemini_Generated_Image_2282d15bc10992a2 (2).jpeg` | `assets/mobs/clockwork_2.webp` | 221×224 | 25 768 |
| `Gemini_Generated_Image_2282d15bc10992a2 (1).jpeg` | `assets/mobs/clockwork_3.webp` | 224×221 | 29 234 |
| `Gemini_Generated_Image_2282d15bc10992a2.jpeg` | `assets/objects/rotary_relay.webp` | 256×256 | 34 412 |
| `Gemini_Generated_Image_a984bc1b8558c266.jpeg` | `assets/objects/clock_gear.webp` | 256×256 | 37 154 |
| `Gemini_Generated_Image_a984bc1b8558c266 (1).jpeg` | `assets/objects/spore_mine.webp` | 256×246 | 31 166 |
| `Gemini_Generated_Image_a984bc1b8558c266 (2).jpeg` | `assets/objects/anemone_bumper.webp` | 256×213 | 24 596 |
| `Gemini_Generated_Image_a984bc1b8558c266 (3).jpeg` | `assets/objects/phase_barrier.webp` | 256×113 | 13 780 |
