if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  // Sources: server_scripts/petrochemical_works.js with the automation overlay, catalog recipes
  // zero_shift:assembler/petrochem/activate_cracking_catalyst, chemical_reactor/petrochem/{crack_naphtha,polymerize_ethylene,finish_diesel},
  // electrolyzer/petrochem/split_process_water, fluid_solidifier/petrochem/form_polyethylene_plate.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const ks = id => 'gtceu:gregsingularity_' + id
    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }
    function machine(scene, pos, id) {
      scene.world.setBlock(pos, Block.id('gtceu:' + id).with('facing', 'south'), false)
      scene.world.showSection(pos, Facing.DOWN)
      scene.idle(15)
    }
    const top = pos => [pos[0] + 0.5, pos[1] + 1, pos[2] + 0.5]

    event.create(['gtceu:polyethylene_plate', ks('cracking_catalyst'), ks('activated_carrier')])
      .scene('gs_petrochem_polyethylene', tr('From naphtha to polyethylene plates', 'От нафты до полиэтиленовых пластин'), scene => {
        scene.showBasePlate()
        scene.idle(10)
        const assembler = [0, 1, 1], cracker = [1, 1, 3], electrolyzer = [3, 1, 3], reactor = [2, 1, 1], solidifier = [4, 1, 1]

        machine(scene, assembler, 'mv_assembler')
        say(scene, 140, tr('Cracking catalyst: MV assembler, 14 s at 96 EU/t. 2 nickel concentrate, 2 charcoal dust, a strainer mesh, a lining insert and 200 mB distilled water give 3.',
          'Катализатор крекинга: сборщик MV, 14 с при 96 EU/t. 2 никелевых концентрата, 2 угольные пыли, сетка фильтра, вкладыш футеровки и 200 мБ дистиллята дают 3 штуки.'), top(assembler))

        machine(scene, cracker, 'mv_chemical_reactor')
        say(scene, 140, tr('Crack naphtha in an MV chemical reactor: 400 mB naphtha and 1 catalyst give 300 mB ethylene and an activated carrier. 18 s at 96 EU/t.',
          'Крекинг нафты в химреакторе MV: 400 мБ нафты и 1 катализатор дают 300 мБ этилена и активированный носитель. 18 с при 96 EU/t.'), top(cracker))

        machine(scene, electrolyzer, 'mv_electrolyzer')
        say(scene, 130, tr('Oxygen comes from the MV electrolyzer: 1000 mB distilled water gives 2000 mB hydrogen and 1000 mB oxygen in 22 s.',
          'Кислород даёт электролизёр MV: из 1000 мБ дистиллята выходит 2000 мБ водорода и 1000 мБ кислорода за 22 с.'), top(electrolyzer))
        say(scene, 110, tr('Keep the hydrogen: light fuel hydrocracking takes 100 mB per batch.',
          'Водород не выбрасывай: гидрокрекинг лёгкого топлива берёт 100 мБ на партию.'), top(electrolyzer), PonderPalette.GREEN)

        machine(scene, reactor, 'mv_chemical_reactor')
        say(scene, 140, tr('Polymerize in a second reactor: 300 mB ethylene, 100 mB oxygen and the carrier give 288 mB polyethylene. 24 s at 96 EU/t, the carrier is used up.',
          'Полимеризация во втором реакторе: 300 мБ этилена, 100 мБ кислорода и носитель дают 288 мБ полиэтилена. 24 с при 96 EU/t, носитель расходуется.'), top(reactor))
        say(scene, 130, tr('Keep one carrier aside: the diesel recipe needs it in the reactor, but does not use it up.',
          'Отложи один носитель: рецепт дизеля требует его в реакторе, но не расходует.'), top(reactor), PonderPalette.RED)

        machine(scene, solidifier, 'mv_fluid_solidifier')
        scene.showControls(70, top(solidifier), PonderPointing.DOWN).withItem('gtceu:plate_casting_mold')
        say(scene, 140, tr('MV fluid solidifier with a plate casting mold: 288 mB polyethylene gives 1 polyethylene plate in 8 s. The mold stays inside.',
          'Отвердитель MV с формой пластины: из 288 мБ полиэтилена выходит 1 полиэтиленовая пластина за 8 с. Форма остаётся внутри.'), top(solidifier))
        say(scene, 120, tr('Another mold in the solidifier makes another shape or nothing. Check that the plate mold is in.',
          'С другой формой отвердитель сделает другую деталь или не сделает ничего. Проверь, что стоит форма пластины.'), top(solidifier), PonderPalette.RED)
        say(scene, 130, tr('Per plate: 400 mB naphtha, a third of a catalyst batch and 100 mB oxygen. All steps run at 96 EU/t, so they need MV power.',
          'На одну пластину: 400 мБ нафты, треть партии катализатора и 100 мБ кислорода. Все шаги идут при 96 EU/t, нужно питание MV.'), top(reactor))
        say(scene, 120, tr('Ethylene backing up? The polymer reactor has run out of carriers or oxygen. Every crack makes exactly one carrier.',
          'Этилен скапливается? У реактора полимеризации кончились носители или кислород. Каждый крекинг даёт ровно один носитель.'), top(cracker), PonderPalette.RED)
      })
  })
}
