# Rain World Map

Интерактивная карта Rain World и Downpour: регионы, комнаты, существа, жемчужины и предметы для каждого слизнекота.

Карта: https://antonenkoo.github.io/rain-world-map/

## Что умеет

- Понятные слои: убежища, ворота с кармой, жемчужины, токены, эхо, еда, предметы, опасности.
- Поиск по комнатам, предметам и существам на русском и английском.
- Маршрут между любыми комнатами, в том числе через регионы: короче, безопаснее или через убежища. Правый клик по карте или кнопки в карточке: «Я здесь», «Хочу сюда».
- Поиск места по скриншоту: вставь картинку, перетащи на карту или выбери файл. Считается в браузере.
- Чёткие картинки комнат при приближении, слой можно выключить.
- Живая позиция из запущенной игры через мод: собран, в игре ещё не проверен, как поставить, написано в [mod](mod/README.md).
- Все регионы сразу: кнопка «Все регионы» показывает регионы слизнекота рядом, с настоящими комнатами, воротами и маршрутом. Нажатие или приближение открывает регион. Раскладку и картинки собирает `tools/build_world.py`.
- Русский и английский язык, поиск понимает оба. Названия взяты из Rain World Wiki и официального перевода игры. Тексты: `js/i18n.js`, `js/items.js`, справка: `js/index-ru.js`.
- Чтение файла `sav`: ставит тебя в последнее убежище и отмечает собранное. Файл читается только в браузере.

## Запуск локально

```bash
python3 -m http.server 8000
```

Сборки нет, это обычные HTML, JS и [Leaflet](https://leafletjs.com). Деплой: GitHub Pages из ветки `main`.

## Откуда данные

Тайлы и `region.json` грузятся из репозиториев
[antonenkoo/vanilla-1.9.07b](https://github.com/antonenkoo/vanilla-1.9.07b) и
[antonenkoo/msc-1.9.07b](https://github.com/antonenkoo/msc-1.9.07b), ветка `v1.9.07b` (версия игры 1.9.07b, без The Watcher).
Это форки одноимённых репозиториев [NobleCat57](https://github.com/NobleCat57), чтобы карта не зависела от оригиналов.
Около 6,4 ГБ и 344 тысяч файлов, поэтому данные лежат отдельно: лимит GitHub Pages 1 ГБ.

Чёткие картинки комнат лежат в [rain-world-rooms](https://github.com/antonenkoo/rain-world-rooms), собирает их `tools/build_rooms.py`. Графика принадлежит Videocult.

Списки комнат, переходов, кармы ворот и предметов лежат в `data/index`. Пересобрать их по установленной игре:

```bash
python3 tools/build_index.py "<игра>/RainWorld_Data/StreamingAssets" --cache /tmp/rw-regions
```

## Авторы

Основано на [rain-world-downpour-map](https://github.com/Rain-World-Downpour-Map/rain-world-downpour-map.github.io/tree/Release)
(NobleCat57, коммит `3f59813`), форке [rain-world-map](https://github.com/rain-world-map/rain-world-map.github.io) (Henpemaz, порт на 1.9: Dual, иконка и превью: lis).
Код под CC0-1.0. Rain World принадлежит Videocult.

## Архив

[archive/rain-world-interactive-map-2020](archive/rain-world-interactive-map-2020): код первой карты Henpemaz (MIT), с генератором GeoJSON и раскладками модовых регионов. Тайлы в репо не лежат.
