if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const k = id => global.gsItemId(id), gt = id => 'gtceu:'+id, ad = id => 'ad_astra:'+id
    // Reading time in ticks, from the caption length.
    const read = text => Math.max(80, Math.min(260, 40 + Math.round(String(text).length * 1.1)))
    function block(scene,x,y,z,id) {
      const pos=[x,y,z]
      scene.world.setBlock(pos,id,false)
      scene.world.showSection(pos,Facing.DOWN)
    }
    function station(scene,x,id,y,z) {
      block(scene,x,y||1,z||2,Block.id(gt(id)).with('facing','south'))
      scene.idle(10)
    }
    function cueSound(scene,cue) {
      scene['addInstruction(java.util.function.Consumer)'](playing=>{
        const ui=Client.screen
        if(!Client.player||!ui||typeof ui.getActiveScene!=='function'||!playing.equals(ui.getActiveScene()))return
        const sounds=Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
        const Id=Java.loadClass('net.minecraft.resources.ResourceLocation')
        const sample=sounds.getValue(new Id('kubejs','fieldwork.'+cue))
        if(sample)Client.player.playSound(sample,0.4,1)
      })
    }
    // A key step: arrow with the item, caption, keyframe.
    function step(scene,pos,caption,item,cue) {
      const time=read(caption)
      if(item)scene.showControls(Math.min(time,90),pos,PonderPointing.DOWN).withItem(item)
      if(cue)cueSound(scene,cue)
      scene.text(time,caption,pos).placeNearTarget().attachKeyFrame()
      scene.idle(time+10)
    }
    // A follow-up caption on the same step.
    function note(scene,pos,caption,item) {
      const time=read(caption)
      if(item)scene.showControls(Math.min(time,90),pos,PonderPointing.DOWN).withItem(item)
      scene.text(time,caption,pos).placeNearTarget()
      scene.idle(time+10)
    }
    // A typical mistake, in red.
    function warn(scene,pos,caption) {
      const time=read(caption)
      scene.text(time,caption,pos).colored(PonderPalette.RED).placeNearTarget()
      scene.idle(time+10)
    }
    function output(scene,x,y,z,id) {
      scene.world.createItemEntity([x,y,z],[0,0.03,0],Item.of(id))
    }
    function pipe(scene,x,y,z) {block(scene,x,y,z,gt('steel_small_fluid_pipe'))}
    function shell(scene) {
      // A cutaway of the first three aisles. The row behind the assembly units is shown last.
      for(let x=1;x<=3;x++){
        block(scene,x,1,1,gt('solid_machine_casing'))
        block(scene,x,1,2,gt('ulv_input_bus'))
        block(scene,x,1,3,x===2?gt('solid_machine_casing'):gt('hv_input_hatch'))
      }
      scene.idle(24)
      for(let x=1;x<=3;x++){
        block(scene,x,2,2,gt('assembly_line_unit'));block(scene,x,2,3,gt('laminated_glass'))
        block(scene,x,3,2,gt('assembly_line_casing'));block(scene,x,3,3,gt('assembly_line_grating'))
        block(scene,x,4,2,x===2?gt('iv_energy_input_hatch_4a'):gt('solid_machine_casing'))
      }
      scene.idle(20)
      block(scene,1,3,1,Block.id(gt('assembly_line')).with('facing','north'))
      block(scene,2,3,1,Block.id(gt('basic_data_access_hatch')).with('facing','north'))
    }

    event.create([k('iv_bonded_billet'),k('iv_layered_billet'),k('iv_tungstensteel_charge')])
      .scene('gtibd_iv_laminations',tr('Tungstensteel billet stack','Пакет вольфрамовой стали'),scene=>{
        scene.showBasePlate();station(scene,0,'ev_forming_press')
        step(scene,[0.5,1.8,2.5],tr('EV forming press: 2 tungsten plates and 2 steel plates give a layered billet in 27 s (540 ticks) at 1536 EU/t.',
          'Формовочный пресс EV: 2 вольфрамовые и 2 стальные пластины дают пакет пластин за 27 с (540 тиков) при 1536 EU/t.'),gt('tungsten_plate'),'ram')
        warn(scene,[0.5,1.8,2.5],tr('The plate casting mold must sit in the press. It is not consumed, but without it nothing starts.',
          'В прессе должна лежать форма для пластин. Она не расходуется, но без неё ничего не запустится.'))

        station(scene,1,'ev_mixer')
        step(scene,[1.5,1.8,2.5],tr('EV mixer: Martian tungstate concentrate, lime flux, carbon dust and 600 mB distilled water give 1000 mB bonding slurry.',
          'Смеситель EV: марсианский вольфрамитовый концентрат, известковый флюс, угольная пыль и 600 мБ дистиллята дают 1000 мБ связующей суспензии.'),gt('gregsingularity_end_tungstate_concentrate'),'mill')

        station(scene,2,'ev_chemical_bath')
        output(scene,2.6,2.1,2.6,k('iv_bonded_billet'))
        step(scene,[2.5,1.8,2.5],tr('EV chemical bath: layered billet and 500 mB slurry give a bonded billet and 250 mB spent leach in 36 s (720 ticks).',
          'Химическая ванна EV: пакет и 500 мБ суспензии дают пропитанный пакет и 250 мБ отработанного раствора за 36 с (720 тиков).'),k('iv_bonded_billet'),'wash')

        station(scene,3,'ev_mixer')
        step(scene,[3.5,1.8,2.5],tr('EV mixer: bonded billet and 450 mB shield gas give 2 tungstensteel charges in 55 s (1100 ticks).',
          'Смеситель EV: пропитанный пакет и 450 мБ защитного газа дают 2 шихты вольфрамовой стали за 55 с (1100 тиков).'),k('iv_tungstensteel_charge'),'mill')
        note(scene,[3.5,1.8,2.5],tr('The HV alloy coupon stays in the mixer. Keep it out of the ME pattern.',
          'Калиброванный образец сплава HV остаётся в смесителе. Не включай его в шаблон ME.'),gt('gregsingularity_hv_alloy_coupon'))

        step(scene,[3.5,2.2,2.5],tr('Blast furnace at 3600 K: 1 charge, 1 leach filter and 1000 mB argon give hot tungstensteel in 103 s (2060 ticks) at 1920 EU/t.',
          'Электродомна на 3600 K: 1 шихта, 1 фильтр вольфрамового контура и 1000 мБ аргона дают горячую болванку за 103 с (2060 тиков) при 1920 EU/t.'),gt('gregsingularity_iv_leach_filter'))
        warn(scene,[3.5,2.2,2.5],tr('Kanthal coils are too cold for 3600 K. Use nichrome coils or better.',
          'Кантал для 3600 K слишком холодный. Нужны катушки из нихрома или лучше.'))

        step(scene,[3.5,2.2,2.5],tr('Vacuum freezer: hot billet, 1 getter, 2000 mB chilled coolant and 350 mB argon. 73 s (1450 ticks) at 1536 EU/t.',
          'Вакуумная морозилка: горячая болванка, 1 картридж, 2000 мБ охлаждённого теплоносителя и 350 мБ аргона. 73 с (1450 тиков) при 1536 EU/t.'),k('ev_vacuum_getter'))
        note(scene,[3.5,2.2,2.5],tr('Out: tungstensteel ingot, spent getter and 2000 mB warm coolant. Send both back to regeneration.',
          'Выход: слиток вольфрамовой стали, отработанный картридж и 2000 мБ нагретого теплоносителя. Оба верни на регенерацию.'),gt('tungsten_steel_ingot'))
        warn(scene,[3.5,2.2,2.5],tr('1536 EU/t is EV. A freezer with an HV energy hatch will not take this recipe.',
          '1536 EU/t это уровень EV. Морозилка с энерголюком HV этот рецепт не возьмёт.'))
      })

    event.create([k('iv_index_fixture'),k('iv_line_datum'),gt('assembly_line')])
      .scene('gtibd_iv_alignment',tr('Slices, buses and line alignment','Секции, шины и юстировка линии'),scene=>{
        scene.showBasePlate();shell(scene)
        step(scene,[1.5,3.5,1.2],tr('Assembly line, cutaway of the first three slices. Controller at the front, data access hatch next to it.',
          'Сборочная линия, разрез первых трёх секций. Контроллер спереди, рядом люк доступа к данным.'),gt('assembly_line'),'ram')
        step(scene,[1.5,1.6,2.5],tr('Each slice has one item input bus on the bottom. Fluid input hatches go beside the buses.',
          'В каждой секции внизу одна предметная входная шина. Жидкостные входные люки стоят рядом с шинами.'),gt('ulv_input_bus'))
        note(scene,[2.5,4.5,2.5],tr('The top row holds the energy hatch. Check the full pattern in the JEI multiblock preview.',
          'В верхнем ряду энерголюк. Полную схему смотри в предпросмотре мультиблока в JEI.'),gt('iv_energy_input_hatch_4a'))

        station(scene,0,'iv_assembler',1,3)
        step(scene,[0.5,1.8,3.5],tr('IV assembler: 2 indexed rails, IV sensor, servo core, ME optical link, clock backplane, alignment coupon, 288 mB solder.',
          'Сборщик IV: 2 направляющие, датчик IV, сердечник сервопривода, оптический канал ME, плата синхронизации, калибровочная пластина, 288 мБ припоя.'),k('iv_index_fixture'),'ram')
        note(scene,[0.5,1.8,3.5],tr('Out: line index fixture in 52 s (1040 ticks) at 7360 EU/t.',
          'Выход: приспособление для юстировки за 52 с (1040 тиков) при 7360 EU/t.'))

        step(scene,[2.5,3.5,1.2],tr('Scan the reference module with a data stick in an IV scanner, 60 s (1200 ticks). Put the stick into the data access hatch.',
          'Просканируй эталонный модуль с флешкой в сканере IV, 60 с (1200 тиков). Вставь флешку в люк доступа к данным.'),gt('data_stick'))
        warn(scene,[2.5,3.5,1.2],tr('No data stick in the hatch: the calibration rig recipe does not run.',
          'Нет флешки в люке: рецепт стенда калибровки не запустится.'))

        step(scene,[1.5,1.6,2.5],tr('The rig takes 9 item types, so the line needs 9 slices with input buses, then a slice with the output bus.',
          'Стенду нужно 9 видов предметов, поэтому линии нужно 9 секций с входными шинами и ещё одна с выходной шиной.'),gt('gregsingularity_iv_reference_module'))
        note(scene,[1.5,1.6,2.5],tr('Bus order: reference module, robot arm, 2 sensors, 2 emitters, 2 switch stacks, 2 grid regulators, 4 tungstensteel plates.',
          'Порядок шин: эталонный модуль, манипулятор, 2 датчика, 2 излучателя, 2 пакета силовых ключей, 2 регулятора сети, 4 пластины вольфрамовой стали.'))
        note(scene,[1.5,1.6,2.5],tr('Bus 8: 64k crafting storage. Bus 9: the index fixture. Fluids: 1800 mB lubricant and 1000 mB shield gas.',
          'Шина 8: крафтовое хранилище 64k. Шина 9: приспособление для юстировки. Жидкости: 1800 мБ смазки и 1000 мБ защитного газа.'),k('iv_index_fixture'))
        note(scene,[1.5,3.5,1.2],tr('The rig takes 190 s (3800 ticks) at 7680 EU/t.',
          'Стенд собирается 190 с (3800 тиков) при 7680 EU/t.'))
        warn(scene,[1.5,1.6,2.5],tr('Bus 1 is next to the controller. Items in the wrong order block the line; follow the JEI order.',
          'Шина 1 стоит у контроллера. Предметы не в том порядке блокируют линию: держись порядка из JEI.'))

        station(scene,4,'iv_laser_engraver',1,3);output(scene,4.5,2.2,3.5,k('iv_line_datum'))
        step(scene,[4.5,2,3.5],tr('IV laser engraver: keep the calibration rig inside, it is not consumed. 1 tungstensteel plate gives 1 line datum.',
          'Лазерный гравёр IV: держи внутри стенд калибровки, он не расходуется. 1 пластина вольфрамовой стали даёт 1 базовую пластину.'),gt('gregsingularity_iv_calibration_rig'),'mill')
        note(scene,[4.5,2,3.5],tr('One datum takes 49 s (980 ticks) at 7360 EU/t.',
          'Одна базовая пластина идёт 49 с (980 тиков) при 7360 EU/t.'),k('iv_line_datum'))
        warn(scene,[4.5,2,3.5],tr('Do not put the rig into the ME pattern: it stays in the engraver, and the next order would wait for a second rig.',
          'Не включай стенд в шаблон ME: он остаётся в гравёре, и следующий заказ будет ждать второй стенд.'))
      })

    event.create([k('iv_mars_refractory_grain'),k('iv_venus_panel_blank')])
      .scene('gtibd_iv_mars_cargo',tr('From Martian rock to a heat panel','Из марсианской породы в теплозащитную панель'),scene=>{
        scene.showBasePlate();for(let x=0;x<5;x++)block(scene,x,1,2,ad('mars_stone'))
        station(scene,0,'iv_chemical_bath',2,2);pipe(scene,1,2,2)
        step(scene,[0.5,2.9,2.5],tr('IV chemical bath on Mars: 1 calcined Mars assay and 500 mB tungsten leach give 2 refractory grains and 500 mB spent leach.',
          'Химическая ванна IV на Марсе: 1 прокалённый концентрат Марса и 500 мБ раствора выщелачивания дают 2 огнеупорных зерна и 500 мБ отработанного раствора.'),k('iv_mars_refractory_grain'),'wash')
        note(scene,[0.5,2.9,2.5],tr('38 s (760 ticks) at 6144 EU/t.','38 с (760 тиков) при 6144 EU/t.'))
        warn(scene,[0.5,2.9,2.5],tr('This bath recipe runs only on Mars. 6144 EU/t also needs IV power: an EV bath will not do.',
          'Этот рецепт ванны работает только на Марсе. 6144 EU/t требуют питания IV: ванна EV не подойдёт.'))
        note(scene,[1.5,2.9,2.5],tr('Return spent leach: a chemical reactor turns 1000 mB of it and 1 leach filter into 800 mB fresh solution.',
          'Отработанный раствор верни в дело: реактор из 1000 мБ и 1 фильтра вольфрамового контура делает 800 мБ свежего раствора.'),gt('gregsingularity_iv_leach_filter'))

        station(scene,2,'iv_mixer',2,2)
        step(scene,[2.5,2.9,2.5],tr('IV mixer: 2 grains, 2 refractory mix, 1 carbon dust and 750 mB distilled water give 1000 mB ceramic suspension.',
          'Смеситель IV: 2 зерна, 2 огнеупорной массы, 1 угольная пыль и 750 мБ дистиллята дают 1000 мБ керамической суспензии.'),k('iv_mars_refractory_grain'),'mill')
        note(scene,[2.5,2.9,2.5],tr('34 s (680 ticks) at 6144 EU/t. Keep 1 whole grain per screen for Venus.',
          '34 с (680 тиков) при 6144 EU/t. Оставь по 1 целому зерну на каждый экран для Венеры.'))

        block(scene,4,2,2,gt('assembly_line_unit'));output(scene,4.5,3.2,2.5,k('iv_venus_panel_blank'))
        step(scene,[4.5,2.9,2.5],tr('Assembly line, 6 buses: 4 tungstensteel plates, Martian liner, 2 indexed rails, arc plate, line datum, vacuum-treated panel.',
          'Сборочная линия, 6 шин: 4 пластины вольфрамовой стали, баровкладыш, 2 направляющие, дугозащитная плита, базовая пластина, вакуумная панель.'),k('iv_venus_panel_blank'),'ram')
        note(scene,[4.5,2.9,2.5],tr('Fluids: 576 mB solder, 1000 mB ceramic suspension, 400 mB shield gas. Out: 2 panel blanks in 84 s (1680 ticks).',
          'Жидкости: 576 мБ припоя, 1000 мБ керамической суспензии, 400 мБ защитного газа. Выход: 2 заготовки за 84 с (1680 тиков).'))
        warn(scene,[4.5,2.9,2.5],tr('The line draws 7680 EU/t. EV energy hatches are too weak, use IV.',
          'Линия берёт 7680 EU/t. Энерголюков EV мало, нужны IV.'))
      })

    event.create([k('venus_thermal_screen'),k('luv_tantalite_concentrate')])
      .scene('gtibd_iv_venus',tr('Hot landing and the Venus workshop','Горячая посадка и венерианский цех'),scene=>{
        scene.showBasePlate();for(let x=0;x<5;x++)block(scene,x,1,2,ad('venus_stone'))
        output(scene,0.5,2.2,2.5,ad('tier_3_rocket'))
        step(scene,[0.5,2.5,2.5],tr('Venus needs a tier 3 rocket. Take fuel, oxygen and a heat-resistant suit.',
          'Для Венеры нужна ракета третьего уровня. Возьми топливо, кислород и термостойкий скафандр.'),ad('tier_3_rocket'))
        note(scene,[0.5,2.5,2.5],tr('Pack the Martian grains and the panel blanks from the line.',
          'В груз положи марсианские зёрна и заготовки панелей с линии.'),k('iv_venus_panel_blank'))

        station(scene,2,'iv_assembler',2,2);output(scene,2.5,3.2,2.5,k('venus_thermal_screen'))
        step(scene,[2.5,2.8,2.5],tr('IV assembler on Venus: panel blank, calcined Venus assay, Martian grain, 2 sintered vacuum tiles, kanthal winding.',
          'Сборщик IV на Венере: заготовка панели, прокалённый концентрат Венеры, марсианское зерно, 2 спечённые вакуумные плитки, канталовая намотка.'),k('venus_thermal_screen'),'ram')
        note(scene,[2.5,2.8,2.5],tr('Add 576 mB solder. Out: 2 thermal screens in 50 s (1000 ticks) at 7680 EU/t.',
          'Добавь 576 мБ припоя. Выход: 2 теплозащитных экрана за 50 с (1000 тиков) при 7680 EU/t.'))
        warn(scene,[2.5,2.8,2.5],tr('The screen recipe runs only on Venus. The same assembler at home will not start it.',
          'Рецепт экрана работает только на Венере. Тот же сборщик дома его не запустит.'))

        block(scene,3,1,2,gt('tantalite_ore'))
        step(scene,[3.5,1.8,2.5],tr('Tantalite ore sits in Venus stone at Y 12 to 58.',
          'Танталит лежит в венерианском камне на высоте от Y 12 до Y 58.'),gt('tantalite_ore'))
        station(scene,4,'iv_centrifuge',2,2)
        step(scene,[4.5,2.9,2.5],tr('IV centrifuge on Venus: 4 crushed tantalite and 750 mB shield gas give 2 tantalite concentrates and ore tailings.',
          'Центрифуга IV на Венере: 4 дроблёного танталита и 750 мБ защитного газа дают 2 танталитовых концентрата и рудные хвосты.'),k('luv_tantalite_concentrate'),'mill')
        note(scene,[4.5,2.9,2.5],tr('110 s (2200 ticks) at 6144 EU/t. The IV commissioning report stays in the centrifuge.',
          '110 с (2200 тиков) при 6144 EU/t. Протокол приёмки сети IV остаётся в центрифуге.'),gt('gregsingularity_iv_commissioning_report'))
        warn(scene,[4.5,2.9,2.5],tr('No report in the centrifuge: nothing starts. Do not add it to the ME pattern, it is never returned to the network.',
          'Нет протокола в центрифуге: ничего не запустится. Не включай его в шаблон ME, в сеть он не вернётся.'))
      })

    event.create([gt('luv_machine_hull'),gt('luv_machine_casing')])
      .scene('gtibd_iv_hull',tr('First LuV hull on an ME order','Первый корпус LuV по заказу ME'),scene=>{
        scene.showBasePlate();block(scene,0,1,1,'ae2:pattern_provider');station(scene,1,'iv_assembler',1,1)
        step(scene,[1.5,1.8,1.5],tr('Pattern 1 goes to the IV assembler: LuV casing. It takes 1 thermal screen and 1450 mB lubricant.',
          'Шаблон 1 для сборщика IV: оболочка LuV. Она берёт 1 теплозащитный экран и 1450 мБ смазки.'),gt('luv_machine_casing'),'ram')
        note(scene,[1.5,1.8,1.5],tr('120 s (2400 ticks) at 7360 EU/t. Pull the casing back into ME with an import bus.',
          '120 с (2400 тиков) при 7360 EU/t. Забирай оболочку обратно в ME шиной импорта.'),'ae2:import_bus')

        block(scene,0,1,3,'expatternprovider:ex_pattern_provider');block(scene,1,1,3,'expatternprovider:ingredient_buffer')
        step(scene,[1.5,1.8,3.5],tr('Pattern 2 is the hull on the assembly line. Split its 8 item types over 8 buses through a filtered subnet.',
          'Шаблон 2: корпус на сборочной линии. Разведи его 8 видов предметов по 8 шинам через подсеть с фильтрами.'),k('venus_thermal_screen'))
        note(scene,[1.5,1.8,3.5],tr('The 8th bus gets the second thermal screen.','8-я шина получает второй теплозащитный экран.'))
        warn(scene,[1.5,1.8,3.5],tr('Items in the wrong bus order block the line. Follow the JEI order from the controller.',
          'Предметы не в том порядке шин блокируют линию. Держись порядка из JEI от контроллера.'))

        for(let x=2;x<=4;x++){block(scene,x,1,3,gt('hv_input_hatch'));scene.idle(12)}
        step(scene,[3,1.9,3.5],tr('Fluids: 1450 mB lubricant, 864 mB solder and 800 mB ceramic suspension. One hatch per fluid.',
          'Жидкости: 1450 мБ смазки, 864 мБ припоя и 800 мБ керамической суспензии. На каждую жидкость свой люк.'),gt('iv_input_hatch'),'wash')
        warn(scene,[3,1.9,3.5],tr('Two fluids in one hatch do not fit: a hatch holds one fluid type, and the order hangs.',
          'Две жидкости в одном люке не поместятся: люк держит один вид жидкости, и заказ зависнет.'))

        output(scene,4.5,2.3,3.5,gt('luv_machine_hull'))
        step(scene,[4.5,2.3,3.5],tr('The line runs 140 s (2800 ticks) at 7680 EU/t. The output bus returns the hull to ME.',
          'Линия работает 140 с (2800 тиков) при 7680 EU/t. Выходная шина вернёт корпус в ME.'),gt('luv_machine_hull'),'ram')
        note(scene,[4.5,2.3,3.5],tr('The first pair of nano mainframes for the hull also takes a screen: plan 3 screens for the first hull.',
          'Первая пара мейнфреймов для корпуса тоже берёт экран: на первый корпус планируй 3 экрана.'),gt('nano_processor_mainframe'))
      })
  })
}
