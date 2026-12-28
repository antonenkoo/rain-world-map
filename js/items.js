// Names, short notes and icons for everything the index can contain.
// Russian names follow the wiki and the official translation of the game.
(function (root) {
    'use strict';
    const { tr } = root.Lang;
    // kind: [name, note, English name, English note]
    const ITEMS = {
        DataPearl: ['Жемчужина', 'Обычную можно продать мусорщикам, цветную стоит отнести итератору.', 'Pearl', 'Trade a plain one with scavengers, take a colored one to an iterator.'],
        UniqueDataPearl: ['Цветная жемчужина', 'С историей мира: отнеси итератору, чтобы прочитать.', 'Colored pearl', 'Holds a piece of lore: take it to an iterator to have it read.'],
        HangingPearls: ['Подвешенные жемчужины', 'Украшение у мусорщиков.', 'Hanging pearls', 'Scavenger decoration.'],
        BlueToken: ['Синий жетон', 'Открывает существо или предмет в песочнице.', 'Blue token', 'Unlocks a creature or an item in the sandbox.'],
        GoldToken: ['Золотой жетон', 'Открывает арены.', 'Gold token', 'Unlocks arenas.'],
        RedToken: ['Красный жетон', 'Открывает регион в режиме сафари.', 'Red token', 'Unlocks a region in safari mode.'],
        GreenToken: ['Зелёный жетон', 'Открывает слизнекота для арены.', 'Green token', 'Unlocks a slugcat for the arena.'],
        WhiteToken: ['Белая трансляция', 'Запись переговоров, доступна Мастеру копья.', 'White broadcast', 'A recorded conversation, for Spearmaster only.'],
        DevToken: ['Комментарий разработчиков', 'Виден, если включены комментарии.', 'Developer commentary', 'Visible when commentary is turned on.'],
        GhostSpot: ['Отголосок (эхо)', 'Повышает предел кармы. Обычно сначала нужно побывать рядом и вернуться с достаточной кармой.', 'Echo', 'Raises the karma cap. Usually you have to visit the place first and come back with enough karma.'],
        KarmaFlower: ['Цветок кармы', 'Защищает карму от одной потери. После смерти остаётся там, где ты погиб.', 'Karma flower', 'Protects karma from one loss. After a death it stays where you died.'],
        KarmaShrine: ['Святилище кармы', '', 'Karma shrine', ''],
        DangleFruit: ['Синеплод', 'Еда.', 'Blue fruit', 'Food.'],
        WaterNut: ['Пузыреплод', 'Брось в воду, раскроется и станет едой.', 'Bubble fruit', 'Throw it into water: it opens and becomes food.'],
        SlimeMold: ['Слизевик', 'Еда, ещё и светится.', 'Slime mold', 'Food that also glows.'],
        GooieDuck: ['Гудутка', 'Еда, съедать надо в два укуса.', 'Gooieduck', 'Food, takes two bites.'],
        LillyPuck: ['Лилёк', 'Еда и слабое копьё.', 'Lilypuck', 'Food and a weak spear.'],
        SeedCob: ['Попкорник', 'Открывается копьём, даёт много еды.', 'Popcorn plant', 'Opens with a spear and gives a lot of food.'],
        GlowWeed: ['Светящаяся трава', 'Еда под водой.', 'Glow weed', 'Food under water.'],
        JellyFish: ['Медуза', 'Еда, но живая бьёт током.', 'Jellyfish', 'Food, but a live one shocks.'],
        BigJellyFish: ['Гигантская медуза', 'Опасные щупальца.', 'Giant jellyfish', 'Dangerous tentacles.'],
        DandelionPeach: ['Одуванчиковый персик', 'Еда, замедляет падение.', 'Dandelion peach', 'Food, slows a fall.'],
        NeedleEgg: ['Яйцо лапшемухи', 'Еда, но мать разозлится.', 'Noodlefly egg', 'Food, but the mother gets angry.'],
        ReliableSpear: ['Копьё', 'Появляется здесь постоянно.', 'Spear', 'Always appears here.'],
        FirecrackerPlant: ['Вишнебомба', 'Шум отпугивает хищников.', 'Cherrybomb', 'The noise scares predators away.'],
        PuffBall: ['Споровый мешок', 'Облако спор убивает насекомых.', 'Spore puff', 'The spore cloud kills insects.'],
        FlareBomb: ['Светошумовая граната', 'Ослепляет, убивает пауков.', 'Flashbang', 'Blinds, kills spiders.'],
        BubbleGrass: ['Пузырник', 'Запас воздуха под водой.', 'Bubble weed', 'Spare air under water.'],
        SporePlant: ['Улей', 'Брошенный выпускает пчёл.', 'Beehive', 'Releases bees when thrown.'],
        FlyLure: ['Мышья мята', 'Собирает летучих мышей.', 'Batnip', 'Attracts batflies.'],
        Mushroom: ['Гриб', 'Ненадолго замедляет время.', 'Mushroom', 'Slows time for a moment.'],
        LanternOnStick: ['Фонарь на палке', 'Свет в темноте, тепло для Святого.', 'Lantern on a stick', 'Light in the dark, warmth for Saint.'],
        Lantern: ['Фонарь', 'Свет в темноте, тепло для Святого.', 'Lantern', 'Light in the dark, warmth for Saint.'],
        Hazer: ['Осьминог', 'Выпускает тёмное облако.', 'Hazer', 'Releases a dark cloud.'],
        DeadHazer: ['Мёртвый осьминог', 'Можно съесть.', 'Dead hazer', 'Edible.'],
        VultureGrub: ['Личинка стервятника', 'Призывает стервятника.', 'Vulture grub', 'Calls a vulture.'],
        DeadVultureGrub: ['Мёртвая личинка стервятника', 'Можно съесть.', 'Dead vulture grub', 'Edible.'],
        MoonCloak: ['Плащ Луны', '', "Moon's cloak", ''],
        ScavengerTreasury: ['Сокровищница мусорщиков', 'Возьмёшь чужое, и они обидятся.', 'Scavenger treasury', 'Take what is theirs and they will resent it.'],
        ScavengerOutpost: ['Застава мусорщиков', 'Отдай жемчужину за проход.', 'Scavenger toll', 'Give a pearl to pass.'],
        TradeOutpost: ['Торговец мусорщиков', 'Меняет жемчужины и ценности на вещи.', 'Scavenger merchant', 'Trades items for pearls and valuables.'],
        Corruption: ['Гниль', 'Не подходи к щупальцам.', 'Rot', 'Stay away from the tentacles.'],
        CorruptionTube: ['Гниль в трубе', '', 'Rot tube', ''],
        StuckDaddy: ['Приросшая гниль', 'Хватает щупальцами.', 'Stuck rot', 'Grabs with its tentacles.'],
        RotFlyPaper: ['Липкая гниль', '', 'Rot fly paper', ''],
        ZapCoil: ['Электрокатушка', 'Касание убивает.', 'Zap coil', 'Kills on touch.'],
        Stowaway: ['Спрятник', 'Хищник, прячется на потолке.', 'Stowaway', 'A predator hiding on the ceiling.'],
        TempleGuard: ['Страж', 'Не пропустит с низкой кармой.', 'Guardian', 'Stops you if your karma is low.'],
        HRGuard: ['Страж Рубикона', '', 'Rubicon guardian', ''],
        LightningMachine: ['Генератор молний', 'Бьёт током.', 'Lightning machine', 'Strikes with lightning.'],
    };
    const CREATURES = {
        pink: ['Розовый ящер', 'Pink lizard'], green: ['Зелёный ящер', 'Green lizard'], blue: ['Синий ящер', 'Blue lizard'], white: ['Белый ящер', 'White lizard'], yellow: ['Жёлтый ящер', 'Yellow lizard'], black: ['Чёрный ящер', 'Black lizard'], red: ['Красный ящер', 'Red lizard'], cyan: ['Бирюзовый ящер', 'Cyan lizard'], salamander: ['Саламандра', 'Salamander'],
        caramel: ['Карамельный ящер', 'Caramel lizard'], strawberry: ['Клубничный ящер', 'Strawberry lizard'], eel: ['Ящер-угорь', 'Eel lizard'], train: ['Ящер-поезд', 'Train lizard'],
        centipede: ['Сколопендра', 'Centipede'], smallcentipede: ['Маленькая сколопендра', 'Infant centipede'], centipedesmall: ['Маленькая сколопендра', 'Infant centipede'], redcentipede: ['Красная сколопендра', 'Red centipede'], centiwing: ['Крылоножка', 'Centiwing'], aquacenti: ['Водоножка', 'Aquapede'], aquapede: ['Водоножка', 'Aquapede'],
        scavenger: ['Мусорщик', 'Scavenger'], elitescavenger: ['Элитный мусорщик', 'Elite scavenger'], vulture: ['Стервятник', 'Vulture'], kingvulture: ['Король-стервятник', 'King vulture'], miros: ['Стриж', 'Miros bird'], mirosbird: ['Стриж', 'Miros bird'], mirosvulture: ['Стриж-стервятник', 'Miros vulture'], leviathan: ['Левиафан', 'Leviathan'],
        daddy: ['Отец-долгоног', 'Daddy long legs'], bro: ['Брат-долгоног', 'Brother long legs'], terror: ['Мать-долгоног', 'Mother long legs'], mother: ['Мать-долгоног', 'Mother long legs'], dropbug: ['Спусковёртка', 'Dropwig'], dropwig: ['Спусковёртка', 'Dropwig'], spider: ['Слипоножка', 'Coalescipede'], bigspider: ['Большой паук', 'Big spider'], spitterspider: ['Паук-ядоплюй', 'Spitter spider'], motherspider: ['Паучья мать', 'Mother spider'],
        leech: ['Пиявка', 'Leech'], sealeech: ['Морская пиявка', 'Sea leech'], jungleleech: ['Тропическая пиявка', 'Jungle leech'], polemimic: ['Шестовик', 'Pole plant'], mimic: ['Шестовик', 'Pole plant'], tentacleplant: ['Водоросль-чудовище', 'Monster kelp'], snail: ['Улитка', 'Snail'], eggbug: ['Яичный жук', 'Eggbug'], firebug: ['Огнемуха', 'Firebug'], cicadaa: ['Кальмарокада', 'Squidcada'], cicadab: ['Кальмарокада', 'Squidcada'],
        lanternmouse: ['Фонарная мышь', 'Lantern mouse'], jetfish: ['Крабокатица', 'Jetfish'], tube: ['Червь-крюк', 'Grapple worm'], tubeworm: ['Червь-крюк', 'Grapple worm'], bigneedleworm: ['Лапшемуха', 'Noodlefly'], smallneedleworm: ['Личинка лапшемухи', 'Infant noodlefly'], deer: ['Олень дождя', 'Rain deer'], yeek: ['Ика', 'Yeek'], inspector: ['Инспектор', 'Inspector'], stowaway: ['Спрятник', 'Stowaway'], overseer: ['Наблюдатель', 'Overseer'],
    };
    const key = (k) => k.toLowerCase().replace(/[^a-z]/g, '');
    const creatureNames = (k) => CREATURES[key(k)] || [k, k]; // Russian, English
    const creatureName = (k) => tr(...creatureNames(k));
    const colored = (item) => /Pearl/.test(item[0]) && item[4] && !/^(Broadcast)?Misc\d?$/.test(item[4]);

    // tables come from global.js, passed in so tests can check them.
    function iconFor(kind, extra, tables) {
        if (/Pearl/.test(kind) && tables.pearl_icons[extra]) return tables.pearl_icons[extra];
        for (const t of ['token_icons', 'pearl_icons', 'standard_placed_object_icons', 'mechanical_placed_object_icons', 'icon_by_name', 'decorative_placed_object_icons']) if (tables[t][kind]) return tables[t][kind];
        return '72_unknown';
    }
    function itemNames(item) { // Russian, English
        const [kind, , , , extra] = item;
        if (colored(item)) return ['Цветная жемчужина ' + extra, 'Colored pearl ' + extra];
        if (kind === 'DataPearl') return extra === 'BroadcastMisc' ? ['Жемчужина-трансляция', 'Broadcast pearl'] : ['Обычная жемчужина', 'Plain pearl'];
        const more = /Token$/.test(kind) && extra ? ': ' + extra : '', known = ITEMS[kind];
        return known ? [known[0] + more, known[2] + more] : [kind + more, kind + more];
    }
    const itemName = (item) => tr(...itemNames(item));
    const note = (kind) => (ITEMS[kind] ? tr(ITEMS[kind][1], ITEMS[kind][3]) : '');
    root.Items = { ITEMS, CREATURES, creatureName, creatureNames, iconFor, itemName, itemNames, colored, note };
})(typeof window === 'undefined' ? globalThis : window);
