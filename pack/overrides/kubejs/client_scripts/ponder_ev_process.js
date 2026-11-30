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

    event.create([k('ev_rutile_filter_cake'),k('purified_rutile'),k('titanium_reduction_charge')])
      .scene('gtibd_ev_rutile',tr('From ilmenite to titanium charge','От ильменита до титановой шихты'),scene=>{
        scene.showBasePlate()
        station(scene,0,'hv_mixer')
        step(scene,[0.5,1.8,2.5],tr('HV mixer: 2 crushed ilmenite, 2 washed bauxite, 2 endstone grit and 500 mB distilled water.',
          'Смеситель HV: 2 дроблёного ильменита, 2 промытого боксита, 2 концентрата эндерняка и 500 мБ дистиллята.'),gt('crushed_ilmenite_ore'),'mill')
        note(scene,[0.5,1.8,2.5],tr('Out: 1000 mB rutile slurry in 32 s (640 ticks) at 480 EU/t.',
          'Выход: 1000 мБ рутиловой пульпы за 32 с (640 тиков) при 480 EU/t.'))

        station(scene,1,'hv_centrifuge')
        step(scene,[1.5,1.8,2.5],tr('Put a strainer mesh into the HV centrifuge. It is not consumed and stays in the slot.',
          'Положи в центрифугу HV фильтровальную сетку. Она не расходуется и остаётся в слоте.'),k('strainer_mesh'),'wash')
        output(scene,1.5,2.2,2.5,k('ev_rutile_filter_cake'))
        note(scene,[1.5,1.8,2.5],tr('1000 mB slurry gives 2 rutile filter cakes and 500 mB salt water in 35 s (700 ticks).',
          'Из 1000 мБ пульпы выйдут 2 рутиловых фильтр-кека и 500 мБ солёной воды за 35 с (700 тиков).'),k('ev_rutile_filter_cake'))
        warn(scene,[1.5,1.8,2.5],tr('No mesh in the centrifuge: the recipe will not start, even though the mesh comes back.',
          'Без сетки центрифуга не запустится, хотя сама сетка возвращается.'))

        station(scene,2,'hv_chemical_reactor')
        step(scene,[2.5,1.8,2.5],tr('HV chemical reactor: 2 filter cakes, 1 lime flux, 250 mB distilled water and 200 mB shield gas.',
          'Химический реактор HV: 2 фильтр-кека, 1 известковый флюс, 250 мБ дистиллята и 200 мБ защитного газа.'),gt('gregsingularity_lime_flux'),'mill')
        note(scene,[2.5,1.8,2.5],tr('Out: 2 purified rutile and ore tailings in 46 s (920 ticks).',
          'Выход: 2 очищенного рутила и рудные хвосты за 46 с (920 тиков).'),k('purified_rutile'))

        station(scene,3,'hv_mixer')
        step(scene,[3.5,1.8,2.5],tr('Mixer: 3 purified rutile and 3 aluminium dust give 2 titanium reduction charges in 46 s (920 ticks).',
          'Смеситель: 3 очищенного рутила и 3 алюминиевой пыли дают 2 шихты для восстановления титана за 46 с (920 тиков).'),gt('aluminium_dust'),'mill')

        output(scene,3.5,2.3,2.5,k('hot_titanium_billet'))
        step(scene,[3.5,2.2,2.5],tr('Blast furnace at 2700 K: 1 charge and 400 mB argon give a hot titanium billet in 60 s (1200 ticks) at 480 EU/t.',
          'Электродомна на 2700 K: 1 шихта и 400 мБ аргона дают горячую титановую болванку за 60 с (1200 тиков) при 480 EU/t.'),k('hot_titanium_billet'))
        warn(scene,[3.5,2.2,2.5],tr('Cupronickel coils (1800 K) are too cold for this. Use kanthal coils (2700 K) or better.',
          'Катушки из мельхиора (1800 K) не подойдут. Нужны катушки из кантала (2700 K) или лучше.'))
        note(scene,[3.5,2.2,2.5],tr('The hot billet goes to the vacuum freezer. See the next scene.',
          'Горячую болванку отправь в вакуумную морозилку. Это следующая сцена.'),gt('vacuum_freezer'))
      })

    event.create([k('ev_vacuum_getter'),k('ev_spent_getter'),gt('vacuum_freezer')])
      .scene('gtibd_ev_quench',tr('Vacuum freezer in cutaway','Вакуумная морозилка в разрезе'),scene=>{
        scene.showBasePlate()
        const parts={'1,1,0':'vacuum_freezer','0,1,1':'hv_input_bus','0,0,1':'hv_input_hatch','0,2,1':'hv_input_hatch',
          '0,1,2':'hv_energy_input_hatch','1,1,2':'maintenance_hatch','2,1,1':'hv_output_bus','2,2,1':'hv_output_hatch'}
        for(let y=0;y<3;y++){
          for(let x=0;x<3;x++)for(let z=0;z<3;z++){
            if(x===1&&y===1&&z===1)continue
            let id=parts[[x,y,z].join(',')]
            block(scene,x+1,y+1,z+1,id?Block.id(gt(id)).with('facing','north'):gt('frostproof_machine_casing'))
          }
          scene.idle(16)
        }
        step(scene,[2.5,2.5,1.2],tr('Vacuum freezer: a 3x3x3 cube of frostproof casings with an empty centre. The controller sits in the front face.',
          'Вакуумная морозилка: куб 3x3x3 из морозостойких корпусов, центр пустой. Контроллер стоит в передней грани.'),gt('frostproof_machine_casing'),'ram')
        note(scene,[2.5,2.5,1.2],tr('Hatches replace any casing. Check the exact layout in the JEI multiblock preview.',
          'Люки ставятся на место любого корпуса. Точную схему смотри в предпросмотре мультиблока в JEI.'))
        step(scene,[1.2,2.5,3.5],tr('Back wall: HV energy hatch and maintenance hatch.',
          'Задняя стенка: энерголюк HV и люк обслуживания.'),gt('hv_energy_input_hatch'))
        step(scene,[1.2,2.5,2.5],tr('Left side: item input bus for the hot billet and a clean vacuum getter.',
          'Слева: предметная входная шина для горячей болванки и чистого поглотительного картриджа.'),k('ev_vacuum_getter'))
        step(scene,[1.2,3.5,2.5],tr('Two fluids need two input hatches: one for chilled coolant, one for shield gas.',
          'Две жидкости требуют двух входных люков: один для охлаждённого теплоносителя, другой для защитного газа.'),gt('hv_input_hatch'),'wash')
        note(scene,[2.5,2.5,1.2],tr('Per billet: 1 getter, 1000 mB chilled coolant and 150 mB shield gas. 47 s (940 ticks) at 480 EU/t.',
          'На одну болванку: 1 картридж, 1000 мБ охлаждённого теплоносителя и 150 мБ защитного газа. 47 с (940 тиков) при 480 EU/t.'),k('hot_titanium_billet'))
        output(scene,3.6,3.5,2.5,gt('titanium_ingot'))
        step(scene,[3.8,2.5,2.5],tr('Right side: output bus and output hatch. Out: titanium ingot, spent getter and 1000 mB warm coolant.',
          'Справа: выходная шина и выходной люк. Выход: титановый слиток, отработанный картридж и 1000 мБ нагретого теплоносителя.'),gt('titanium_ingot'),'ram')
        warn(scene,[3.8,2.5,2.5],tr('The getter comes back spent, not clean. Without regeneration the next batch has no getter.',
          'Картридж возвращается отработанным, а не чистым. Без регенерации на следующую партию картриджа не будет.'))
        warn(scene,[3.8,3.5,2.5],tr('A full output hatch stops the freezer. Drain warm coolant back to the loop.',
          'Переполненный выходной люк останавливает морозилку. Отводи нагретый теплоноситель обратно в контур.'))
        warn(scene,[1.2,2.5,3.5],tr('The tungstensteel quench draws 1536 EU/t: one HV energy hatch is not enough, use an EV hatch.',
          'Закалка вольфрамовой стали берёт 1536 EU/t: одного энерголюка HV мало, ставь энерголюк EV.'))
      })

    event.create([gt('hv_chemical_reactor'),k('ev_filter_pleat'),gt('steel_drum')])
      .scene('gtibd_ev_coolant',tr('Coolant loop and getter rinse','Контур теплоносителя и промывка картриджей'),scene=>{
        scene.showBasePlate()
        block(scene,0,1,2,'ae2:pattern_provider');station(scene,1,'hv_chemical_reactor')
        step(scene,[1.5,1.7,2.5],tr('First fill: the reactor takes 1 paraffin cake, 1 strainer mesh, 1000 mB distilled water and 300 mB shield gas.',
          'Первая заправка: реактор берёт 1 парафиновый осадок, 1 фильтровальную сетку, 1000 мБ дистиллята и 300 мБ защитного газа.'),gt('gregsingularity_paraffin_cake'),'wash')
        note(scene,[1.5,1.7,2.5],tr('Out: 1000 mB warm coolant in 38 s (760 ticks). Here the mesh is consumed.',
          'Выход: 1000 мБ нагретого теплоносителя за 38 с (760 тиков). Здесь сетка расходуется.'))
        step(scene,[1.5,1.7,2.5],tr('Filtering: keep a strainer mesh in the reactor, it is not consumed. Add 1000 mB warm coolant and 100 mB distilled water.',
          'Очистка: держи в реакторе фильтровальную сетку, она не расходуется. Подай 1000 мБ нагретого теплоносителя и 100 мБ дистиллята.'),k('strainer_mesh'),'wash')
        note(scene,[1.5,1.7,2.5],tr('Out: 1000 mB filtered coolant and 100 mB salt water in 18 s (360 ticks) at 384 EU/t.',
          'Выход: 1000 мБ очищенного теплоносителя и 100 мБ солёной воды за 18 с (360 тиков) при 384 EU/t.'))
        warn(scene,[1.5,1.7,2.5],tr('Encode first fill and filtering as separate patterns: one eats the mesh, the other keeps it.',
          'Первую заправку и очистку кодируй разными шаблонами: одна съедает сетку, другая оставляет её.'))

        station(scene,2,'vacuum_freezer')
        step(scene,[2.5,1.7,2.5],tr('Re-chill in the vacuum freezer: 1000 mB filtered coolant becomes 1000 mB chilled coolant in 13 s (260 ticks) at 480 EU/t.',
          'Охлаждение в вакуумной морозилке: 1000 мБ очищенного теплоносителя дают 1000 мБ охлаждённого за 13 с (260 тиков) при 480 EU/t.'),gt('vacuum_freezer'),'mill')
        warn(scene,[2.5,1.7,2.5],tr('Empty loop: if warm coolant is not sent back to the reactor, the freezer stops after a few batches.',
          'Пустой контур: если нагретый теплоноситель не идёт обратно в реактор, морозилка встанет через пару партий.'))

        station(scene,3,'hv_chemical_bath')
        step(scene,[3.5,1.7,2.5],tr('HV chemical bath: 1 spent getter and 250 mB distilled water give a clean getter and 100 mB salt water.',
          'Химическая ванна HV: 1 отработанный картридж и 250 мБ дистиллята дают чистый картридж и 100 мБ солёной воды.'),k('ev_spent_getter'),'wash')
        note(scene,[3.5,1.7,2.5],tr('Rinse takes 21 s (420 ticks) at 384 EU/t.',
          'Промывка идёт 21 с (420 тиков) при 384 EU/t.'),k('ev_vacuum_getter'))

        block(scene,4,1,2,gt('steel_drum'))
        step(scene,[4.5,1.7,2.5],tr('Drain salt water into a drum. Keep chilled coolant and clean getters in stock in ME.',
          'Сливай солёную воду в бочку. Держи в ME запас охлаждённого теплоносителя и чистых картриджей.'),'ae2:import_bus')
        warn(scene,[4.5,1.7,2.5],tr('A full drum backs up the reactor and the whole loop stops.',
          'Полная бочка запирает реактор, и весь контур встаёт.'))
      })

    event.create([k('ev_rinsed_wafer'),k('ev_alignment_coupon'),gt('cleanroom')])
      .scene('gtibd_ev_cleanroom',tr('From ceiling filters to the alignment coupon','От фильтров на крыше до калибровочной пластины'),scene=>{
        scene.showBasePlate()
        for(let x=0;x<5;x++)for(let z=0;z<5;z++)block(scene,x,1,z,gt('plascrete'))
        for(let y=2;y<5;y++){
          for(let x=0;x<5;x++)for(let z=0;z<5;z++){
            if(x!==0&&x!==4&&z!==0&&z!==4)continue
            if(x===2&&z===4&&y<4){block(scene,x,y,z,Block.id('minecraft:iron_door').with('half',y===2?'lower':'upper'));continue}
            let id=x===0&&y===2&&z===2?'hv_energy_input_hatch':x===4&&y===2&&z===2?'maintenance_hatch':'plascrete'
            block(scene,x,y,z,gt(id))
          }
          scene.idle(9)
        }
        for(let x=0;x<5;x++)for(let z=0;z<5;z++)block(scene,x,5,z,gt(x===2&&z===2?'cleanroom':x>0&&x<4&&z>0&&z<4?'filter_casing':'plascrete'))
        step(scene,[2.5,5.5,2.5],tr('Cleanroom 5x5x5 of plascrete. The ceiling has 8 filter casings around the controller in the centre.',
          'Чистая комната 5x5x5 из пластобетона. На потолке 8 фильтрующих корпусов вокруг контроллера в центре.'),gt('filter_casing'),'ram')
        step(scene,[0.5,2.5,2.5],tr('In the walls: energy hatch, maintenance hatch and an iron door. Check the rules in the JEI multiblock preview.',
          'В стенах: энерголюк, люк обслуживания и железная дверь. Правила сборки смотри в предпросмотре мультиблока в JEI.'),gt('hv_energy_input_hatch'))
        note(scene,[2.5,5.5,2.5],tr('Power it, close the door and wait until the controller reports the room as clean.',
          'Подай питание, закрой дверь и дождись, пока контроллер покажет, что комната чистая.'))
        warn(scene,[2.5,2.5,4.5],tr('An open door or no power lowers cleanliness, and cleanroom recipes stop.',
          'Открытая дверь или нет питания: чистота падает, и рецепты чистой комнаты встают.'))
        scene.world.hideSection([0,5,0,4,5,4],Facing.UP);scene.world.hideSection([0,2,0,4,4,4],Facing.UP);scene.idle(18)

        station(scene,1,'hv_chemical_bath',2,2)
        step(scene,[1.5,2.7,2.5],tr('HV chemical bath inside: 1 conditioned wafer and 250 mB clean rinse give a rinsed wafer and 200 mB salt water.',
          'Химическая ванна HV внутри: 1 подложка после вакуумной обработки и 250 мБ чистой промывки дают промытую подложку и 200 мБ солёной воды.'),k('ev_rinsed_wafer'),'wash')
        note(scene,[1.5,2.7,2.5],tr('Rinse takes 24 s (480 ticks) at 480 EU/t.','Промывка идёт 24 с (480 тиков) при 480 EU/t.'))
        station(scene,2,'hv_laser_engraver',2,2)
        step(scene,[2.5,2.7,2.5],tr('HV laser engraver: rinsed wafer and laser mask give an etched wafer in 35 s (700 ticks). The mask is consumed.',
          'Лазерный гравёр HV: промытая подложка и лазерная маска дают гравированную подложку за 35 с (700 тиков). Маска расходуется.'),gt('gregsingularity_laser_mask'),'mill')
        station(scene,3,'ev_laser_engraver',2,2);output(scene,3.5,3.2,2.5,k('ev_alignment_coupon'))
        step(scene,[3.5,2.7,2.5],tr('EV laser engraver: etched wafer and titanium plate give the alignment coupon in 42 s (840 ticks) at 1920 EU/t.',
          'Лазерный гравёр EV: гравированная подложка и титановая пластина дают калибровочную пластину за 42 с (840 тиков) при 1920 EU/t.'),k('ev_alignment_coupon'),'mill')
        warn(scene,[3.5,2.7,2.5],tr('1920 EU/t is EV. An HV engraver cannot cut the coupon.',
          '1920 EU/t это уровень EV. Гравёр HV калибровочную пластину не сделает.'))
        warn(scene,[1.5,2.7,2.5],tr('All three recipes need a cleanroom. A machine standing outside will not start them.',
          'Все три рецепта требуют чистой комнаты. Станок снаружи их не запустит.'))
        note(scene,[3.5,2.7,2.5],tr('Next, the coupon goes to the assembler with the lunar vacuum seal.',
          'Дальше калибровочная пластина идёт в сборщик вместе с лунным уплотнением.'),ad('gregsingularity_lunar_vacuum_seal'))
      })

    event.create([k('ev_liner_preform'),k('ev_mercury_thermal_insert'),gt('iv_machine_hull')])
      .scene('gtibd_ev_two_planets',tr('Two flights for the first IV hull','Два рейса для первого корпуса IV'),scene=>{
        scene.showBasePlate()
        block(scene,0,1,2,ad('moon_stone'));block(scene,1,1,2,ad('mars_stone'));block(scene,2,1,2,ad('mercury_stone'));block(scene,3,1,2,ad('mars_stone'))
        step(scene,[0.5,1.7,2.5],tr('On Earth, the EV assembler takes 2 titanium plates, a vacuum gasket, the lunar seal, the alignment coupon and 300 mB lubricant.',
          'На Земле сборщик EV берёт 2 титановые пластины, вакуумное и лунное уплотнения, калибровочную пластину и 300 мБ смазки.'),k('ev_liner_preform'),'ram')
        note(scene,[0.5,1.7,2.5],tr('Out: 1 liner preform in 49 s (980 ticks) at 1920 EU/t.',
          'Выход: 1 заготовка напорного вкладыша за 49 с (980 тиков) при 1920 EU/t.'))
        step(scene,[1.5,1.7,2.5],tr('Mars and Mercury need a tier 2 rocket. On Mars, mine ostrum for the plates.',
          'Для Марса и Меркурия нужна ракета второго уровня. На Марсе добудь острум на пластины.'),ad('ostrum_plate'))
        note(scene,[1.5,1.7,2.5],tr('Take a heat-resistant suit, oxygen, an EV bath and an EV assembler, and fuel for the way back.',
          'Возьми термостойкий скафандр, кислород, ванну и сборщик EV, а также топливо на обратный путь.'),ad('netherite_space_suit'))

        station(scene,2,'ev_chemical_bath',2)
        step(scene,[2.5,2.7,2.5],tr('On Mercury, the EV bath takes 1 calcined Mercury assay and 500 mB chilled coolant.',
          'На Меркурии ванна EV берёт 1 прокалённый концентрат Меркурия и 500 мБ охлаждённого теплоносителя.'),ad('gregsingularity_mill_mercury_assay'),'wash')
        note(scene,[2.5,2.7,2.5],tr('Out: thermal insert and 500 mB warm coolant in 45 s (900 ticks) at 1920 EU/t.',
          'Выход: термовставка и 500 мБ нагретого теплоносителя за 45 с (900 тиков) при 1920 EU/t.'),k('ev_mercury_thermal_insert'))
        warn(scene,[2.5,2.7,2.5],tr('This recipe runs only on Mercury. The same bath on Earth will not start it.',
          'Этот рецепт работает только на Меркурии. На Земле та же ванна его не запустит.'))

        station(scene,3,'ev_assembler',2)
        step(scene,[3.5,2.7,2.5],tr('Back on Mars, the EV assembler takes the insert, the preform, 2 ostrum plates, a calcined Mars assay and raw scheelite.',
          'Вернись на Марс. Сборщик EV берёт термовставку, заготовку, 2 пластины острума, прокалённый концентрат Марса и шеелит.'),k('martian_pressure_liner'),'ram')
        note(scene,[3.5,2.7,2.5],tr('Add 500 mB clean rinse. Out: 2 Martian pressure liners in 41 s (820 ticks). Mars only.',
          'Добавь 500 мБ чистой промывки. Выход: 2 марсианских баровкладыша за 41 с (820 тиков). Только на Марсе.'))

        block(scene,4,1,2,'ae2:pattern_provider');output(scene,4.5,2.3,2.5,gt('iv_machine_hull'))
        step(scene,[4.5,1.7,2.5],tr('At the base: IV casing and IV hull each use 1 liner and 700 mB lubricant at 1920 EU/t.',
          'На базе: оболочка IV и корпус IV берут по 1 вкладышу и 700 мБ смазки при 1920 EU/t.'),gt('iv_machine_hull'))
        note(scene,[4.5,1.7,2.5],tr('Casing 91 s (1820 ticks), hull 106 s (2120 ticks). Encode both and order the hull: the casing is made first.',
          'Оболочка 91 с (1820 тиков), корпус 106 с (2120 тиков). Закодируй оба шаблона и закажи корпус: оболочка сделается первой.'))
        warn(scene,[4.5,1.7,2.5],tr('One flight gives exactly 2 liners. Spend one elsewhere and the hull order waits for another flight.',
          'Один рейс даёт ровно 2 вкладыша. Потратишь один на другое, и заказ корпуса будет ждать нового рейса.'))
      })
  })
}
