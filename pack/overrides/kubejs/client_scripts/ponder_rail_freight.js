if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  // Sources: server_scripts/rail_freight.js (batch of 8, 192-block distance, Overworld only, seal rules),
  // yard_logistics.js, catalog recipes zero_shift:assembler/railway/seal_refractory_crates, zero_shift:railway/rail_waybill,
  // zero_shift:assembler/yard/inspect_refractory_crates; uses in hv_machines.js, ev_vacuum.js, hv_foundry.js.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const waybill = 'gtceu:gregsingularity_rail_waybill'
    const sealed = 'gtceu:gregsingularity_sealed_refractory_crate'
    const received = 'gtceu:gregsingularity_received_refractory_crate'
    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }

    event.create([waybill, sealed, received]).scene('gs_rail_waybill', tr('Rail freight with a waybill', 'Железнодорожный груз по накладной'), scene => {
      scene.showBasePlate()
      scene.idle(10)
      const rail = Block.id('minecraft:rail').with('shape', 'east_west')
      const detector = Block.id('minecraft:detector_rail').with('shape', 'east_west')
      const station = [1, 1, 2], stationTop = [1.5, 1.3, 2.5], far = [3.5, 1.3, 2.5]
      scene.world.setBlocks([0, 1, 2, 4, 1, 2], rail, false)
      scene.world.setBlock(station, detector, false)
      scene.world.showSection([0, 1, 2, 4, 1, 2], Facing.DOWN)
      scene.idle(15)

      say(scene, 130, tr('HV freight runs between two stations in the Overworld. A station is a detector rail where one chest minecart stops.',
        'Груз HV ходит между двумя станциями в Верхнем мире. Станция это нажимной рельс, на котором стоит одна вагонетка с сундуком.'), stationTop)
      scene.showControls(70, stationTop, PonderPointing.DOWN).withItem(sealed)
      say(scene, 140, tr('Sealed refractory crates come from the assembler: 4 per run, 37 s at 96 EU/t. Load 8 of them into the chest minecart.',
        'Опечатанные огнеупорные ящики делает сборщик: 4 штуки за цикл, 37 с при 96 EU/t. Загрузи 8 таких ящиков в вагонетку с сундуком.'), stationTop)
      scene.showControls(70, stationTop, PonderPointing.DOWN).rightClick().withItem(waybill)
      say(scene, 140, tr('Right-click the detector rail with a rail waybill. The 8 crates are sealed to this cart, and the waybill remembers it.',
        'Нажми ПКМ по нажимному рельсу с железнодорожной накладной. 8 ящиков опечатываются за этой вагонеткой, а накладная её запоминает.'), stationTop)

      const cart = scene.world.createItemEntity([1.5, 1.6, 2.5], [0.12, 0, 0], Item.of('minecraft:chest_minecart'))
      scene.idle(25)
      scene.world.removeEntity(cart)
      say(scene, 130, tr('Send the cart to a second detector rail at least 192 blocks away horizontally. Closer stations refuse the delivery.',
        'Отправь вагонетку к второму нажимному рельсу не ближе 192 блоков по горизонтали. Более близкая станция груз не примет.'), far)
      scene.showControls(70, far, PonderPointing.DOWN).rightClick().withItem(waybill)
      say(scene, 150, tr('At the destination right-click the rail with the same waybill. The 8 sealed crates leave the cart, and you get 8 received crates and a delivery receipt.',
        'На месте назначения нажми ПКМ по рельсу той же накладной. 8 опечатанных ящиков уйдут из вагонетки, а ты получишь 8 принятых ящиков и квитанцию о доставке.'), far)
      say(scene, 110, tr('The waybill is used up. Make a new one for each trip: a crafting table recipe, or the assembler at 16 EU/t.',
        'Накладная расходуется. Для каждого рейса нужна новая: рецепт на верстаке или сборщик при 16 EU/t.'), far)

      say(scene, 140, tr('Taking a sealed crate out of the cart breaks the seal and cancels the shipment. A crate in your inventory loses its seal at once.',
        'Если вынуть опечатанный ящик из вагонетки, печать снимается и отправка отменяется. В твоём инвентаре ящик сразу теряет печать.'), stationTop, PonderPalette.RED)
      say(scene, 130, tr('Two carts on the rail, no cart, or fewer than 8 crates: the rail refuses. The route also works only in the Overworld.',
        'Две вагонетки на рельсе, ни одной или меньше 8 ящиков: рельс откажет. И маршрут работает только в Верхнем мире.'), stationTop, PonderPalette.RED)
      say(scene, 140, tr('Lost the waybill? While the cart is back on the first rail, the sender sneak-clicks that rail with a new waybill to issue it again.',
        'Потерял накладную? Пока вагонетка стоит на первом рельсе, отправитель нажимает по нему с Shift новой накладной и оформляет её заново.'), stationTop)
      say(scene, 150, tr('Received crates go into the HV hull, the vacuum freezer and the HV shift report. Without rail, an assembler turns 4 sealed crates into 3 received: 70 s at 96 EU/t.',
        'Принятые ящики идут в корпус HV, вакуумный морозильник и итоговый протокол смены HV. Без рельсов сборщик делает из 4 опечатанных 3 принятых: 70 с при 96 EU/t.'), far, PonderPalette.GREEN)
    })
  })
}
