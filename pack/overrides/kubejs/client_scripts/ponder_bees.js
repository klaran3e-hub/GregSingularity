if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  // Sources: server_scripts/forestry_progression.js (hand recipes for bee house and apiary), forestry_gate.js (HV report gate),
  // gtxfa_progression.js (electric apiaries, comb gates, inactive modules), startup_scripts/gtxfa_apiary_automation.js,
  // recipe graph gtxfa:centrifuge/gtceu_centrifuge/iron_comb and gtxfa:assembler/lv_electric_apiary.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const report = 'gtceu:gregsingularity_hv_commissioning_report'
    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }
    function place(scene, pos, block, from) {
      scene.world.setBlock(pos, block, false)
      scene.world.showSection(pos, from || Facing.DOWN)
      scene.idle(15)
    }
    const top = pos => [pos[0] + 0.5, pos[1] + 1, pos[2] + 0.5]

    event.create(['forestry:bee_house', 'forestry:apiary', 'gtxfa:lv_electric_apiary', 'gtxfa:hv_electric_apiary'])
      .scene('gs_bees_apiary', tr('From the bee house to the electric apiary', 'От пчелиного домика до электрической пасеки'), scene => {
        scene.showBasePlate()
        scene.idle(10)
        const house = [1, 1, 2], apiary = [3, 1, 2], electric = [2, 1, 2]
        scene.world.setBlocks([0, 1, 0, 0, 1, 4], 'minecraft:dandelion', false)
        scene.world.setBlocks([4, 1, 0, 4, 1, 4], 'minecraft:poppy', false)

        place(scene, house, 'forestry:bee_house')
        say(scene, 120, tr('The bee house is crafted by hand early: slabs, planks, wooden joints and one comb. Catch wild hives with a scoop.',
          'Пчелиный домик собирается вручную в начале игры: плиты, доски, деревянные шипы и одни соты. Дикие ульи собирай сачком.'), top(house))
        scene.world.showSection([0, 1, 0, 0, 1, 4], Facing.DOWN)
        scene.world.showSection([4, 1, 0, 4, 1, 4], Facing.DOWN)
        scene.idle(15)
        say(scene, 120, tr('Put a princess and a drone inside. The bees need their flowers nearby and a climate they accept.',
          'Положи внутрь принцессу и трутня. Пчёлам нужны их цветы рядом и подходящий климат.'), top(house))
        say(scene, 110, tr('Queen does nothing? Check the flowers first: without them the hive will not work.',
          'Королева не работает? Сначала проверь цветы: без них улей стоит.'), top(house), PonderPalette.RED)

        place(scene, apiary, 'forestry:apiary')
        say(scene, 120, tr('The apiary is also hand-crafted: a bee house, two untreated frames, slabs and joints. Frames in it speed up production.',
          'Пасека тоже собирается вручную: пчелиный домик, две простые рамки, плиты и шипы. Рамки в ней ускоряют работу.'), top(apiary))

        scene.showControls(80, top(apiary), PonderPointing.DOWN).withItem(report)
        say(scene, 150, tr('The Forestry machines, the bee chest, the analyzer and the alveary open at HV. They respond only after the HV commissioning report has been in your inventory once.',
          'Машины Forestry, пчелиный сундук, анализатор и улей-альвеарий открываются на HV. Они откликаются, только если протокол приёмки HV хотя бы раз побывал у тебя в инвентаре.'), top(apiary), PonderPalette.RED)

        scene.world.hideSection(house, Facing.UP)
        scene.idle(15)
        place(scene, electric, Block.id('gtxfa:lv_electric_apiary').with('facing', 'south'))
        say(scene, 140, tr('LV, MV and HV electric apiaries are built at HV: assembler, 100 s at 480 EU/t, 900 mB lubricant, the HV report stays inside. EV and up need their own tier.',
          'Электропасеки LV, MV и HV собираются на HV: сборщик, 100 с при 480 EU/t, 900 мБ смазки, протокол HV остаётся внутри. Для EV и выше нужен их собственный тир.'), top(electric))
        say(scene, 130, tr('Pipes can load it: the first slot takes one princess or queen, the second takes drones. Take combs out from the output.',
          'Загружать её можно трубами: первый слот принимает одну принцессу или королеву, второй трутней. Соты забирай с выхода.'), top(electric))
        say(scene, 130, tr('Of the GTXFA modules only the flower module works in this version. Climate, lifespan and production modules do nothing.',
          'Из модулей GTXFA в этой версии работает только модуль цветов. Модули климата, срока жизни и производства ничего не делают.'), top(electric), PonderPalette.RED)
      })

    event.create(['gtxfa:iron_comb', 'gtceu:hv_centrifuge'])
      .scene('gs_bees_combs', tr('Resource combs in the GregTech centrifuge', 'Ресурсные соты в центрифуге GregTech'), scene => {
        scene.showBasePlate()
        scene.idle(10)
        const centrifuge = [2, 1, 2], label = [2.5, 2, 2.5]
        place(scene, centrifuge, Block.id('gtceu:hv_centrifuge').with('facing', 'south'))
        say(scene, 120, tr('Resource combs from GTXFA bees are processed only in the GregTech centrifuge. The Forestry centrifuge gives no metal from them.',
          'Ресурсные соты пчёл GTXFA перерабатываются только в центрифуге GregTech. Центрифуга Forestry металла из них не даёт.'), label)
        scene.showControls(70, label, PonderPointing.DOWN).withItem('gtxfa:iron_comb')
        say(scene, 140, tr('Iron comb: 10 s at 480 EU/t, so an HV centrifuge. Put the HV commissioning report and 100 mB molten iron in as well.',
          'Железные соты: 10 с при 480 EU/t, значит центрифуга HV. Вместе с ними положи протокол приёмки HV и 100 мБ расплавленного железа.'), label)
        say(scene, 130, tr('The report and the 100 mB of iron are not used up. They only prove that you already make this metal.',
          'Протокол и 100 мБ железа не расходуются. Они лишь подтверждают, что ты уже производишь этот металл.'), label, PonderPalette.GREEN)
        const out = scene.world.createItemEntity([2.5, 2.2, 2.5], [0, 0.05, 0], Item.of('forestry:beeswax'))
        say(scene, 150, tr('Per comb: 55 mB honey and 5 mB molten iron every time, beeswax 80% of the time, iron dust 1%, small dust 5% and tiny dust 20%.',
          'С каждых сот: всегда 55 мБ мёда и 5 мБ расплавленного железа, воск в 80% случаев, железная пыль 1%, малая пыль 5% и крошечная 20%.'), label)
        scene.world.removeEntity(out)
        say(scene, 130, tr('Comb sits in the centrifuge and nothing happens? The sample fluid or the report is missing, or the machine tier is too low.',
          'Соты лежат в центрифуге, а работа не идёт? Не хватает жидкости-образца или протокола, либо у станка слишком низкий тир.'), label, PonderPalette.RED)
        say(scene, 130, tr('Each comb follows the era of its material: copper and tin at HV, titanium and tungsten at EV, up to naquadria and neutronium at UV.',
          'Каждые соты привязаны к эпохе своего материала: медь и олово на HV, титан и вольфрам на EV и так до наквадрии и нейтрония на UV.'), label)
        say(scene, 120, tr('Solid-only combs like coal or quartz take a sample item instead: one piece of that resource stays in the machine.',
          'Соты без жидкости, например угольные или кварцевые, требуют образец: в станке остаётся один предмет этого ресурса.'), label)
      })
  })
}
