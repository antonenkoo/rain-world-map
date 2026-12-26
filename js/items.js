// Names, short notes and icons for everything the index can contain.
(function (root) {
    'use strict';
    const ITEMS = {
        DataPearl: ['Жемчужина', 'Обычную можно продать сборщикам, цветную стоит отнести итератору.'], UniqueDataPearl: ['Цветная жемчужина', 'С историей мира: отнеси итератору, чтобы прочитать.'],
        HangingPearls: ['Подвешенные жемчужины', 'Украшение у сборщиков.'],
        BlueToken: ['Синий токен', 'Открывает существо или предмет в песочнице.'], GoldToken: ['Золотой токен', 'Открывает арены.'], RedToken: ['Красный токен', 'Открывает регион в режиме сафари.'],
        GreenToken: ['Зелёный токен', 'Открывает слизнекота для арены.'], WhiteToken: ['Белая трансляция', 'Запись переговоров, доступна Копьеносцу.'], DevToken: ['Комментарий разработчиков', 'Виден, если включены комментарии.'],
        GhostSpot: ['Эхо', 'Повышает предел кармы. Обычно сначала нужно побывать рядом и вернуться с достаточной кармой.'],
        KarmaFlower: ['Цветок кармы', 'Защищает карму от одной потери. После смерти остаётся там, где ты погиб.'], KarmaShrine: ['Святилище кармы', ''],
        DangleFruit: ['Синий плод', 'Еда.'], WaterNut: ['Пузырчатый плод', 'Брось в воду, раскроется и станет едой.'], SlimeMold: ['Слизевик', 'Еда, ещё и светится.'], GooieDuck: ['Липкая утка', 'Еда, съедать надо в два укуса.'],
        LillyPuck: ['Лиллипак', 'Еда и слабое копьё.'], SeedCob: ['Попкорн', 'Открывается копьём, даёт много еды.'], GlowWeed: ['Светящаяся водоросль', 'Еда под водой.'], JellyFish: ['Медуза', 'Еда, но живая бьёт током.'],
        BigJellyFish: ['Большая медуза', 'Опасные щупальца.'], DandelionPeach: ['Одуванчиковый персик', 'Еда, замедляет падение.'], NeedleEgg: ['Яйцо лапшемухи', 'Еда, но мать разозлится.'],
        ReliableSpear: ['Копьё', 'Появляется здесь постоянно.'], FirecrackerPlant: ['Петарды', 'Шум отпугивает хищников.'], PuffBall: ['Споровик', 'Облако спор убивает насекомых.'], FlareBomb: ['Световая бомба', 'Ослепляет, убивает пауков.'],
        BubbleGrass: ['Пузырчатая трава', 'Запас воздуха под водой.'], SporePlant: ['Улей', 'Брошенный выпускает пчёл.'], FlyLure: ['Приманка для летучек', 'Собирает летучих мышек.'], Mushroom: ['Гриб', 'Ненадолго замедляет время.'],
        LanternOnStick: ['Фонарь на палке', 'Свет в темноте, тепло для Святого.'], Lantern: ['Фонарь', 'Свет в темноте, тепло для Святого.'], Hazer: ['Чернильник', 'Выпускает тёмное облако.'], DeadHazer: ['Мёртвый чернильник', 'Можно съесть.'],
        VultureGrub: ['Личинка стервятника', 'Призывает стервятника.'], DeadVultureGrub: ['Мёртвая личинка стервятника', 'Можно съесть.'], MoonCloak: ['Плащ Луны', ''],
        ScavengerTreasury: ['Сокровищница сборщиков', 'Возьмёшь чужое, и они обидятся.'], ScavengerOutpost: ['Застава сборщиков', 'Отдай жемчужину за проход.'], TradeOutpost: ['Торговец', 'Меняет жемчужины и ценности на вещи.'],
        Corruption: ['Гниль', 'Не подходи к щупальцам.'], CorruptionTube: ['Гниль в трубе', ''], StuckDaddy: ['Приросшая гниль', 'Хватает щупальцами.'], RotFlyPaper: ['Липкая гниль', ''], ZapCoil: ['Электрокатушка', 'Касание убивает.'],
        Stowaway: ['Безбилетник', 'Хищник, прячется на потолке.'], TempleGuard: ['Страж храма', 'Не пропустит с низкой кармой.'], HRGuard: ['Страж Рубикона', ''], LightningMachine: ['Генератор молний', 'Бьёт током.'],
    };
    const CREATURES = {
        pink: 'Розовая ящерица', green: 'Зелёная ящерица', blue: 'Синяя ящерица', white: 'Белая ящерица', yellow: 'Жёлтая ящерица', black: 'Чёрная ящерица', red: 'Красная ящерица', cyan: 'Голубая ящерица', salamander: 'Саламандра',
        caramel: 'Карамельная ящерица', strawberry: 'Клубничная ящерица', eel: 'Угревая ящерица', centipede: 'Многоножка', smallcentipede: 'Маленькая многоножка', centipedesmall: 'Маленькая многоножка', redcentipede: 'Красная многоножка', centiwing: 'Летучая многоножка',
        aquacenti: 'Водная многоножка', aquapede: 'Водная многоножка', scavenger: 'Сборщик', elitescavenger: 'Элитный сборщик', vulture: 'Стервятник', kingvulture: 'Королевский стервятник', miros: 'Мирос', mirosbird: 'Мирос', train: 'Ящерица-поезд', mirosvulture: 'Мирос-стервятник', leviathan: 'Левиафан',
        daddy: 'Папочка-длинноножка', bro: 'Братец-длинноножка', terror: 'Ужас-длинноножка', mother: 'Мать-длинноножка', dropbug: 'Падальник', dropwig: 'Падальник', spider: 'Паук', bigspider: 'Большой паук', spitterspider: 'Плюющийся паук', motherspider: 'Паук-мать',
        leech: 'Пиявка', sealeech: 'Морская пиявка', jungleleech: 'Джунглевая пиявка', polemimic: 'Ложный шест', mimic: 'Ложный шест', tentacleplant: 'Монстр-водоросль', snail: 'Улитка', eggbug: 'Яйцежук', firebug: 'Огненный жук', cicadaa: 'Сквидкада', cicadab: 'Сквидкада',
        lanternmouse: 'Фонарная мышь', jetfish: 'Реактивная рыба', tube: 'Крюк-червь', tubeworm: 'Крюк-червь', bigneedleworm: 'Лапшемуха', smallneedleworm: 'Малёк лапшемухи', deer: 'Дождевой олень', yeek: 'Йик', inspector: 'Инспектор', stowaway: 'Безбилетник', overseer: 'Надзиратель',
    };
    const key = (k) => k.toLowerCase().replace(/[^a-z]/g, '');
    const creatureName = (k) => CREATURES[key(k)] || k;
    const colored = (item) => /Pearl/.test(item[0]) && item[4] && !/^(Broadcast)?Misc\d?$/.test(item[4]);

    // tables come from global.js, passed in so tests can check them.
    function iconFor(kind, extra, tables) {
        if (/Pearl/.test(kind) && tables.pearl_icons[extra]) return tables.pearl_icons[extra];
        for (const t of ['token_icons', 'pearl_icons', 'standard_placed_object_icons', 'mechanical_placed_object_icons', 'icon_by_name', 'decorative_placed_object_icons']) if (tables[t][kind]) return tables[t][kind];
        return '72_unknown';
    }
    function itemName(item) {
        const [kind, , , , extra] = item;
        if (colored(item)) return 'Цветная жемчужина ' + extra;
        if (kind === 'DataPearl') return extra === 'BroadcastMisc' ? 'Жемчужина-трансляция' : 'Обычная жемчужина';
        const name = (ITEMS[kind] || [kind])[0];
        return /Token$/.test(kind) && extra ? name + ': ' + extra : name;
    }
    root.Items = { ITEMS, creatureName, iconFor, itemName, colored, note: (kind) => (ITEMS[kind] || [])[1] || '' };
})(typeof window === 'undefined' ? globalThis : window);
