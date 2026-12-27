# Мод «где я сейчас» (черновик)

Не собран и не проверен в игре. Мод только читает состояние игры и отвечает на `http://127.0.0.1:27186/position`, то есть лишь на этом же компьютере:

```json
{"playing": true, "slugcat": "White", "room": "SU_C04", "x": 1200, "y": 340}
```

Собрать (нужен .NET SDK):

```bash
dotnet build mod/src -p:Game="<папка Rain World>"
```

Папку `mod` (с `modinfo.json` и `plugins/MapPosition.dll`) скопировать в `RainWorld_Data/StreamingAssets/mods/rwmap_position` и включить в меню Remix. На карте нажать «Игра». Chrome может спросить разрешение на доступ к локальной сети, его надо дать. В Safari и Firefox не проверено.
