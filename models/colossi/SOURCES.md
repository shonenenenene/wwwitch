# Скульптуры шахты

Исходники нужны только для повторной подготовки геометрии. В игре загружается один локальный `src/shaft/layers/colossi.glb` с двумя сетками, сжатыми Meshopt. Сборка сайта не обращается к музею и фотобанку.

## Cyprus

[Limestone head of a bearded man](https://www.metmuseum.org/art/collection/search/242408), Кипр, начало VI века до н. э. The Metropolitan Museum of Art, The Cesnola Collection, Purchased by subscription, 1874–76, 74.51.2857. [Open Access](https://www.metmuseum.org/hubs/open-access), [каталог сканов](https://github.com/InconsolableCellist/met_scans), [исходная модель](https://api.vntana.com/assets/products/e38e7bc7-2e00-42c4-8232-6a39c89bd7b8/organizations/The-Metropolitan-Museum-of-Art/clients/masters/8eb5cc25-be28-48a5-907e-ec0308dc9eb5.glb).

Скрипт разворачивает координаты музейного скана, объединяет дублирующиеся вершины и упрощает сетку. Плечи, шарнир, резные зрачки и поверхность известняка добавлены в `src/shaft/layers/colossi.ts`.

## Volgograd

[«Родина-мать зовёт!», фотография Дмитрия Анта](https://unsplash.com/photos/man-holding-a-sword-statue-OejrcVZfl60) · [Unsplash License](https://unsplash.com/license) · [исходный кадр 4800 × 3600](https://images.unsplash.com/photo-1588424157150-fb13a23a2101?w=4800&q=94).

Для удалённой точки обзора с набережной сделан фронтальный рельеф. Скрипт извлекает контур с фотографии и переносит светотень складок в координаты и яркость вершин. Снимок не входит в пакет игры.

## Повторная подготовка

Сохранить музейный файл как `handoff.local/242408.glb`. Второй аргумент скрипта — необработанные байты пикселей исходного кадра в порядке BGR24, строки сверху вниз, без заголовка. Например, для ImageMagick и Node из корня проекта

```sh
magick handoff.local/mama.jpg -depth 8 bgr:handoff.local/mama.bgr
node models/colossi/build.mjs handoff.local/242408.glb handoff.local/mama.bgr
node --test tests/deep-scenery.test.mjs
```

## Визуальные ориентиры

- [Профиль копья](https://fireandsteel.ca/products/spear-of-longinus). Геометрия древка, лезвий и проломов строится в `orbitalLance.ts`.
- [Кадр из студии HÖR Berlin](https://www.tsugi.fr/notre-selection-des-meilleures-sessions-hor-en-2023/). Свет, глазурь, плиточные швы и следы воды рассчитываются процедурно в `plungePool.ts`.
