if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    function block(scene, pos, id) {
      scene.world.setBlock(pos,id,false)
      scene.world.showSection(pos,Facing.DOWN)
    }
    function step(scene, pos, text, ticks) {
      const caption = scene.text(ticks,text,pos).placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 8)
      return caption
    }
    function warn(scene, pos, text, ticks) {
      scene.text(ticks,text,pos).placeNearTarget().colored(PonderPalette.RED)
      scene.idle(ticks + 8)
    }
    function input(scene, pos, item) {
      scene.showControls(65,pos,PonderPointing.DOWN).withItem(item)
    }
    function sound(scene, id) {
      scene['addInstruction(java.util.function.Consumer)'](playing => {
        const ui = Client.screen
        if (!ui || typeof ui.getActiveScene !== 'function' || !playing.equals(ui.getActiveScene()) || !Client.player) return
        const events = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
        const Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
        Client.player.playSound(events.getValue(new Id('kubejs','fieldwork.' + id)),0.45,1)
      })
    }

    // Sources: zero_shift:chemical_reactor/petrochem/wash_crude, zero_shift:chemical_bath/petrochem/rinse_wash_cartridge,
    // zero_shift:centrifuge/petrochem/dewater_crude, zero_shift:chemical_bath/petrochem/regenerate_coalescer.
    event.create(['gtceu:gregsingularity_mv_coalescer','gtceu:gregsingularity_mv_saturated_coalescer','gtceu:mv_centrifuge'])
      .scene('gtibd_mv_dewatering',tr('Desalting and dewatering crude oil','Обессоливание и осушка нефти'),scene => {
        scene.showBasePlate()
        block(scene,[0,1,2],'gtceu:steel_drum')
        block(scene,[1,1,2],Block.id('gtceu:mv_chemical_reactor').with('facing','south'))
        input(scene,[1.5,2.1,2.5],'gtceu:gregsingularity_oil_wash_cartridge')
        sound(scene,'wash')
        step(scene,[1.5,1.6,2.5],tr('Step 1, MV chemical reactor: 1000 mB crude oil, 250 mB distilled water and a wash cartridge. 21 s (420 ticks) at 96 EU/t.',
          'Шаг 1, химреактор MV: 1000 мБ сырой нефти, 250 мБ дистиллята и промывочный картридж. 21 с (420 тиков) при 96 EU/t.'),105)
        step(scene,[1.5,1.6,2.5],tr('Out: 800 mB desalted crude, 400 mB salt water and a spent cartridge. Pipe the two fluids to separate tanks.',
          'На выходе 800 мБ обессоленной нефти, 400 мБ солёной воды и отработанный картридж. Разведи жидкости по разным бакам.'),105)
          .colored(PonderPalette.OUTPUT)
        warn(scene,[1.5,1.6,2.5],tr('Salt water has nowhere to go? The reactor output fills up and the cycle stops.',
          'Солёной воде некуда уйти? Выход реактора заполнится, и цикл встанет.'),95)

        block(scene,[1,1,4],Block.id('gtceu:mv_chemical_bath').with('facing','south'))
        input(scene,[1.5,2.1,4.5],'gtceu:gregsingularity_spent_oil_cartridge')
        step(scene,[1.5,1.6,4.5],tr('Rinse the spent cartridge in a chemical bath with 200 mB distilled water: 14 s (280 ticks), 24 EU/t. You get the strainer mesh back.',
          'Промой отработанный картридж в химванне 200 мБ дистиллята: 14 с (280 тиков), 24 EU/t. Сетка фильтра вернётся.'),110)

        block(scene,[2,1,2],'gtceu:steel_small_fluid_pipe')
        scene.world.modifyBlockEntityNBT([2,1,2], nbt => nbt.putInt('connections',48))
        block(scene,[3,1,2],Block.id('gtceu:mv_centrifuge').with('facing','south'))
        input(scene,[3.5,2.1,2.5],'gtceu:gregsingularity_mv_coalescer')
        sound(scene,'mill')
        step(scene,[3.5,1.6,2.5],tr('Step 2, MV centrifuge: 800 mB desalted crude and a clean coalescer. 13 s (260 ticks) at 96 EU/t.',
          'Шаг 2, центрифуга MV: 800 мБ обессоленной нефти и чистый коалесцер. 13 с (260 тиков) при 96 EU/t.'),100)
        const used = scene.world.createItemEntity([3.5,2,2.7],[0,.04,.12],Item.of('gtceu:gregsingularity_mv_saturated_coalescer'))
        scene.idle(12)
        scene.world.removeEntity(used)
        step(scene,[3.5,1.6,2.5],tr('Out: 750 mB washed crude for distillation and a saturated coalescer.',
          'На выходе 750 мБ промытой нефти для перегонки и насыщенный коалесцер.'),90)
          .colored(PonderPalette.OUTPUT)

        block(scene,[3,1,4],Block.id('gtceu:mv_chemical_bath').with('facing','south'))
        input(scene,[3.5,2.1,4.5],'gtceu:gregsingularity_mv_saturated_coalescer')
        sound(scene,'wash')
        step(scene,[3.5,1.7,4.5],tr('Regenerate it in a chemical bath: 200 mB distilled water, 16 s (320 ticks), 96 EU/t. Out: a clean coalescer and 150 mB salt water.',
          'Восстанови его в химванне: 200 мБ дистиллята, 16 с (320 тиков), 96 EU/t. На выходе чистый коалесцер и 150 мБ солёной воды.'),115)
        warn(scene,[3.5,1.6,2.5],tr('No clean coalescer, no dewatering: send each saturated one back through the bath.',
          'Без чистого коалесцера осушка не идёт: каждый насыщенный возвращай через ванну.'),95)
        warn(scene,[1.5,1.6,2.5],tr('96 EU/t is above LV. These steps need MV machines and MV power.',
          '96 EU/t выше предела LV. Для этих шагов нужны станки и питание MV.'),85)
      })

    // Sources: zero_shift:chemical_reactor/petrochem/separate_heavy_fraction, .../condition_light_fuel,
    // .../refine_dielectric_oil, zero_shift:chemical_bath/petrochem/impregnate_insulation, zero_shift:compressor/lv/steam_press_insulation.
    event.create(['gtceu:gregsingularity_mv_impregnated_insulation','gtceu:mv_chemical_reactor'])
      .scene('gtibd_mv_dielectric',tr('Oil for electrical insulation','Масло для электрической изоляции'),scene => {
        scene.showBasePlate()
        block(scene,[1,1,1],'gtceu:steel_drum')
        block(scene,[1,1,3],'gtceu:steel_drum')
        step(scene,[1.5,1.7,1.5],tr('Lubricant: 500 mB heavy fuel, 200 mB distilled water and a strainer mesh give 400 mB lubricant and a paraffin cake.',
          'Смазка: 500 мБ тяжёлой фракции, 200 мБ дистиллята и сетка фильтра дают 400 мБ смазки и парафиновый осадок.'),110)
        step(scene,[1.5,1.7,3.5],tr('Light fuel: 500 mB light fuel, 100 mB hydrogen and a cracking catalyst give 500 mB hydrocracked light fuel.',
          'Лёгкое топливо: 500 мБ лёгкой фракции, 100 мБ водорода и катализатор крекинга дают 500 мБ гидроочищенного топлива.'),110)

        block(scene,[2,1,2],Block.id('gtceu:mv_chemical_reactor').with('facing','south'))
        input(scene,[2.5,2.1,2.5],'gtceu:gregsingularity_paraffin_cake')
        sound(scene,'mill')
        step(scene,[2.5,1.6,2.5],tr('MV chemical reactor: 1 paraffin cake, 200 mB lubricant, 400 mB hydrocracked light fuel. 25 s (500 ticks) at 112 EU/t.',
          'Химреактор MV: 1 парафиновый осадок, 200 мБ смазки, 400 мБ гидроочищенного топлива. 25 с (500 тиков) при 112 EU/t.'),110)
          .colored(PonderPalette.INPUT)
        step(scene,[2.5,1.6,2.5],tr('Out: 500 mB dielectric oil.','На выходе 500 мБ электроизоляционного масла.'),60)
          .colored(PonderPalette.OUTPUT)
        warn(scene,[1.5,1.7,3.5],tr('Plain light fuel will not do: the recipe takes only the hydrocracked one.',
          'Обычная лёгкая фракция не подойдёт: рецепт берёт только гидроочищенное топливо.'),90)

        block(scene,[4,1,2],Block.id('gtceu:mv_chemical_bath').with('facing','south'))
        input(scene,[4.5,2.1,2.5],'gtceu:gregsingularity_pressed_insulation')
        sound(scene,'wash')
        step(scene,[4.5,1.6,2.5],tr('Chemical bath: 1 pressed insulation and 250 mB dielectric oil give 1 impregnated insulation. 12 s (240 ticks), 96 EU/t.',
          'Химванна: 1 прессованная изоляция и 250 мБ масла дают 1 пакет пропитанной изоляции. 12 с (240 тиков), 96 EU/t.'),110)
        step(scene,[4.5,1.6,2.5],tr('Pressed insulation comes from the compressor: 1 impregnated fibre gives 2 strips.',
          'Прессованную изоляцию делает компрессор: из 1 пропитанного волокна выходит 2 полосы.'),90)
        step(scene,[2.5,1.6,2.5],tr('For one HV casing and hull you need 3 packets and 650 mB more oil, 1400 mB in total: three reactor cycles.',
          'На оболочку и корпус HV нужны 3 пакета и ещё 650 мБ масла, всего 1400 мБ: три цикла реактора.'),105)
          .colored(PonderPalette.GREEN)
        warn(scene,[2.5,1.6,2.5],tr('Oil tank full and not drained? The reactor stops after the first batch.',
          'Бак с маслом полон и не откачивается? Реактор встанет после первой партии.'),85)
      })

    event.create(['ae2:pattern_provider','ae2:fluid_storage_cell_1k'])
      .scene('gtibd_mv_fluid_order',tr('First fluid order in ME','Первый заказ жидкости в ME'),scene => {
        scene.showBasePlate()
        block(scene,[0,1,2],'ae2:drive')
        block(scene,[1,1,2],'ae2:1k_crafting_storage')
        input(scene,[0.5,2,2.5],'ae2:fluid_storage_cell_1k')
        step(scene,[.8,1.7,2.5],tr('Put an item cell and a fluid cell into the drive. Connect a 1k crafting storage next to it.',
          'Поставь в привод предметную и жидкостную ячейки. Рядом подключи вычислительное хранилище 1k.'),90)
        block(scene,[2,1,2],'ae2:pattern_provider')
        block(scene,[3,1,2],Block.id('gtceu:mv_centrifuge').with('facing','south'))
        input(scene,[2.5,2,2.5],'ae2:processing_pattern')
        step(scene,[2.5,1.6,2.5],tr('Encode a processing pattern. In: 800 mB desalted crude and a clean coalescer. Out: 750 mB washed crude and a saturated coalescer.',
          'Закодируй шаблон обработки. Вход: 800 мБ обессоленной нефти и чистый коалесцер. Выход: 750 мБ промытой нефти и насыщенный коалесцер.'),120)
        step(scene,[2.5,1.6,2.5],tr('Put the pattern in the provider and place the provider against the MV centrifuge.',
          'Вставь шаблон в поставщик и поставь поставщик вплотную к центрифуге MV.'),90)
        input(scene,[4.2,1.8,2.5],'ae2:import_bus')
        sound(scene,'wash')
        step(scene,[3.9,1.6,2.5],tr('Put an import bus on the far side of the centrifuge. It pulls the washed crude and the saturated coalescer back into ME.',
          'Поставь шину импорта на дальнюю грань центрифуги. Она вернёт в ME промытую нефть и насыщенный коалесцер.'),110)
          .colored(PonderPalette.OUTPUT)
        warn(scene,[3.5,1.6,2.5],tr('Order stuck? Check that the import bus is on the same ME network and that the centrifuge does not push its output into the provider.',
          'Заказ завис? Проверь, что шина импорта в той же ME-сети и что центрифуга не выталкивает результат в поставщик.'),115)
        warn(scene,[0.5,1.7,2.5],tr('No fluid cell in the drive: the network cannot hold the 750 mB of washed crude.',
          'Без жидкостной ячейки в приводе сети негде хранить 750 мБ промытой нефти.'),95)
      })

    // Sources: zero_shift:assembler/hv/machine_casing, zero_shift:assembler/hv/machine_hull.
    event.create(['gtceu:hv_machine_casing','gtceu:hv_machine_hull'])
      .scene('gtibd_mv_to_hv',tr('HV casing and hull','Оболочка и корпус HV'),scene => {
        scene.showBasePlate()
        block(scene,[1,1,2],Block.id('gtceu:mv_assembler').with('facing','south'))
        input(scene,[1.5,2.1,2.5],'gtceu:gregsingularity_mv_impregnated_insulation')
        sound(scene,'ram')
        step(scene,[1.5,1.6,2.5],tr('HV casing in the MV assembler: 8 stainless plates, 2 arc shields, 2 stainless and 1 steel frame, 2 pressed frames, 2 seals, 1 insulation packet.',
          'Оболочка HV в сборщике MV: 8 нержавеющих листов, 2 дугозащиты, 2 рамы из нержавейки и 1 стальная, 2 прессованные рамы, 2 уплотнения, 1 пакет изоляции.'),125)
        step(scene,[1.5,1.6,2.5],tr('Fluid: 500 mB lubricant. 54 s (1080 ticks) at 112 EU/t.',
          'Жидкость: 500 мБ смазки. 54 с (1080 тиков) при 112 EU/t.'),80)
          .colored(PonderPalette.INPUT)
        block(scene,[3,1,2],'gtceu:steel_drum')
        input(scene,[1.5,2.1,2.5],'gtceu:hv_machine_casing')
        step(scene,[1.5,1.7,2.5],tr('HV hull: the casing, an MV hull, 2 insulation packets, gold and copper cables, contacts and the received refractory crate. Full list in JEI.',
          'Корпус HV: оболочка, корпус MV, 2 пакета изоляции, золотые и медный кабели, контакты и принятый ящик огнеупоров. Полный список в JEI.'),125)
        step(scene,[3.5,1.7,2.5],tr('Swap the fluid: the hull takes 650 mB dielectric oil. 61 s (1220 ticks) at 112 EU/t.',
          'Смени жидкость: корпусу нужно 650 мБ электроизоляционного масла. 61 с (1220 тиков) при 112 EU/t.'),95)
          .colored(PonderPalette.INPUT)
        warn(scene,[1.5,1.6,2.5],tr('An LV assembler cannot run these: 112 EU/t needs an MV assembler on MV power.',
          'Сборщик LV их не потянет: для 112 EU/t нужен сборщик MV на питании MV.'),85)
        const hull = scene.world.createItemEntity([1.5,2.3,2.8],[.10,.06,0],Item.of('gtceu:hv_machine_hull'))
        sound(scene,'strike')
        scene.idle(12)
        scene.world.removeEntity(hull)
        block(scene,[2,1,3],'gtceu:hv_machine_hull')
        step(scene,[2.5,1.6,3.5],tr('Every HV machine and generator needs its own hull. Plan the insulation and oil for each one.',
          'Каждому станку и генератору HV нужен свой корпус. Заранее готовь изоляцию и масло на каждый.'),90)
          .colored(PonderPalette.GREEN)
      })
  })
}
