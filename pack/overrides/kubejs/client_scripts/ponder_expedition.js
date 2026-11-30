if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const pad = 'ad_astra:gregsingularity_launch_pad_tier_1'
    const beacon = 'ad_astra:gregsingularity_navigation_beacon'
    const cylinder = 'ad_astra:gregsingularity_oxygen_cylinder'
    const reinforced = 'ad_astra:gregsingularity_reinforced_oxygen_cylinder'
    function say(scene, ticks, text, at, red) {
      let caption = scene.text(ticks, text, at)
      if (red) caption = caption.colored(PonderPalette.RED)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }
    event.create([cylinder, reinforced, 'gtceu:hv_canner'])
      .scene('gs_expedition_oxygen', tr('Oxygen supply', 'Запас кислорода'), scene => {
        const label = [2.5,1.8,2.5]
        scene.showBasePlate()
        scene.world.setBlock([2,1,2], Block.id('gtceu:hv_canner').with('facing','south'), false)
        scene.world.showSection([2,1,2], Facing.DOWN)
        scene.idle(10)
        say(scene, 90, tr('Bring EU and GregTech oxygen to the HV canner.',
          'Подключи EU и кислород GregTech к консервирующему механизму HV.'), label)
        scene.showControls(70,[2.5,1.9,2.5],PonderPointing.DOWN).withItem(cylinder)
        say(scene, 110, tr('A steel cylinder takes 3000 mB oxygen: 9 s at 384 EU/t.',
          'Стальной баллон вмещает 3000 мБ кислорода: 9 с при 384 EU/t.'), label)
        scene.showControls(70,[2.5,1.9,2.5],PonderPointing.DOWN).withItem(reinforced)
        say(scene, 110, tr('A reinforced cylinder holds 6000 mB. It fills in 14 s at 1920 EU/t.',
          'Усиленный баллон вмещает 6000 мБ. Он заправляется 14 с при 1920 EU/t.'), label)
        say(scene, 110, tr('1920 EU/t is above HV: the reinforced cylinder needs an EV canner.',
          '1920 EU/t выше предела HV: для усиленного баллона нужен механизм EV.'), label, true)
        say(scene, 110, tr('Open the Space tab, put on the full suit and attach the cylinder.',
          'Открой вкладку «Космос», надень полный скафандр и подключи баллон.'), label)
        say(scene, 110, tr('In vacuum the cylinders drain one after another. A second cylinder is your reserve for the way back.',
          'В вакууме баллоны расходуются по очереди. Второй баллон даёт запас на обратный путь.'), label)
        say(scene, 110, tr('No oxygen in vacuum means suffocation. Refill the cylinders before every flight.',
          'Без кислорода в вакууме ты задохнёшься. Заправляй баллоны перед каждым вылетом.'), label, true)
      })
    event.create([pad, beacon, 'gtceu:hv_canner', 'ad_astra:airlock'])
      .scene('gs_expedition_ground_control', tr('Pad, beacon and the return flight', 'Пульт, маяк и обратный рейс'), scene => {
        scene.showBasePlate()
        scene.world.setBlock([1,1,2], 'ad_astra:iron_panel', false)
        scene.world.setBlock([3,1,2], 'ad_astra:iron_panel', false)
        scene.world.showSection([1,1,2], Facing.DOWN)
        scene.world.showSection([3,1,2], Facing.DOWN)
        scene.world.createItemEntity([1.5,2.18,2.5], [0,0,0], Item.of(pad))
        scene.idle(20)
        scene.showControls(65,[1.5,2.3,2.5],PonderPointing.DOWN).withItem(global.gsItemId('lunar_transfer_fuel_bucket'))
        say(scene, 120, tr('The pad takes no pipes and no EU. Fill fuel buckets in a canner and put them into the rocket fuel slot.',
          'Площадке не нужны трубы и EU. Разлей топливо по вёдрам в консервирующем механизме и положи их в слот топлива ракеты.'), [1.5,2.15,2.5])
        say(scene, 110, tr('The pad is remembered when you place it. The destination map opens once you reach flight altitude.',
          'Площадка запоминается при установке. Карта целей откроется после выхода на высоту полёта.'), [1.5,2.15,2.5])
        scene.world.setBlock([3,2,2],beacon,false)
        scene.world.showSection([3,2,2],Facing.DOWN)
        scene.idle(10)
        say(scene, 110, tr('Mark a rescue beacon with an empty hand. It is built in an assembler: 22 s at 384 EU/t.',
          'Отметь спасательный маяк пустой рукой. Маяк собирается в сборщике: 22 с при 384 EU/t.'), [3.5,2.65,2.5])
        scene.showControls(60,[3.5,2.6,2.5],PonderPointing.DOWN).withItem('minecraft:name_tag')
        say(scene, 110, tr('Click the beacon or a pad with a named name tag to give the point its own name in the target list.',
          'Нажми по маяку или площадке биркой с именем, чтобы точка получила своё название в списке целей.'), [3.5,2.65,2.5])
        say(scene, 120, tr('On descent hold Space to brake. To return, refuel the rocket and use a pad of its tier.',
          'При спуске удерживай пробел для торможения. Для возвращения заправь ракету и используй площадку её тира.'), [3.5,2.65,2.5])
        say(scene, 120, tr('A beacon is only a landing point. Without a pad of the rocket tier you cannot launch again.',
          'Маяк лишь точка посадки. Без площадки тира ракеты снова не взлететь.'), [3.5,2.65,2.5], true)
      })
  })
}
