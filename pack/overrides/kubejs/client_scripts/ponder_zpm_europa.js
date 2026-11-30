if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
  const gt = id => 'gtceu:' + id
  const k = id => global.gsItemId('zpm_' + id)
  const blue = [0.37,0.74,0.78], grey = [0.55,0.55,0.36], orange = [0.98,0.45,0.20]
  // Reading time in ticks, from the caption length.
  const read = text => Math.max(80, Math.min(260, 40 + Math.round(String(text).length * 1.1)))
  function place(scene, pos, state) {
    scene.world.setBlock(pos, state, false)
    scene.world.showSection(pos, Facing.DOWN)
  }
  function stream(scene, from, motion, tint) {
    const Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
    const V = Java.loadClass('org.joml.Vector3f')
    const particle = new Dust(new V(tint[0], tint[1], tint[2]), 0.60)
    scene.effects.emitParticles(from, scene.effects.simpleParticleEmitter(particle, motion), 0.42, 48)
  }
  function sound(scene, name) {
    scene['addInstruction(java.util.function.Consumer)'](playing => {
      const ui = Client.screen
      if (!Client.player || !ui || typeof ui.getActiveScene !== 'function' || !playing.equals(ui.getActiveScene())) return
      const Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
      const sounds = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
      const effect = sounds.getValue(new Id('kubejs','fieldwork.' + name))
      if (effect) Client.player.playSound(effect, 0.38, 1)
    })
  }
  // A key step: arrow with the item, caption, keyframe.
  function explain(scene, at, text, item, effect) {
    const time = read(text)
    if (item) scene.showControls(Math.min(time, 90), at, PonderPointing.DOWN).withItem(item)
    if (effect) sound(scene, effect)
    scene.text(time, text, at).placeNearTarget().attachKeyFrame()
    scene.idle(time + 10)
  }
  // A follow-up caption on the same step.
  function note(scene, at, text, item) {
    const time = read(text)
    if (item) scene.showControls(Math.min(time, 90), at, PonderPointing.DOWN).withItem(item)
    scene.text(time, text, at).placeNearTarget()
    scene.idle(time + 10)
  }
  // A typical mistake, in red.
  function warn(scene, at, text) {
    const time = read(text)
    scene.text(time, text, at).colored(PonderPalette.RED).placeNearTarget()
    scene.idle(time + 10)
  }
  function station(scene, x, id) {
    place(scene, [x,1,2], gt(id))
    return [x + 0.5, 2.0, 2.5]
  }

  event.create([k('die_cartridge'),k('storage_backplane'),gt('zpm_quantum_tank')])
    .scene('gtibd_zpm_cartridges', tr('Tooling for machines and quantum tanks','Оснастка станков и квантовых баков'), scene => {
      scene.showBasePlate()
      const fixture = station(scene,0,'luv_assembler')
      explain(scene,fixture,tr('LuV assembler: 1 forging saddle, 2 naquadah alloy plates, 1 neutron laminate and 500 mB lubricant give 1 die cartridge.',
        'Сборщик LuV: 1 ковочная подкладка, 2 пластины сплава наквады, 1 нейтронозащитный ламинат и 500 мБ смазки дают 1 силовую кассету штампа.'),k('die_cartridge'),'ram')
      note(scene,fixture,tr('One cartridge takes 39 s (780 ticks) at 30720 EU/t.','Одна кассета идёт 39 с (780 тиков) при 30720 EU/t.'))
      warn(scene,fixture,tr('30720 EU/t is LuV. An IV assembler will not make the cartridge.',
        '30720 EU/t это уровень LuV. Сборщик IV кассету не сделает.'))
      const tools = station(scene,1,'zpm_cutter')
      explain(scene,tools,tr('Every ZPM and UV mechanical machine takes 2 cartridges in its own recipe: cutter, press, lathe, bender, wiremill and others.',
        'Каждый механический станок ZPM и UV берёт 2 кассеты в своём рецепте: резчик, пресс, токарный, гибочный, волочильный и другие.'),k('die_cartridge'),'mill')
      const circuit = station(scene,3,'zpm_circuit_assembler')
      explain(scene,circuit,tr('Circuit assembler: 2 256k cell components, item and fluid cell housings, 1 phase module, 576 mB solder give 2 backplanes.',
        'Сборщик схем: 2 компонента памяти 256k, корпуса предметной и жидкостной ячеек, 1 фазовый модуль, 576 мБ припоя дают 2 платы.'),k('storage_backplane'),'wash')
      note(scene,circuit,tr('48 s (960 ticks) at 98304 EU/t.','48 с (960 тиков) при 98304 EU/t.'))
      const tank = station(scene,4,'zpm_quantum_tank')
      explain(scene,tank,tr('ZPM quantum tank: 4 backplanes, 4 Europa membranes, 2 Glacio lamellae, 2 LuV quantum tanks, a ZPM hull and 4 ZPM pumps.',
        'Квантовый бак ZPM: 4 платы, 4 мембраны Европы, 2 пластинки Гласио, 2 квантовых бака LuV, корпус ZPM и 4 насоса ZPM.'),k('europa_membrane'),'ram')
      note(scene,tank,tr('Also 6 neutron laminates, 4 phase modules, 4 storage buses and 3600 mB chilled coolant. 295 s (5900 ticks).',
        'Ещё 6 нейтронозащитных ламинатов, 4 фазовых модуля, 4 шины хранения и 3600 мБ охлаждённого теплоносителя. 295 с (5900 тиков).'))
      warn(scene,tank,tr('Plan backplanes ahead: the UV quantum chest and tank take 6 each, not 4.',
        'Платы планируй заранее: квантовые сундук и бак UV берут по 6, а не по 4.'))
    })

  event.create([k('europa_membrane'),k('glacio_lamella'),'ad_astra:gregsingularity_europa_rift_core'])
    .scene('gtibd_zpm_brine', tr('Brine for two spaceports','Рассол для двух космопортов'), scene => {
      scene.showBasePlate()
      const refinery = station(scene,0,'zpm_chemical_reactor')
      stream(scene,[0.5,1.8,1.1],[0,0,0.07],blue)
      explain(scene,refinery,tr('On Ceres: ZPM chemical reactor with 2 Ceres salt concentrates, 1 sapphire dust, 1000 mB distilled water and 250 mB optical coolant.',
        'На Церере: химический реактор ZPM, 2 солевых концентрата Цереры, 1 сапфировая пыль, 1000 мБ дистиллята и 250 мБ оптического теплоносителя.'),'ad_astra:gregsingularity_luv_ceres_salt_concentrate','wash')
      note(scene,refinery,tr('Out: 1000 mB clean brine and 250 mB warm optical coolant in 53 s (1060 ticks). Drain them into separate hatches.',
        'Выход: 1000 мБ очищенного рассола и 250 мБ нагретого оптического теплоносителя за 53 с (1060 тиков). Выводи их в разные люки.'))
      warn(scene,refinery,tr('Brine is made only on Ceres. The same reactor on Earth will not start the recipe.',
        'Рассол делается только на Церере. Тот же реактор на Земле рецепт не запустит.'))
      const cutter = station(scene,2,'zpm_cutter')
      stream(scene,[1,1.8,2.5],[0.08,0,0],blue)
      explain(scene,cutter,tr('On Glacio: the ZPM cutter turns 1 Glacio reference crystal and 500 mB brine into 2 lamellae.',
        'На Гласио: отрезной станок ZPM из 1 опорного кристалла Гласио и 500 мБ рассола делает 2 пластинки.'),k('glacio_lamella'),'mill')
      note(scene,cutter,tr('49 s (980 ticks) at 90112 EU/t. This recipe runs only on Glacio.',
        '49 с (980 тиков) при 90112 EU/t. Рецепт работает только на Гласио.'))
      const bath = station(scene,4,'zpm_chemical_bath')
      stream(scene,[4.5,1.7,1.2],[0,0,0.06],blue)
      explain(scene,bath,tr('On Europa: the ZPM bath takes 1 calcined Europa assay and 500 mB brine. Out: 2 membranes and 500 mB spent brine.',
        'На Европе: ванна ZPM берёт 1 прокалённый концентрат Европы и 500 мБ рассола. Выход: 2 мембраны и 500 мБ отработанного рассола.'),k('europa_membrane'),'wash')
      note(scene,bath,tr('56 s (1120 ticks) at 98304 EU/t.','56 с (1120 тиков) при 98304 EU/t.'))
      stream(scene,[3.9,1.8,2.5],[-0.10,0,0],grey)
      explain(scene,refinery,tr('Bring spent brine back to Ceres: 500 mB of it, 500 mB distilled water and 1 salt concentrate give 1000 mB clean brine.',
        'Отработанный рассол вези на Цереру: 500 мБ его, 500 мБ дистиллята и 1 солевой концентрат дают 1000 мБ очищенного рассола.'),'ad_astra:gregsingularity_luv_ceres_salt_concentrate','wash')
      note(scene,refinery,tr('Recovery takes 35 s (700 ticks) at 73728 EU/t.','Восстановление идёт 35 с (700 тиков) при 73728 EU/t.'))
      warn(scene,bath,tr('Do not void spent brine: it is half of the next litre of clean brine.',
        'Не уничтожай отработанный рассол: это половина следующего литра чистого.'))
    })

  event.create([k('preload_frame'),k('tempered_frame')])
    .scene('gtibd_zpm_frame', tr('Testing paired frames','Испытание парных рам'), scene => {
      scene.showBasePlate()
      const press = station(scene,0,'zpm_forming_press')
      explain(scene,press,tr('ZPM forming press: 2 neutron laminates, 4 naquadah alloy plates and 1 ZPM flux busbar give 2 preload frames.',
        'Формовочный пресс ZPM: 2 нейтронозащитных ламината, 4 пластины сплава наквады и 1 силовая шина ZPM дают 2 заготовки рам.'),k('preload_frame'),'ram')
      note(scene,press,tr('55 s (1100 ticks) at 98304 EU/t.','55 с (1100 тиков) при 98304 EU/t.'))
      const chamber = station(scene,2,'vacuum_freezer')
      place(scene,[1,1,1],gt('zpm_input_hatch'));place(scene,[3,1,1],gt('zpm_input_hatch'))
      stream(scene,[1.6,1.8,1.7],[0.05,0,0.04],orange)
      stream(scene,[3.3,1.8,1.7],[-0.05,0,0.04],blue)
      explain(scene,chamber,tr('Vacuum freezer: both frames in one batch. One hatch gets 360 mB americium plasma, the other 1000 mB optical coolant.',
        'Вакуумная морозилка: обе рамы в одной партии. В один люк 360 мБ плазмы америция, в другой 1000 мБ оптического теплоносителя.'),gt('zpm_input_hatch'),'wash')
      note(scene,chamber,tr('90 s (1800 ticks) at 114688 EU/t.','90 с (1800 тиков) при 114688 EU/t.'))
      warn(scene,chamber,tr('114688 EU/t is ZPM. A freezer with LuV energy hatches will not take the recipe.',
        '114688 EU/t это уровень ZPM. Морозилка с энерголюками LuV рецепт не возьмёт.'))
      warn(scene,chamber,tr('Only one frame in the bus: the freezer waits for the second.',
        'В шине только одна рама: морозилка ждёт вторую.'))
      const output = [3.5,2,3.5]
      place(scene,[3,1,3],gt('zpm_output_hatch'))
      stream(scene,[2.6,1.7,2.9],[0.05,0,0.045],grey)
      explain(scene,output,tr('Out: 2 tempered frames and 1000 mB warm optical coolant. List both outputs in the ME pattern.',
        'Выход: 2 испытанные рамы и 1000 мБ нагретого оптического теплоносителя. Оба выхода укажи в шаблоне ME.'),k('tempered_frame'),'ram')
      warn(scene,output,tr('A full output hatch stops the freezer. Import warm coolant right away.',
        'Переполненный выходной люк останавливает морозилку. Забирай нагретый теплоноситель сразу.'))
      const regen = station(scene,4,'zpm_chemical_reactor')
      explain(scene,regen,tr('Reactor: 1000 mB warm optical coolant and 250 mB helium give 1000 mB optical coolant in 27 s (540 ticks).',
        'Реактор: 1000 мБ нагретого оптического теплоносителя и 250 мБ гелия дают 1000 мБ оптического за 27 с (540 тиков).'),'gtceu:gregsingularity_luv_cryo_cartridge','wash')
      note(scene,regen,tr('The Martian filter cartridge stays in the reactor. Leave it out of the ME pattern.',
        'Марсианская фильтрующая кассета остаётся в реакторе. Не включай её в шаблон ME.'))
    })

  event.create([k('europa_reticle'),k('europa_datum'),'ad_astra:gregsingularity_europa_phase_ceramic'])
    .scene('gtibd_zpm_datum', tr('From membrane to a recorded orb','От мембраны до записанной сферы'), scene => {
      scene.showBasePlate()
      const press=station(scene,0,'zpm_forming_press')
      explain(scene,press,tr('On Europa: the forming press takes 1 membrane, 1 Glacio lamella, 2 olivine and 2 europium plates. Out: 2 phase ceramics.',
        'На Европе: формовочный пресс берёт 1 мембрану, 1 пластинку Гласио, 2 оливина и 2 пластины европия. Выход: 2 фазовые керамики.'),'ad_astra:gregsingularity_europa_phase_ceramic','ram')
      note(scene,press,tr('83 s (1650 ticks) at 122880 EU/t.','83 с (1650 тиков) при 122880 EU/t.'))
      const laser=station(scene,1,'zpm_laser_engraver')
      stream(scene,[1.5,2.9,2.5],[0,-0.08,0],blue)
      explain(scene,laser,tr('On Europa: put the Venus timing prism into the engraver, it is not consumed. 1 ceramic gives 1 optical reticle.',
        'На Европе: положи в гравёр венерианскую синхропризму, она не расходуется. 1 керамика даёт 1 оптическую сетку.'),k('europa_reticle'),'mill')
      note(scene,laser,tr('68 s (1360 ticks) at 114688 EU/t.','68 с (1360 тиков) при 114688 EU/t.'))
      warn(scene,laser,tr('Keep the prism out of the ME pattern, or the next order waits for a second prism.',
        'Не включай призму в шаблон ME, иначе следующий заказ будет ждать вторую.'))
      const bench=station(scene,3,'zpm_assembler')
      explain(scene,bench,tr('On Europa: ZPM assembler with a tempered frame, a reticle, 2 lamellae, a phase module, 2 americium coupons and 576 mB solder.',
        'На Европе: сборщик ZPM, испытанная рама, сетка, 2 пластинки, фазовый модуль, 2 америциевых образца и 576 мБ припоя.'),k('europa_datum'),'ram')
      note(scene,bench,tr('Out: 1 UV datum in 83 s (1660 ticks) at 122880 EU/t. Make 2: one for research, one for the line.',
        'Выход: 1 опорный узел UV за 83 с (1660 тиков) при 122880 EU/t. Сделай 2: один на исследование, второй на линию.'))
      warn(scene,bench,tr('All three recipes run only on Europa. At home these machines will not start them.',
        'Все три рецепта работают только на Европе. Дома эти станки их не запустят.'))
      const holder=station(scene,4,'object_holder')
      explain(scene,holder,tr('Research station: put the datum into the object holder and an empty data orb into the station.',
        'Исследовательская станция: опорный узел в держатель объекта, пустую сферу данных в станцию.'),gt('data_orb'),'mill')
      note(scene,holder,tr('Research needs 24 CWU/t from the HPCA, 48000 CWU in total, and ZPM power at 114688 EU/t.',
        'Исследованию нужно 24 CWU/t от HPCA, всего 48000 CWU, и питание ZPM на 114688 EU/t.'))
      warn(scene,holder,tr('An HPCA that gives less than 24 CWU/t cannot run this research.',
        'HPCA меньше чем на 24 CWU/t это исследование не потянет.'))
    })

  event.create([gt('uv_machine_hull'),gt('uv_machine_casing'),k('europa_datum')])
    .scene('gtibd_zpm_uv_line', tr('First UV hull on the assembly line','Первый корпус UV на сборочной линии'), scene => {
      scene.scaleSceneView(0.58)
      scene.encapsulateBounds([10,4,3])
      scene.showBasePlate()
      const input = [gt('zpm_machine_hull'),gt('uv_machine_casing'),'gtceu:gregsingularity_uv_phase_interlock',
        'gtceu:gregsingularity_uv_flux_shunt',gt('vanadium_gallium_single_wire'),gt('wetware_processor_assembly'),
        'gtceu:gregsingularity_uv_structural_laminate',k('europa_datum'),k('tempered_frame')]
      for (let x=0; x<10; x++) {
        place(scene,[x,1,2],gt(x===9?'ulv_output_bus':'ulv_input_bus'))
        place(scene,[x,2,2],gt('assembly_line_unit'))
        if(x===0)place(scene,[0,3,1],gt('assembly_line'))
        scene.idle(3)
      }
      explain(scene,[0.5,3.5,1.5],tr('10 slices: 9 with input buses, the last one with the output bus. Bus 1 is at the controller.',
        '10 секций: 9 с входными шинами, последняя с выходной шиной. Шина 1 стоит у контроллера.'),gt('assembly_line'),'ram')
      for(let x=0;x<4;x++){scene.showControls(38,[x+0.5,1.7,2.1],PonderPointing.DOWN).withItem(input[x]);scene.idle(8)}
      explain(scene,[1.5,2.1,2.4],tr('Buses 1 to 4: 2 ZPM hulls, the UV casing, 4 phase interlocks, 6 flux shunts.',
        'Шины 1-4: 2 корпуса ZPM, оболочка UV, 4 блока фазовой защиты, 6 силовых шунтов.'),null)
      for(let x=4;x<7;x++){scene.showControls(38,[x+0.5,1.7,2.1],PonderPointing.DOWN).withItem(input[x]);scene.idle(8)}
      explain(scene,[5.5,2.1,2.4],tr('Buses 5 to 7: 12 vanadium-gallium wires, 6 Wetware assemblies, 6 structural laminates.',
        'Шины 5-7: 12 ванадий-галлиевых проводов, 6 сборок Wetware, 6 силовых ламинатов.'),null)
      for(let x=7;x<9;x++){scene.showControls(65,[x+0.5,1.7,2.0],PonderPointing.DOWN).withItem(input[x]);scene.idle(12)}
      explain(scene,[8.5,1.9,2.2],tr('Bus 8: the UV datum from Europa. Bus 9: 2 tempered frames.',
        'Шина 8: опорный узел UV с Европы. Шина 9: 2 испытанные рамы.'),k('tempered_frame'),'ram')
      warn(scene,[4.5,1.9,2.2],tr('Items in the wrong bus order block the line. Follow the JEI order.',
        'Предметы не в том порядке шин блокируют линию. Держись порядка из JEI.'))
      for(let x=0;x<=4;x+=2){place(scene,[x,1,3],gt('zpm_input_hatch'));stream(scene,[x+0.5,1.65,4.2],[0,0,-0.08],x===2?orange:blue)}
      explain(scene,[2.5,1.8,3.4],tr('Fluids: 5400 mB lubricant, 2304 mB solder and 2000 mB Ceres brine. One hatch per fluid.',
        'Жидкости: 5400 мБ смазки, 2304 мБ припоя и 2000 мБ рассола Цереры. На каждую жидкость свой люк.'),gt('zpm_input_hatch'),'wash')
      note(scene,[2.5,1.8,3.4],tr('The UV casing is a separate ZPM assembler pattern: 295 s (5900 ticks) at 106496 EU/t, with 6000 mB chilled coolant.',
        'Оболочка UV делается отдельным шаблоном сборщика ZPM: 295 с (5900 тиков) при 106496 EU/t, с 6000 мБ охлаждённого теплоносителя.'),gt('uv_machine_casing'))
      place(scene,[1,3,1],gt('advanced_data_access_hatch'))
      explain(scene,[1.5,3.7,1.5],tr('Put the recorded data orb into the data access hatch and start the order.',
        'Вставь записанную сферу данных в люк доступа к данным и запусти заказ.'),gt('data_orb'),'ram')
      warn(scene,[1.5,3.7,1.5],tr('No orb in the hatch: the UV hull recipe stays locked.',
        'Нет сферы в люке: рецепт корпуса UV закрыт.'))
      warn(scene,[1.5,3.7,1.5],tr('The line draws 122880 EU/t. It needs ZPM energy hatches.',
        'Линия берёт 122880 EU/t. Нужны энерголюки ZPM.'))
      explain(scene,[9.5,2,2.5],tr('After 360 s (7200 ticks) the output bus gives the UV hull.',
        'Через 360 с (7200 тиков) выходная шина выдаст корпус UV.'),gt('uv_machine_hull'))
      scene.world.createItemEntity([9.5,2,2.5],[0,0.06,0],Item.of(gt('uv_machine_hull')))
      scene.idle(40)
    })
  })
}
