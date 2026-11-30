if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    function show(scene,pos,id) {
      scene.world.setBlock(pos,id,false)
      scene.world.showSection(pos,Facing.DOWN)
      scene.idle(8)
    }
    function stage(scene,pos,caption,item,sound) {
      if(item)scene.showControls(55,pos,PonderPointing.DOWN).withItem(item)
      if(sound)scene['addInstruction(java.util.function.Consumer)'](playing=>{
        const screen=Client.screen
        if(!screen||typeof screen.getActiveScene!=='function'||!playing.equals(screen.getActiveScene())||!Client.player)return
        const events=Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
        const Id=Java.loadClass('net.minecraft.resources.ResourceLocation')
        Client.player.playSound(events.getValue(new Id('kubejs','fieldwork.'+sound)),0.4,1)
      })
      scene.text(100,caption,pos).placeNearTarget().attachKeyFrame()
      scene.idle(110)
    }
    function warn(scene,pos,caption) {
      scene.text(110,caption,pos).colored(PonderPalette.RED).placeNearTarget().attachKeyFrame()
      scene.idle(120)
    }
    function machine(id){return Block.id('gtceu:'+id).with('facing','south')}
    event.create(['ad_astra:engine_frame','ad_astra:steel_engine','gtceu:hv_forming_press'])
      .scene('gtibd_nether_rocket_press',tr('Main engine frame','Рама маршевого двигателя'),scene=>{
        scene.showBasePlate()
        show(scene,[1,1,2],'minecraft:basalt');show(scene,[2,1,2],'minecraft:netherrack')
        show(scene,[1,2,2],machine('hv_combustion'));show(scene,[2,2,2],machine('hv_forming_press'))
        stage(scene,[2.4,2.6,2.5],tr('Set up an HV forming press in the Nether. Power it and load 4 stainless steel plates.',
          'Установи пресс HV в Нижнем мире. Подай питание и четыре нержавеющие пластины.'),'gtceu:stainless_steel_plate','mill')
        stage(scene,[2.5,2.7,2.5],tr('Add a hot kanthal billet, 2 kanthal windings and an HV arc shield. After 32 s at 384 EU/t take the frame.',
          'Положи горячую заготовку, две канталовые обмотки и дугозащитный экран. Через 32 с при 384 EU/t забери раму.'),'gtceu:gregsingularity_hot_kanthal_billet','ram')
        warn(scene,[2.5,2.7,2.5],tr('In the Overworld the press will not run this recipe. It works only in the Nether.',
          'В обычном мире пресс этот рецепт не запустит. Он работает только в Нижнем мире.'))
        show(scene,[3,2,2],machine('hv_assembler'))
        stage(scene,[3.5,2.6,2.5],tr('Keep a separate frame for the engine, each tank and the NASA workbench.',
          'Сохрани по отдельной раме для двигателя, каждого бака и верстака NASA.'),'ad_astra:engine_frame')
        stage(scene,[3.5,2.6,2.5],tr('Engine: frame, HV motor, HV pump, 4 kanthal windings, 2 stainless plates, a switch contact and 650 mB dielectric oil.',
          'Двигатель: рама, мотор HV, насос HV, 4 канталовые обмотки, 2 нержавеющие пластины, контакт и 650 мБ электроизоляционного масла.'),'ad_astra:steel_engine')
      })
    event.create(['gtceu:hv_distillery','ad_astra:fuel_bucket','ae2:pattern_provider'])
      .scene('gtibd_orbital_fluid_order',tr('Ordering rocket fuel from ME','Заказ ракетного топлива из ME'),scene=>{
        scene.showBasePlate()
        show(scene,[0,1,2],'ae2:drive');show(scene,[1,1,2],'ae2:pattern_provider')
        show(scene,[2,1,2],machine('hv_chemical_reactor'))
        stage(scene,[2.5,1.8,2.5],tr('Pattern 1: 1000 mB diesel, 250 mB refinery gas and a cracking catalyst. Out: 1000 mB flight blend and an activated carrier.',
          'Шаблон 1: дизель 1000 мБ, нефтяной газ 250 мБ и катализатор. На выходе 1000 мБ смеси и один активированный носитель.'),'gtceu:gregsingularity_cracking_catalyst','wash')
        stage(scene,[2.5,1.8,2.5],tr('The HV reactor needs 27 s at 384 EU/t per batch.',
          'Реактор HV тратит на партию 27 с при 384 EU/t.'))
        show(scene,[3,1,2],machine('hv_distillery'))
        stage(scene,[3.4,1.7,2.5],tr('Leave the heat exchanger core in the distillery. Pattern 2 turns 1000 mB blend into 1000 mB fuel in 20 s.',
          'Оставь теплообменник в дистилляторе. Второй шаблон за 20 с превращает 1000 мБ смеси в 1000 мБ топлива.'),'gtceu:gregsingularity_heat_exchange_core','mill')
        warn(scene,[2.5,1.8,2.5],tr('List the activated carrier as an output too. Otherwise it blocks the reactor and the order stalls.',
          'Укажи активированный носитель в выходах шаблона. Иначе он забьёт реактор и заказ зависнет.'))
        show(scene,[4,1,2],'gtceu:steel_drum')
        stage(scene,[4.4,1.7,2.5],tr('Connect import buses to the outputs and order the fuel in the terminal.',
          'Подключи шины импорта к выдаче и закажи топливо в терминале.'),'ae2:import_bus')
        warn(scene,[4.4,1.7,2.5],tr('One launch burns 3000 mB. Order 3000 mB more and keep it for the return flight.',
          'Один старт сжигает 3000 мБ. Закажи ещё 3000 мБ и сохрани их для обратного полёта.'))
      })
    event.create(['ad_astra:nasa_workbench','ad_astra:tier_1_rocket','ad_astra:gregsingularity_launch_pad_tier_1'])
      .scene('gtibd_orbital_launch',tr('Launch pad and the first expedition','Стапель и первая экспедиция'),scene=>{
        scene.showBasePlate()
        show(scene,[1,1,2],'minecraft:smooth_stone_slab')
        scene.world.createItemEntity([1.5,1.65,2.5],[0,0,0],Item.of('ad_astra:nasa_workbench'))
        stage(scene,[1.5,1.8,2.5],tr('In the 6 middle cells lay, row by row, 2 HV casings, 2 pressed frames and 2 refractory liners. The nose cone goes on top.',
          'В центральные шесть ячеек уложи по рядам две оболочки HV, две штампованные рамы и два огнеупора. Сверху поставь нос.'),'ad_astra:rocket_nose_cone','ram')
        stage(scene,[1.5,2,2.5],tr('Put 4 fins on the sides, 2 tanks in the middle and the engine at the bottom. Take the rocket to the pad.',
          'По бокам поставь четыре стабилизатора, в середине два бака, внизу двигатель. Получившуюся ракету перенеси на площадку.'),'ad_astra:steel_engine','mill')
        stage(scene,[1.5,2,2.5],tr('An HV assembler builds the same rocket in 69 s at 480 EU/t with 576 mB solder. The workbench stays inside.',
          'Сборщик HV собирает ту же ракету за 69 с при 480 EU/t и 576 мБ припоя. Верстак остаётся внутри.'),'ad_astra:tier_1_rocket')
        show(scene,[3,1,2],'minecraft:polished_blackstone_slab')
        scene.world.createItemEntity([3.5,1.65,2.5],[0,0,0],Item.of('ad_astra:gregsingularity_launch_pad_tier_1'))
        stage(scene,[3.5,1.6,2.5],tr('Place one Tier I pad block. Leave a clear 7 × 7 square, 9 blocks of tower height and open sky.',
          'Поставь один блок площадки Tier I. Оставь свободный квадрат 7 × 7, 9 блоков высоты для башни и открытое небо.'),'ad_astra:gregsingularity_launch_pad_tier_1')
        stage(scene,[3.5,1.6,2.5],tr('Click the deck with the rocket. Put fuel buckets into its fuel slot, board and hold Space.',
          'Нажми ракетой по настилу. Положи вёдра с топливом в её слот топлива, сядь и удерживай пробел.'),'ad_astra:tier_1_rocket')
        warn(scene,[3.5,1.6,2.5],tr('Take a second Tier I pad and 3000 mB of fuel. Without them you cannot fly back.',
          'Возьми с собой вторую площадку Tier I и 3000 мБ топлива. Без них обратно не улететь.'))
      })
    event.create(['ad_astra:gregsingularity_lunar_vacuum_seal','gtceu:ev_machine_casing','gtceu:ev_machine_hull'])
      .scene('gtibd_lunar_vacuum_seal',tr('The first EV hull goes through the Moon','Первый корпус EV через Луну'),scene=>{
        scene.showBasePlate()
        show(scene,[1,1,2],'ad_astra:moon_stone');show(scene,[2,1,2],'ad_astra:moon_desh_ore');show(scene,[3,1,2],'gtceu:bauxite_ore')
        stage(scene,[2.5,1.7,2.5],tr('On the Moon mine desh breccia, raw desh and bauxite. Bauxite deposits lie between Y 12 and 58.',
          'На лунной поверхности добудь дешеносную брекчию, сырой деш и боксит. Бокситовые залежи ищи между Y 12 и 58.'),'ad_astra:raw_desh')
        stage(scene,[3.5,1.7,2.5],tr('Wash crushed bauxite in a chemical bath with 250 mB water to get washed bauxite.',
          'Промой дроблёный боксит в химической ванне с 250 мБ воды. Получишь промытый боксит.'),'gtceu:gregsingularity_washed_bauxite','wash')
        show(scene,[2,2,2],machine('hv_assembler'));show(scene,[1,2,2],machine('hv_combustion'))
        stage(scene,[2.5,2.7,2.5],tr('HV assembler: Moon concentrate, washed bauxite, 2 stainless plates and a gasket with 250 mB dielectric oil. 32 s give 2 seals.',
          'Сборщик HV: лунный концентрат, промытый боксит, 2 нержавеющие пластины и прокладка с 250 мБ масла. За 32 с выйдут два уплотнения.'),'ad_astra:gregsingularity_lunar_vacuum_seal','ram')
        warn(scene,[2.5,2.7,2.5],tr('The seal recipe runs only on the Moon. On Earth the assembler will not start.',
          'Уплотнение собирается только на Луне. На Земле сборщик не запустится.'))
        show(scene,[4,1,2],'gtceu:ev_machine_casing')
        stage(scene,[4.5,1.7,2.5],tr('Ship the seals to Earth. One goes into the EV casing, one more into the hull. Keep spares for the vacuum shop and control modules.',
          'Доставь серию на Землю. Уплотнение уйдёт в оболочку EV, ещё одно в корпус. Запас потребуется для вакуумного цеха и управляющих модулей.'),'gtceu:ev_machine_hull')
      })
    event.create(['ad_astra:gregsingularity_martian_pressure_liner','ad_astra:gregsingularity_venus_thermal_screen','ad_astra:gregsingularity_glacio_reference_crystal'])
      .scene('gtibd_outer_planet_returns',tr('Deliveries from the far bases','Поставки с дальних баз'),scene=>{
        scene.showBasePlate()
        show(scene,[1,1,2],'ad_astra:mars_stone');show(scene,[1,2,2],machine('ev_assembler'))
        stage(scene,[1.5,2.7,2.5],tr('Mars, EV assembler: Mars concentrate, raw scheelite, 2 ostrum plates, a liner preform and a Mercurian thermal insert.',
          'Марс, сборщик EV: концентрат Марса, сырой шеелит, 2 острумовые пластины, заготовка вкладыша и меркурианская термовставка.'),'ad_astra:gregsingularity_martian_pressure_liner','ram')
        stage(scene,[1.5,2.7,2.5],tr('Add 500 mB cleanroom rinse. In 41 s at 1920 EU/t you get 2 liners.',
          'Подай 500 мБ чистой промывки. За 41 с при 1920 EU/t получишь два вкладыша.'))
        show(scene,[2,1,2],'ad_astra:venus_stone');show(scene,[2,2,2],machine('iv_assembler'))
        stage(scene,[2.5,2.7,2.5],tr('Venus, IV assembler: heat shield blank, Venus concentrate, Martian grain, 2 vacuum tiles, a kanthal winding and 576 mB solder.',
          'Венера, сборщик IV: заготовка экрана, концентрат Венеры, марсианское зерно, 2 вакуумные плитки, канталовая обмотка и 576 мБ припоя.'),'ad_astra:gregsingularity_venus_thermal_screen','mill')
        stage(scene,[2.5,2.7,2.5],tr('50 s at 7680 EU/t give 2 heat shields. They are needed for LuV.',
          'За 50 с при 7680 EU/t выйдут два экрана. Они нужны для LuV.'))
        show(scene,[3,1,2],'ad_astra:glacio_stone');show(scene,[3,2,2],machine('luv_assembler'))
        stage(scene,[3.5,2.7,2.5],tr('Glacio: seed, prism, plasma coupon, raw naquadah, 4 ice shards and Ceres salt concentrate. Keep the Mars cassette in the assembler.',
          'На Гласио нужны затравка, призма, плазменный образец, наквада, 4 осколка льда и концентрат Цереры. В сборщике оставь кассету с Марса.'),'ad_astra:gregsingularity_glacio_reference_crystal','wash')
        stage(scene,[3.5,2.7,2.5],tr('Add 750 mB optical coolant. 63 s at 30720 EU/t give 2 crystals.',
          'Подай 750 мБ оптического теплоносителя. За 63 с при 30720 EU/t выйдут два кристалла.'))
        warn(scene,[2.5,2.7,2.5],tr('Each of these recipes runs only on its own planet. Built at home, the assembler will not start.',
          'Каждый из этих рецептов работает только на своей планете. Дома сборщик не запустится.'))
      })
    event.create(['ad_astra:gregsingularity_eva_chest','gtceu:raw_chalcopyrite','ad_astra:steel_tank'])
      .scene('gtibd_orbital_asteroid_mining',tr('Ore asteroids in Earth orbit','Рудные астероиды на орбите Земли'),scene=>{
        scene.showBasePlate()
        show(scene,[1,2,2],'minecraft:tuff');show(scene,[2,2,2],'minecraft:andesite');show(scene,[3,2,2],'minecraft:stone')
        stage(scene,[2.5,2.7,2.5],tr('From the orbital station fly out to the separate rock bodies. Take oxygen, a tool and a free cargo slot.',
          'С орбитальной станции отправляйся к отдельным каменным телам. Возьми кислород, инструмент и свободную грузовую ячейку.'),'ad_astra:gregsingularity_eva_helmet')
        warn(scene,[2.5,2.7,2.5],tr('Without a filled cylinder in the suit you suffocate in the vacuum between asteroids.',
          'Без заправленного баллона в скафандре ты задохнёшься в вакууме между астероидами.'))
        scene.world.hideSection([2,2,2],Facing.UP);scene.idle(14)
        show(scene,[2,2,2],'gtceu:chalcopyrite_ore');show(scene,[2,2,3],'gtceu:iron_ore')
        stage(scene,[2.5,2.7,2.5],tr('Strip the rock where the vein comes out. The belt repeats Overworld deposits: one body holds ores of one family.',
          'Сними породу у выхода жилы. Пояс повторяет составы месторождений обычного мира. В одном теле соседствуют руды одной семьи.'),'gtceu:raw_chalcopyrite','ram')
        show(scene,[4,1,2],'minecraft:barrel')
        stage(scene,[4.5,1.7,2.5],tr('Carry the raw ore to the crushers. The lunar seal needs Moon concentrate and an assembler on the Moon.',
          'Перевези сырьё к дробилкам. Для лунного уплотнения нужны прокалённый лунный концентрат и сборщик на Луне.'),'minecraft:raw_iron')
      })
  })
}
