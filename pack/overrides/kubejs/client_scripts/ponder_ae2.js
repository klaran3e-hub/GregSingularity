if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    event.create('ae2:pattern_provider').scene(
      'gtibd_ae2_fluid_order',
      tr('Washing fibre on an ME order', 'Промывка волокна по заказу ME'),
      scene => {
        const provider = [1, 1, 2]
        const bath = [2, 1, 2]
        const output = [3, 1, 2]
        const providerLabel = [1.5, 2, 2.5]
        const bathLabel = [2.5, 2, 2.5]
        const outputLabel = [3.5, 2, 2.5]

        scene.showBasePlate()
        scene.world.setBlock(bath, 'gtceu:lv_chemical_bath', false)
        scene.world.showSection(bath, Facing.DOWN)
        scene.idle(20)
        scene.text(95, tr('Power the chemical bath with LV. Washing draws 16 EU/t.',
          'Подай питание LV на химическую ванну. Для промывки нужно 16 EU/t.'), bathLabel)
          .attachKeyFrame()
        scene.idle(105)

        scene.world.setBlock(provider, 'ae2:pattern_provider', false)
        scene.world.showSection(provider, Facing.EAST)
        scene.idle(20)
        scene.text(115, tr('Place the pattern provider against the bath and connect it to ME.',
          'Поставь поставщик шаблонов вплотную к ванне и подключи его к ME.'), providerLabel)
          .attachKeyFrame()
        scene.idle(125)

        scene.text(145, tr('Encode a processing pattern. In: 8 raw fibre and 1000 mB water. Out: 8 washed fibre.',
          'Закодируй шаблон обработки. Вход: 8 единиц сырого волокна и 1000 мБ воды. Выход: 8 единиц промытого волокна.'), providerLabel)
          .attachKeyFrame()
        scene.idle(155)
        scene.showControls(70, providerLabel, PonderPointing.DOWN).withItem('ae2:processing_pattern')
        scene.text(100, tr('Put the pattern into the provider. Keep fibre in an item cell and water in a fluid cell.',
          'Вставь шаблон в поставщик. Храни волокно в предметной ячейке ME, а воду в жидкостной.'), providerLabel)
        scene.idle(110)

        scene.world.setBlock(output, 'minecraft:barrel', false)
        scene.world.showSection(output, Facing.WEST)
        scene.idle(20)
        scene.text(145, tr('Set the barrel side as the bath output and turn on item auto-output in the machine screen.',
          'Назначь сторону с бочкой выходом ванны. Включи автовывод предметов в интерфейсе станка.'), outputLabel)
          .attachKeyFrame()
        scene.idle(155)
        scene.showControls(70, [4.5, 1.5, 2.5], PonderPointing.DOWN).withItem('ae2:import_bus')
        scene.text(130, tr('Put an import bus on a free face of the barrel. Connect it to the same ME network and filter it to washed fibre.',
          'Поставь шину импорта на свободную грань бочки. Подключи её к той же ME-сети и задай фильтр на промытое волокно.'), outputLabel)
        scene.idle(140)

        scene.showControls(70, bathLabel, PonderPointing.DOWN).withItem('gtceu:gregsingularity_plant_fibre')
        scene.text(120, tr('Order 8 washed fibre in the terminal. The provider sends fibre and water to the bath.',
          'Закажи 8 единиц промытого волокна в терминале. Поставщик отправит волокно и воду в ванну.'), bathLabel)
          .attachKeyFrame()
        scene.idle(115)
        const feed = scene.world.createItemEntity([1.65, 2.35, 2.5], [0.09, 0.06, 0], Item.of('gtceu:gregsingularity_plant_fibre', 8))
        scene.idle(15)
        scene.world.removeEntity(feed)

        scene.text(90, tr('One batch takes 8 seconds (160 ticks).', 'Одна партия идёт 8 секунд (160 тиков).'), bathLabel)
        scene.idle(100)
        const result = scene.world.createItemEntity([2.65, 2.35, 2.5], [0.09, 0.06, 0], Item.of('gtceu:gregsingularity_washed_fibre', 8))
        scene.idle(15)
        scene.world.removeEntity(result)
        scene.showControls(75, outputLabel, PonderPointing.DOWN).withItem('gtceu:gregsingularity_washed_fibre')
        scene.text(105, tr('The bus returns the finished batch from the barrel to ME and the order completes.',
          'Шина вернёт готовую партию из бочки в ME. После этого заказ завершится.'), outputLabel)
          .colored(PonderPalette.GREEN)
        scene.idle(115)

        scene.text(130, tr('Order stuck? Check that the bath output does not face the provider and that the barrel is not full.',
          'Заказ завис? Проверь, что выход ванны не смотрит на поставщик, а бочка не переполнена.'), bathLabel)
          .colored(PonderPalette.RED).attachKeyFrame()
        scene.idle(140)
        scene.text(110, tr('No water in the fluid cell means the bath never starts: the provider waits for the full pattern.',
          'Без воды в жидкостной ячейке ванна не запустится: поставщик ждёт весь набор по шаблону.'), providerLabel)
          .colored(PonderPalette.RED)
        scene.idle(120)
      }
    )
  })
}
