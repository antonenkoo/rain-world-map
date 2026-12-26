# Rain World Map

Интерактивная карта Rain World и Downpour: регионы, комнаты, существа, жемчужины и предметы для каждого слизнекота.

Карта: https://antonenkoo.github.io/rain-world-map/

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

## Авторы

Основано на [rain-world-downpour-map](https://github.com/Rain-World-Downpour-Map/rain-world-downpour-map.github.io/tree/Release)
(NobleCat57, коммит `3f59813`), форке [rain-world-map](https://github.com/rain-world-map/rain-world-map.github.io) (Henpemaz, порт на 1.9: Dual, иконка и превью: lis).
Код под CC0-1.0. Rain World принадлежит Videocult.

## Архив

[archive/rain-world-interactive-map-2020](archive/rain-world-interactive-map-2020): код первой карты Henpemaz (MIT), с генератором GeoJSON и раскладками модовых регионов. Тайлы в репо не лежат.
