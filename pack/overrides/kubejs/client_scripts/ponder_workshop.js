if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const centre = [2, 1, 2]
    const label = [2.5, 2.1, 2.5]
    const ks = name => 'gtceu:gregsingularity_' + name

    function sound(scene, family) {
      scene['addInstruction(java.util.function.Consumer)'](playing => {
        var ui = Client.screen
        if (!ui || typeof ui.getActiveScene !== 'function' || !playing.equals(ui.getActiveScene()) || !Client.player) return
        var events = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
        var Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
        Client.player.playSound(events.getValue(new Id('kubejs', 'fieldwork.' + family)), 0.45, 1)
      })
    }
    function showBlock(scene, pos, block) {
      scene.world.setBlock(pos, block, false)
      scene.world.showSection(pos, Facing.DOWN)
    }
    function machine(id) {
      return Block.id(id).with('facing', 'south')
    }
    // Reading time grows with the English default text, which is what PonderJS holds in game.
    function readTicks(text) {
      return Math.max(60, Math.min(170, Math.round(String(text).length * 0.75) + 20))
    }
    function instruction(scene, text, pos) {
      const ticks = readTicks(text)
      scene.text(ticks, text, pos || label).attachKeyFrame()
      scene.idle(ticks + 8)
    }
    function note(scene, text, pos) {
      const ticks = readTicks(text)
      scene.text(ticks, text, pos || label)
      scene.idle(ticks + 8)
    }
    function warn(scene, text, pos) {
      const ticks = readTicks(text)
      scene.text(ticks, text, pos || label).colored(PonderPalette.RED).attachKeyFrame()
      scene.idle(ticks + 8)
    }
    // Lays the inputs out above the target, consumes the spent ones, shows the result and explains the step.
    function pass(scene, inputs, output, text, at) {
      const p = at || label
      const inputsOnTable = inputs.map((item, i) => ({
        display: scene.world.createItemEntity([p[0] - .8 + i * .42, p[1] + .13, p[2]], [.025, .08, 0], Item.of(item)),
        reusable: /^gtceu:flint_(knife|hammer|mortar)$/.test(item) || ['ingot_mould', 'bronze_mould_frame', 'forging_saddle'].some(name => global.gsItemId(name) === item || ks(name) === item)
      }))
      scene.idle(20)
      inputsOnTable.filter(entry => !entry.reusable).forEach(entry => scene.world.removeEntity(entry.display))
      var family = /washed|retted|dough|slip/.test(output) ? 'wash' : /ingot|roasted|biscuit|bread|fired|tuyere/.test(output) ? 'fire' : /flint|lapped/.test(output) ? 'knap' : /flour|chamotte|ramming|temper/.test(output) ? 'mill' : /fibre|bundle|cord|binding/.test(output) ? 'lash' : /plate|bank|register|blank|saddle|strap|rivet/.test(output) ? 'strike' : 'cut'
      sound(scene, family)
      const result = scene.world.createItemEntity(p, [.025, .095, 0], Item.of(output))
      instruction(scene, text, p)
      scene.world.removeEntity(result)
      inputsOnTable.filter(entry => entry.reusable).forEach(entry => scene.world.removeEntity(entry.display))
    }

    // ---------- Stone age ----------

    function flintKnife(scene) {
      scene.showBasePlate()
      showBlock(scene, centre, 'minecraft:gravel')
      scene.idle(15)
      instruction(scene, tr('The first knife is made by hand in the 2×2 inventory grid from flint, gravel, sand and washed fibre.',
        'Первый нож делается руками в сетке 2×2 инвентаря из кремня, гравия, песка и промытого волокна.'))
      pass(scene, ['4x minecraft:gravel'], 'minecraft:flint',
        tr('No flint? Four gravel in the 2×2 grid give one flint.', 'Нет кремня? Четыре гравия в сетке 2×2 дают один кремень.'))
      pass(scene, ['2x minecraft:flint', 'minecraft:gravel'], ks('scored_flint_core'),
        tr('Two flint and one gravel make a scored flint core.', 'Два кремня и один гравий дают надсечённое ядрище.'))
      pass(scene, [ks('scored_flint_core'), 'minecraft:gravel'], ks('flint_shard'),
        tr('Strike the core with one more gravel to split off a flint shard.', 'Ударь ядрище ещё одним гравием, чтобы отколоть кремнёвый скол.'))
      pass(scene, [ks('flint_shard'), 'minecraft:sand', ks('washed_fibre')], ks('lapped_edge'),
        tr('Grind the shard with any sand and one washed fibre to get a sharp edge.', 'Притри скол любым песком и одним промытым волокном. Получится острая кромка.'))
      pass(scene, [ks('lapped_edge'), ks('fibre_cord'), 'minecraft:stick', ks('washed_fibre')], 'gtceu:flint_knife',
        tr('Top row: edge and cord. Bottom row: stick and washed fibre. That is your flint knife.',
          'Верхний ряд: кромка и шнур. Нижний ряд: палка и промытое волокно. Это кремнёвый нож.'))
      warn(scene, tr('Swap the rows and nothing is crafted: the edge must lie above the stick.',
        'Если поменять ряды местами, рецепт не сработает: кромка должна лежать над палкой.'))
      note(scene, tr('The knife stays in the grid and only loses durability. It cuts pegs, slats and fibre.',
        'Нож остаётся в сетке и только теряет прочность. Им режут колышки, планки и волокно.'))
    }

    function fibreCord(scene) {
      const water = [2.5, 1.9, 2.5]
      scene.showBasePlate()
      showBlock(scene, centre, 'minecraft:water')
      scene.idle(15)
      instruction(scene, tr('Two sugar cane give 1 plant fibre. With a knife, two cane, wheat or kelp give 2.',
        'Два тростника дают 1 растительное волокно. С ножом два тростника, пшеница или ламинария дают 2.'))
      pass(scene, ['2x ' + ks('plant_fibre')], ks('retting_bundle'),
        tr('Tie two plant fibres into a retting bundle.', 'Свяжи два растительных волокна в мочильную связку.'))
      scene.showControls(70, water, PonderPointing.DOWN).rightClick().withItem(ks('retting_bundle'))
      pass(scene, [ks('retting_bundle')], ks('retted_bundle'),
        tr('Look at the water and right-click with the bundle. Sneak to soak up to 4 bundles at once.',
          'Посмотри на воду и нажми ПКМ связкой. С Shift размокнут до 4 связок сразу.'), water)
      warn(scene, tr('Aim at the water itself, no farther than 5 blocks. A click on the shore does nothing.',
        'Целься в саму воду, не дальше 5 блоков. Щелчок по берегу ничего не даст.'), water)
      pass(scene, [ks('retted_bundle'), 'minecraft:gravel'], '2x ' + ks('washed_fibre'),
        tr('Comb the wet bundle with gravel or a knife: 2 washed fibres.', 'Расчеши мокрую связку гравием или ножом: выйдет 2 промытых волокна.'))
      pass(scene, ['4x ' + ks('washed_fibre')], ks('fibre_cord'),
        tr('Four washed fibres in the 2×2 grid braid one fibre cord.', 'Четыре промытых волокна в сетке 2×2 сплетаются в один шнур.'))
      note(scene, tr('Later a chemical bath soaks 4 bundles in 250 mB of water in 5 seconds (100 ticks) at 24 EU/t.',
        'Позже химическая ванна размачивает 4 связки в 250 мБ воды за 5 секунд (100 тиков) при 24 EU/t.'))
    }

    function pocketBench(scene) {
      scene.showBasePlate()
      showBlock(scene, centre, 'minecraft:oak_log')
      scene.idle(15)
      instruction(scene, tr('The crafting table is built in the 2×2 grid. Keep the flint knife at hand: it stays in the grid.',
        'Верстак собирается в сетке 2×2. Держи кремнёвый нож под рукой: он остаётся в сетке.'))
      pass(scene, ['minecraft:stick', 'gtceu:flint_knife'], '2x ' + ks('wooden_peg'),
        tr('A stick and the knife: 2 wooden pegs.', 'Палка и нож: 2 деревянных колышка.'))
      pass(scene, ['3x minecraft:stick', 'gtceu:flint_knife'], ks('rough_slat'),
        tr('Three sticks and the knife: 1 rough slat.', 'Три палки и нож: 1 щепная планка.'))
      pass(scene, ['2x minecraft:stick', 'gtceu:flint_knife'], ks('haft_blank'),
        tr('Two sticks and the knife: 1 haft blank.', 'Две палки и нож: 1 заготовка рукояти.'))
      pass(scene, [ks('haft_blank'), ks('washed_fibre'), 'minecraft:sand', 'gtceu:flint_knife'], ks('tool_handle'),
        tr('Finish a haft blank with washed fibre and sand into a tool handle. The frame needs two.',
          'Доведи заготовку рукояти промытым волокном и песком. Получится рукоять, на раму нужны две.'))
      pass(scene, ['2x ' + ks('fibre_cord'), ks('washed_fibre')], ks('tool_binding'),
        tr('Tool binding: 2 cords and 1 washed fibre. The table takes three bindings in total.',
          'Обвязка: 2 шнура и 1 промытое волокно. Всего на верстак уйдут три обвязки.'))
      pass(scene, [ks('rough_slat'), ks('wooden_peg'), ks('fibre_cord'), ks('haft_blank')], ks('wedged_tenon'),
        tr('Wedged tenon: slat and peg on top, cord and haft blank below.', 'Столярный шип: планка и колышек сверху, шнур и заготовка рукояти снизу.'))
      pass(scene, ['3x ' + ks('rough_slat'), ks('tool_binding')], ks('workbench_top'),
        tr('Bench top: three slats and a binding in the bottom right cell.', 'Настил: три планки и обвязка в правой нижней клетке.'))
      pass(scene, ['2x ' + ks('tool_handle'), ks('wooden_peg'), ks('tool_binding')], ks('workbench_frame'),
        tr('Frame: handle and peg on top, binding and handle below.', 'Рама: рукоять и колышек сверху, обвязка и рукоять снизу.'))
      pass(scene, [ks('workbench_top'), ks('wedged_tenon'), ks('workbench_frame'), ks('tool_binding')], 'minecraft:crafting_table',
        tr('Top and tenon above, frame and binding below: the crafting table is ready.', 'Настил и шип сверху, рама и обвязка снизу: верстак готов.'))
      warn(scene, tr('Sticks are not cut without a knife in the grid. A worn-out knife breaks, so carve a spare edge early.',
        'Без ножа в сетке палки не режутся. Изношенный нож ломается, поэтому заготовь запасную кромку заранее.'))
    }

    function ceramics(scene) {
      const water = [1, 1, 2]
      const waterLabel = [1.5, 1.9, 2.5]
      scene.showBasePlate()
      showBlock(scene, water, 'minecraft:water')
      showBlock(scene, [3, 1, 2], 'minecraft:campfire')
      scene.idle(15)
      scene.showControls(70, waterLabel, PonderPointing.DOWN).rightClick().withItem('minecraft:clay_ball')
      pass(scene, ['minecraft:clay_ball'], ks('clay_slip_cake'),
        tr('Right-click water with a clay ball to wash it into a slip cake. Sneak to wash up to 4.',
          'Нажми ПКМ комком глины по воде, чтобы промыть его в лепёшку. С Shift промоешь до 4 сразу.'), waterLabel)
      pass(scene, [ks('clay_slip_cake')], ks('kiln_biscuit'),
        tr('Put the cake on a campfire. Firing takes 20 seconds (400 ticks) and gives a biscuit.',
          'Положи лепёшку на костёр. Обжиг идёт 20 секунд (400 тиков), выйдет черепок.'), [3.5, 2.1, 2.5])
      pass(scene, [ks('kiln_biscuit'), 'gtceu:flint_hammer'], '2x ' + ks('chamotte'),
        tr('Crush the biscuit with a hammer: 2 chamotte. A mortar gives 4.', 'Раздроби черепок молотом: 2 шамота. Ступка даст 4.'))
      pass(scene, [ks('chamotte'), ks('sand_temper'), '2x ' + ks('clay_slip_cake')], '3x ' + ks('ramming_mix'),
        tr('Chamotte, sand temper and 2 slip cakes give 3 ramming mix. Sand temper: sand, gravel and a hammer.',
          'Шамот, песчаная отощка и 2 лепёшки дают 3 набивной массы. Отощка: песок, гравий и молот.'))
      pass(scene, ['6x ' + ks('ramming_mix'), ks('wooden_peg')], ks('green_tuyere'),
        tr('Six ramming mix around a peg shape a green tuyere.', 'Шесть набивной массы вокруг колышка формуют сырую фурму.'))
      pass(scene, ['4x ' + ks('ramming_mix'), ks('kiln_biscuit')], ks('green_ingot_mould'),
        tr('Four ramming mix and a biscuit shape a green ingot mould.', 'Четыре набивной массы и черепок формуют сырую изложницу.'))
      scene.world.hideSection([3, 1, 2], Facing.UP)
      scene.idle(15)
      showBlock(scene, [3, 1, 2], Block.id('minecraft:furnace').with('facing', 'south'))
      scene.idle(10)
      pass(scene, [ks('green_ingot_mould')], ks('ingot_mould'),
        tr('Fire the green tuyere and mould in a furnace: 20 seconds (400 ticks) each.',
          'Обожги сырую фурму и изложницу в печи: по 20 секунд (400 тиков) каждую.'), [3.5, 2.1, 2.5])
      pass(scene, ['4x ' + ks('ramming_mix'), ks('sand_temper')], ks('unfired_crucible'),
        tr('A crucible takes 4 ramming mix and a sand temper. It fires for 28 seconds (560 ticks).',
          'Тигель: 4 набивной массы и отощка. Обжиг в печи 28 секунд (560 тиков).'), [3.5, 2.1, 2.5])
      warn(scene, tr('A green mould does not fit the bloomery. Only a fired ingot mould goes into the mould slot.',
        'Сырая изложница в горн не встанет. В слот формы подходит только обожжённая изложница.'), [3.5, 2.1, 2.5])
    }

    function oreWashing(scene) {
      const trough = centre
      scene.showBasePlate()
      showBlock(scene, trough, ks('ore_washing_trough'))
      scene.idle(15)
      pass(scene, ['minecraft:raw_copper', 'gtceu:flint_hammer'], ks('copper_grit'),
        tr('Crush raw ore with a hammer in the grid: one ore gives one grit. Copper, tin, iron and gold work.',
          'Разбей сырую руду молотом в сетке: одна руда даёт одну крупку. Подходят медь, олово, железо и золото.'))
      scene.showControls(60, label, PonderPointing.DOWN).rightClick().withItem(ks('copper_grit'))
      warn(scene, tr('A dry trough does nothing: the grit stays in your hand.', 'Сухой жёлоб не моет: крупка останется в руке.'))
      showBlock(scene, [1, 1, 2], 'minecraft:water')
      scene.idle(15)
      instruction(scene, tr('Place a water source right against any side wall of the trough.',
        'Поставь источник воды вплотную к любой боковой стенке жёлоба.'), [1.5, 1.9, 2.5])
      warn(scene, tr('Water above or below does not count, and flowing water is not a source.',
        'Вода сверху или снизу не считается, а течение не заменит источник.'), [1.5, 1.9, 2.5])
      scene.showControls(65, label, PonderPointing.DOWN).rightClick().whileSneaking().withItem(ks('copper_grit'))
      const feed = scene.world.createItemEntity([1.9, 2.1, 2.5], [.09, .05, 0], Item.of(ks('copper_grit')))
      scene.idle(16)
      scene.world.removeEntity(feed)
      sound(scene, 'wash')
      const concentrate = scene.world.createItemEntity([2.2, 2.1, 2.3], [-.035, .09, 0], Item.of(ks('washed_copper_grit')))
      const tailings = scene.world.createItemEntity([2.8, 2.1, 2.7], [.035, .09, 0], Item.of(ks('ore_tailings')))
      instruction(scene, tr('Right-click with grit: each grit gives one washed grit and one tailings. Sneak to wash up to 8.',
        'Нажми ПКМ крупкой: каждая даёт одну промытую крупку и одни хвосты. С Shift промоешь до 8 сразу.'))
      scene.world.removeEntity(concentrate)
      scene.world.removeEntity(tailings)
      note(scene, tr('Crushed GregTech ore can be washed here too. Keep the tailings: they go into fireclay later.',
        'Дроблёную руду GregTech тоже можно промыть здесь. Хвосты не выбрасывай: позже они пойдут в огнеупорную глину.'))
      pass(scene, ['2x ' + ks('washed_copper_grit'), ks('fired_crucible'), ks('washed_tin_grit')], ks('bronze_charge'),
        tr('Bronze charge: 2 washed copper grit on top, a fired crucible in the middle, 1 washed tin grit below.',
          'Бронзовая шихта: 2 промытые медные крупки сверху, обожжённый тигель в центре, 1 промытая оловянная крупка снизу.'))
      note(scene, tr('Later a chemical bath washes 4 grit with 250 mB of water in 8 seconds (160 ticks) at 24 EU/t.',
        'Позже химическая ванна промывает 4 крупки в 250 мБ воды за 8 секунд (160 тиков) при 24 EU/t.'))
    }

    // Field bloomery, from the pattern in startup_scripts/field_bloomery.js.
    // Aisles run from the back (z = 3) to the front (z = 0); each string is one height level.
    function bloomery(scene) {
      const tiles = {C: 'minecraft:cobblestone', M: ks('bloomery_masonry'), S: ks('bloomery_shoulder'), R: ks('bloomery_stack'), A: ks('bloomery_casting_basin'), K: 'gtceu:field_bloomery'}
      const layers = [['CCC', 'MMM', ' M ', '   ', '   '], ['CCC', 'M M', 'M M', ' S ', ' R '], ['CCC', 'MKM', ' M ', '   ', '   '], ['CCC', ' A ', '   ', '   ', '   ']]
      scene.showBasePlate()
      scene.scaleSceneView(0.78)
      instruction(scene, tr('You need 15 masonry blocks: 11 for the walls and 4 for the shoulder, stack and basin. 2 terracotta and a fired lining give 6.',
        'Нужно 15 блоков кладки: 11 в стены и 4 на переход, венец и чашу. 2 терракоты и обожжённая футеровка дают 6.'), [2.5, 1.5, 2.5])
      for (var y = 0; y < 5; y++) {
        layers.forEach((rows, z) => {
          rows[y].split('').forEach((key, x) => {
            if (key !== ' ') showBlock(scene, [x + 1, y + 1, 3 - z], key === 'K' ? Block.id(tiles.K).with('facing', 'north') : tiles[key])
          })
          if (rows[y].trim()) { sound(scene, 'ram'); scene.idle(5) }
        })
        if (y === 0) instruction(scene, tr('Layer 1: a solid 3×4 base of 12 cobblestone.', 'Слой 1: сплошное основание 3×4 из 12 блоков булыжника.'), [2.5, 1.6, 2])
        if (y === 1) {
          scene.showControls(72, [2.5, 2.4, 1], PonderPointing.DOWN).withItem('gtceu:field_bloomery')
          instruction(scene, tr('Layer 2: masonry around an empty cell. The furnace mouth stands in the front wall and faces the casting basin.',
            'Слой 2: кладка вокруг пустой клетки. Топочное окно стоит в передней стене и смотрит на литейную чашу.'), [2.5, 2.5, 1.1])
          warn(scene, tr('Leave the cell behind the mouth and both corners beside the basin empty.',
            'Клетка за окном и оба угла рядом с чашей должны остаться пустыми.'), [2.5, 2.5, 1.1])
        }
        if (y === 2) instruction(scene, tr('Layer 3: four masonry blocks around the empty chamber. The corners stay empty.',
          'Слой 3: четыре блока кладки вокруг пустой камеры. Углы остаются пустыми.'), [2.5, 3.2, 2.5])
        if (y === 4) instruction(scene, tr('Layers 4 and 5: the shoulder over the chamber, the stack on top of it.',
          'Слои 4 и 5: переход над камерой и венец поверх него.'), [2.5, 5, 2.5])
      }
      warn(scene, tr('A block in any empty cell or a missing one and the bloomery will not form. Compare with the preview in JEI.',
        'Лишний блок в пустой клетке или пропущенный блок, и горн не соберётся. Сверься с превью в JEI.'), [2.5, 3.2, 2.5])
      fireAndPour(scene)
    }
    function fireAndPour(scene) {
      const particles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')
      const Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
      const Vec = Java.loadClass('org.joml.Vector3f')
      const bronze = new Dust(new Vec(1.0, 0.43, 0.12), 0.65)
      const mouth = [2.5, 2.45, 0.98]
      const basin = [2.5, 2.42, 0.52]
      const emit = (pos, particle, motion, rate, ticks) =>
        scene.effects.emitParticles(pos, scene.effects.simpleParticleEmitter(particle, motion), rate, ticks)
      const token = (pos, item) => scene.world.createItemEntity(pos, [0, 0.065, 0], Item.of(item))
      const clear = tokens => tokens.forEach(t => scene.world.removeEntity(t))

      scene.showControls(62, mouth, PonderPointing.DOWN).rightClick()
      instruction(scene, tr('Right-click the mouth. Inputs: charge, fuel (coal or charcoal), mould. Outputs: casting, crucible, roasted feed.',
        'Нажми ПКМ по окну. Входы: шихта, топливо (уголь или древесный уголь), форма. Выходы: отливка, тигель, прокалённая шихта.'), mouth)
      scene.showControls(62, mouth, PonderPointing.DOWN).withItem(ks('bronze_charge'))
      const raw = [token([2.16, 2.8, 0.8], ks('bronze_charge')), token([2.83, 2.8, 0.8], 'minecraft:charcoal'), token([3.1, 2.8, 0.8], ks('ingot_mould'))]
      instruction(scene, tr('Load the bronze charge, 1 coal and the ingot mould. Roasting takes 10 seconds (200 ticks).',
        'Загрузи бронзовую шихту, 1 уголь и изложницу. Прокаливание длится 10 секунд (200 тиков).'), mouth)
      clear(raw)
      sound(scene, 'fire')
      emit([2.5, 6.02, 2.5], particles.SMOKE, [0, 0.055, 0], 0.35, 54)
      emit(mouth, particles.SMALL_FLAME, [0, 0.025, 0], 0.3, 36)
      const roasted = token([2.5, 2.58, 0.7], ks('roasted_alloy_feed'))
      instruction(scene, tr('The crucible with roasted feed lands in the third output. Move it back into the first input.',
        'Тигель с прокалённой шихтой попадёт в третий выход. Переложи его обратно в первый вход.'), mouth)
      clear([roasted])

      scene.showControls(64, mouth, PonderPointing.DOWN).withItem('minecraft:charcoal')
      const mould = token([3.00, 2.7, 0.60], ks('ingot_mould'))
      const fuel = token([2.16, 2.7, 0.82], '2x minecraft:charcoal')
      instruction(scene, tr('Leave the mould in place and add 2 coal. Pouring takes 18 seconds (360 ticks).',
        'Оставь изложницу на месте и добавь 2 угля. Отливка займёт 18 секунд (360 тиков).'), mouth)
      clear([fuel])
      sound(scene, 'fire')
      emit(mouth, particles.SMALL_FLAME, [0, 0.025, 0], 0.35, 30)
      emit([2.5, 6.02, 2.5], particles.SMOKE, [0, 0.055, 0], 0.28, 32)
      ;[0.93, 0.78, 0.63].forEach(z => {
        emit([2.5, 2.3, z], bronze, [0, -0.016, -0.04], 1, 18)
        scene.idle(4)
      })
      const ingot = token(basin, 'gtceu:bronze_ingot')
      const crucible = token([2.87, 2.43, 0.62], ks('fired_crucible'))
      instruction(scene, tr('Take 1 bronze ingot and the empty crucible from their outputs. The mould stays, the crucible goes into the next charge.',
        'Забери 1 бронзовый слиток и пустой тигель из их выходов. Изложница остаётся, тигель пойдёт в следующую шихту.'), basin)
      clear([mould, ingot, crucible])
      warn(scene, tr('Stuck? The roasted crucible is still in the output, the fuel slot is empty, or the casting output is full.',
        'Горн стоит? Прокалённый тигель остался в выходе, нет топлива или занят выход отливки.'), mouth)
    }

    function secondCast(scene) {
      scene.showBasePlate()
      showBlock(scene, centre, Block.id('gtceu:field_bloomery').with('facing', 'south'))
      scene.idle(15)
      pass(scene, ['3x gtceu:bronze_plate', ks('copper_strap'), '2x ' + ks('iron_rivet'), ks('ingot_mould')], ks('bronze_mould_frame'),
        tr('Reinforced mould: 3 bronze plates, a copper strap and 2 iron rivets around an ingot mould.',
          'Усиленная изложница: 3 бронзовые пластины, медная полоса и 2 железные заклёпки вокруг изложницы.'))
      pass(scene, [ks('roasted_alloy_feed'), '3x minecraft:charcoal', ks('bronze_mould_frame')], '2x gtceu:bronze_ingot',
        tr('Roasted feed, 3 coal and the frame: 2 bronze ingots in 22 seconds (440 ticks). The frame stays in its slot.',
          'Прокалённая шихта, 3 угля и усиленная изложница: 2 бронзовых слитка за 22 секунды (440 тиков). Изложница остаётся в слоте.'))
      warn(scene, tr('With only 2 coal the frame does not start: two ingots need 3 coal.',
        'С двумя углями усиленная изложница не запустится: на два слитка нужно 3 угля.'))
      pass(scene, ['2x ' + ks('washed_copper_grit'), ks('fired_crucible'), 'minecraft:charcoal'], ks('copper_charge'),
        tr('Pure metals: 2 washed grit, a crucible and charcoal (1 for copper, 2 for tin and gold) make a charge.',
          'Чистые металлы: 2 промытые крупки, тигель и древесный уголь (1 для меди, 2 для олова и золота) дают шихту.'))
      pass(scene, [ks('copper_charge'), '2x minecraft:charcoal', ks('ingot_mould')], 'minecraft:copper_ingot',
        tr('Charge, 2 coal and the ingot mould: 1 ingot in 18 seconds (360 ticks), no roasting needed.',
          'Шихта, 2 угля и изложница: 1 слиток за 18 секунд (360 тиков), прокаливать не нужно.'))
      note(scene, tr('An iron charge gives an iron bloom instead of an ingot.', 'Железная шихта даёт железную крицу, а не слиток.'))
    }

    function plateForging(scene) {
      scene.showBasePlate()
      showBlock(scene, centre, 'minecraft:crafting_table')
      scene.idle(15)
      pass(scene, ['2x minecraft:iron_ingot', 'gtceu:flint_hammer'], ks('hand_forged_plate'),
        tr('Hammer above two iron ingots: 1 hand-forged plate.', 'Молот над двумя железными слитками: 1 кованая пластина.'))
      pass(scene, ['2x minecraft:stone', '2x ' + ks('copper_strap'), ks('hand_forged_plate'), '3x ' + ks('fired_lining'), 'gtceu:flint_hammer'], ks('forging_saddle'),
        tr('Forging saddle: 2 stone, 2 copper straps, the forged plate and 3 fired linings, plus a hammer.',
          'Подкладка: 2 камня, 2 медные полосы, кованая пластина и 3 обожжённые футеровки, плюс молот.'))
      pass(scene, ['2x gtceu:bronze_ingot', 'gtceu:flint_hammer', ks('forging_saddle')], 'gtceu:bronze_plate',
        tr('Hammer on top, two ingots, saddle below: 1 plate. The hammer wears, the saddle stays.',
          'Молот сверху, два слитка, подкладка снизу: 1 пластина. Молот изнашивается, подкладка остаётся.'))
      pass(scene, ['2x gtceu:bronze_plate', 'gtceu:flint_hammer', ks('forging_saddle')], ks('stamped_bronze_blank'),
        tr('The same way two bronze plates become a stamped blank for the boiler.',
          'Так же две бронзовые пластины превращаются в штампованную заготовку для котла.'))
      scene.world.hideSection(centre, Facing.UP)
      scene.idle(15)
      showBlock(scene, [1, 1, 2], machine('gtceu:lp_steam_solid_boiler'))
      showBlock(scene, [2, 1, 2], 'gtceu:bronze_small_fluid_pipe')
      scene.world.modifyBlockEntityNBT([2, 1, 2], nbt => nbt.putInt('connections', 48))
      showBlock(scene, [3, 1, 2], machine('gtceu:lp_steam_forge_hammer'))
      scene.idle(15)
      instruction(scene, tr('Bring steam to the steam forge hammer with a bronze pipe.', 'Подведи пар к паровому молоту бронзовой трубой.'), [2.5, 1.7, 2.5])
      scene.showControls(60, [3.5, 2.1, 2.5], PonderPointing.DOWN).withItem('gtceu:bronze_ingot')
      pass(scene, ['gtceu:bronze_ingot'], 'gtceu:bronze_plate',
        tr('Under steam 1 ingot gives 1 plate: half the metal of hand forging. JEI lists 100 ticks per blow.',
          'Под паром 1 слиток даёт 1 пластину: вдвое меньше металла, чем вручную. В JEI удар длится 100 тиков.'), [3.5, 2.1, 2.5])
      warn(scene, tr('No steam, no blow. Fill the boiler with water first, then add fuel.',
        'Нет пара, нет удара. Сначала залей воду в котёл, потом клади топливо.'), [1.5, 2.1, 2.5])
      warn(scene, tr('Keep the steam vent of the hammer clear. A block on the vent face stops the machine.',
        'Не загораживай паровой выхлоп молота. Блок на грани выхлопа остановит станок.'), [3.5, 2.1, 2.5])
    }

    function boilerAssembly(scene) {
      scene.showBasePlate()
      showBlock(scene, centre, 'minecraft:crafting_table')
      scene.idle(15)
      pass(scene, ['5x gtceu:bronze_small_fluid_pipe', '2x ' + ks('copper_strap'), '2x ' + ks('iron_rivet')], ks('five_tube_register'),
        tr('Five-tube register: 5 small bronze pipes held by 2 copper straps and 2 iron rivets.',
          'Пятитрубный регистр: 5 малых бронзовых труб, 2 медные полосы и 2 железные заклёпки.'))
      pass(scene, ['4x ' + ks('stamped_bronze_blank'), '2x ' + ks('fired_lining'), '2x ' + ks('fibre_cord'), ks('iron_rivet')], ks('sealed_boiler_joint'),
        tr('Sealed joint: 4 stamped blanks, 2 fired linings, 2 cords and 1 rivet.',
          'Уплотнённый стык: 4 штампованные заготовки, 2 обожжённые футеровки, 2 шнура и 1 заклёпка.'))
      pass(scene, ['4x ' + ks('stamped_bronze_blank'), '2x ' + ks('five_tube_register'), '2x ' + ks('iron_rivet'), ks('sealed_boiler_joint')], ks('boiler_tube_bank'),
        tr('Tube bank: 2 registers, 4 stamped blanks, 2 rivets and the sealed joint in the centre.',
          'Трубный пакет: 2 регистра, 4 штампованные заготовки, 2 заклёпки и уплотнённый стык в центре.'))
      pass(scene, ['4x gtceu:bronze_plate', ks('packed_steam_valve'), '2x ' + ks('boiler_tube_bank'), 'gtceu:bronze_machine_casing', 'gtceu:bronze_firebox_casing'], 'gtceu:lp_steam_solid_boiler',
        tr('Boiler: 2 tube banks at the sides, valve on top, bronze casing in the centre, firebox below, 4 bronze plates in the corners.',
          'Котёл: 2 трубных пакета по бокам, клапан сверху, бронзовый корпус в центре, топка снизу, 4 бронзовые пластины по углам.'))
      note(scene, tr('One boiler takes 4 registers in total, that is 20 small bronze pipes.', 'Всего на котёл уйдут 4 регистра, то есть 20 малых бронзовых труб.'))
      scene.world.hideSection(centre, Facing.UP)
      scene.idle(15)
      showBlock(scene, centre, machine('gtceu:lp_steam_solid_boiler'))
      scene.idle(10)
      scene.showControls(60, label, PonderPointing.DOWN).rightClick().withItem('minecraft:water_bucket')
      instruction(scene, tr('Fill the cold boiler with water first. Add coal or charcoal only after that.',
        'Сначала залей воду в холодный котёл. Уголь или древесный уголь клади только после этого.'))
      warn(scene, tr('Never pour water into a hot, dry boiler: it explodes.', 'Никогда не заливай воду в раскалённый сухой котёл: он взорвётся.'))
    }

    function campBread(scene) {
      const water = [1.5, 1.9, 2.5]
      const fire = [3.5, 2.1, 2.5]
      scene.showBasePlate()
      showBlock(scene, [1, 1, 2], 'minecraft:water')
      showBlock(scene, [3, 1, 2], 'minecraft:campfire')
      scene.idle(15)
      pass(scene, ['3x minecraft:wheat', 'gtceu:flint_mortar'], '2x ' + ks('coarse_flour'),
        tr('Grind 3 wheat in a mortar: 2 coarse flour. A hammer gives only 1.', 'Разотри 3 пшеницы в ступке: 2 муки грубого помола. Молот даст только 1.'))
      scene.showControls(60, water, PonderPointing.DOWN).rightClick().withItem(ks('coarse_flour'))
      pass(scene, [ks('coarse_flour')], ks('camp_dough'),
        tr('Right-click water with flour to knead dough. Sneak to make up to 4.', 'Нажми ПКМ мукой по воде, чтобы замесить тесто. С Shift замесишь до 4.'), water)
      note(scene, tr('Away from water, flour and a clay bucket of water also make dough in the grid.',
        'Вдали от воды тесто замешивается в сетке из муки и глиняного ведра с водой.'), water)
      scene.showControls(60, fire, PonderPointing.DOWN).rightClick().withItem(ks('camp_dough'))
      pass(scene, [ks('camp_dough')], 'minecraft:bread',
        tr('Put the dough on the campfire: a loaf in 45 seconds (900 ticks).', 'Положи тесто на костёр: буханка будет готова через 45 секунд (900 тиков).'), fire)
      note(scene, tr('A furnace bakes it in 18 seconds (360 ticks), a smoker in 9 seconds (180 ticks).',
        'Печь испечёт за 18 секунд (360 тиков), коптильня за 9 секунд (180 тиков).'), fire)
      warn(scene, tr('The vanilla recipe of 3 wheat into bread is disabled. Bread only comes from dough.',
        'Обычный рецепт хлеба из 3 пшениц отключён. Хлеб получается только из теста.'), fire)
    }

    // ---------- Steam workshop ----------

    function steamTooling(scene) {
      const hammer = [1, 1, 2], compressor = [3, 1, 2]
      const hammerLabel = [1.5, 2.1, 2.5], compressorLabel = [3.5, 2.1, 2.5]
      scene.showBasePlate()
      showBlock(scene, hammer, machine('gtceu:lp_steam_forge_hammer'))
      showBlock(scene, compressor, machine('gtceu:lp_steam_compressor'))
      scene.idle(15)
      instruction(scene, tr('A steam valve is made of a spindle, packing and a valve body. The first one is crafted by hand, the steam machines speed up the rest.',
        'Паровой клапан собирается из золотника, набивки и корпуса. Первый делается вручную, следующие ускорят паровые станки.'), [2.5, 1.6, 2.5])
      pass(scene, ['2x gtceu:bronze_ingot', ks('copper_strap')], ks('valve_spindle_blank'),
        tr('Spindle blank: 2 bronze ingots in a column and a copper strap in a 3×3 table.',
          'Заготовка золотника: 2 бронзовых слитка столбиком и медная полоса на верстаке 3×3.'), [2.5, 2.1, 3.2])
      pass(scene, [ks('valve_spindle_blank'), '2x minecraft:sand', 'gtceu:flint_hammer', ks('forging_saddle')], ks('bronze_valve_spindle'),
        tr('By hand: blank, 2 sand, a hammer and the forging saddle give 1 spindle.',
          'Вручную: заготовка, 2 песка, молот и подкладка дают 1 золотник.'), [2.5, 2.1, 3.2])
      scene.showControls(55, hammerLabel, PonderPointing.DOWN).withItem(ks('valve_spindle_blank'))
      pass(scene, [ks('valve_spindle_blank')], '2x ' + ks('bronze_valve_spindle'),
        tr('The steam forge hammer gives 2 spindles from the same blank. JEI lists 140 ticks.',
          'Паровой молот даёт из той же заготовки 2 золотника. В JEI это 140 тиков.'), hammerLabel)
      pass(scene, ['3x ' + ks('washed_fibre'), ks('fibre_cord')], ks('braided_valve_packing'),
        tr('Packing by hand: 3 washed fibres over a cord give 1 ring.', 'Набивка вручную: 3 промытых волокна над шнуром дают 1 кольцо.'), [2.5, 2.1, 3.2])
      scene.showControls(55, compressorLabel, PonderPointing.DOWN).withItem(ks('tool_binding'))
      pass(scene, ['2x ' + ks('tool_binding')], '4x ' + ks('braided_valve_packing'),
        tr('The steam compressor turns 2 tool bindings into 4 packing rings. JEI lists 160 ticks.',
          'Паровой компрессор превращает 2 обвязки в 4 кольца набивки. В JEI это 160 тиков.'), compressorLabel)
      pass(scene, [ks('shaft_bushing'), '2x gtceu:bronze_small_fluid_pipe', ks('bronze_valve_spindle'), '2x gtceu:bronze_plate', ks('iron_rivet')], ks('unseated_steam_valve'),
        tr('Valve body: bushing on top, 2 small pipes beside the spindle, 2 bronze plates and a rivet below.',
          'Корпус клапана: втулка сверху, 2 малые трубы по бокам от золотника, 2 бронзовые пластины и заклёпка снизу.'), [2.5, 2.1, 3.2])
      pass(scene, [ks('unseated_steam_valve'), ks('braided_valve_packing'), 'gtceu:flint_hammer'], ks('packed_steam_valve'),
        tr('Seat a packing ring in the body and close it with a hammer. The valve goes into the boiler, LV turbine and coke oven hatch.',
          'Вставь кольцо набивки в корпус и закрой молотом. Клапан нужен котлу, турбине LV и люку коксовой печи.'), [2.5, 2.1, 3.2])
      warn(scene, tr('Steam machines stop without steam or with a blocked vent face. Keep the exhaust side open.',
        'Паровые станки встают без пара или с закрытым выхлопом. Держи сторону выхлопа свободной.'), [2.5, 1.6, 2.5])
    }

    // ---------- First LV ----------

    function lvTerminals(scene) {
      const bench = [1, 1, 2], end = [3.5, 1.8, 2.5], benchLabel = [1.5, 2.1, 2.5]
      scene.showBasePlate()
      showBlock(scene, bench, 'minecraft:crafting_table')
      scene.idle(15)
      pass(scene, ['gtceu:copper_plate'], '2x ' + ks('copper_contact_strip'),
        tr('The steam forge hammer splits 1 copper plate into 2 contact strips.', 'Паровой молот раскалывает 1 медную пластину на 2 контактные полосы.'), benchLabel)
      pass(scene, ['2x ' + ks('iron_rivet'), '2x ' + ks('copper_contact_strip'), 'gtceu:rubber_plate', ks('pressed_insulation')], ks('lv_terminal_block'),
        tr('Terminal block: 2 rivets on top, contact strips beside a rubber plate, pressed insulation below.',
          'Клеммник: 2 заклёпки сверху, контактные полосы по бокам от резиновой пластины, прессованная изоляция снизу.'), benchLabel)
      note(scene, tr('Later the assembler fits 4 terminals at once: 12 seconds (240 ticks), 24 EU/t and 144 mB of tin.',
        'Позже сборщик делает 4 клеммника сразу: 12 секунд (240 тиков), 24 EU/t и 144 мБ олова.'), benchLabel)
      pass(scene, ['4x ' + ks('stamped_bronze_blank'), '2x ' + ks('lv_terminal_block'), '2x gtceu:tin_single_cable', 'gtceu:lv_machine_casing'], 'gtceu:lv_machine_hull',
        tr('LV hull: terminals above and below the LV casing, tin cables at the sides, stamped blanks in the corners.',
          'Корпус LV: клеммники над и под оболочкой LV, оловянные кабели по бокам, штампованные заготовки по углам.'), benchLabel)
      note(scene, tr('A tin cable is a tin wire plus a rubber plate.', 'Оловянный кабель: оловянный провод и резиновая пластина.'), benchLabel)
      scene.world.hideSection(bench, Facing.UP)
      scene.idle(18)
      showBlock(scene, bench, Block.id('gtceu:lv_steam_turbine').with('facing', 'east'))
      showBlock(scene, [2, 1, 2], 'gtceu:tin_single_cable')
      scene.world.modifyBlockEntityNBT([2, 1, 2], nbt => nbt.putInt('connections', 48))
      showBlock(scene, [3, 1, 2], machine('gtceu:lv_assembler'))
      scene.idle(15)
      scene.showControls(60, [1.5, 2.2, 2.5], PonderPointing.DOWN).withItem('gtceu:bronze_small_fluid_pipe')
      instruction(scene, tr('Feed steam into a side of the LV steam turbine. Its front face outputs 32 V.',
        'Подай пар в боковую грань паровой турбины LV. Её передняя грань выдаёт 32 В.'), [1.5, 1.8, 2.5])
      scene.showControls(60, end, PonderPointing.DOWN).withItem('gtceu:tin_single_cable')
      instruction(scene, tr('Turn the front toward the tin cable and put the assembler at the other end.',
        'Разверни переднюю грань к оловянному кабелю и поставь сборщик на другом конце.'), end)
      warn(scene, tr('If the turbine front faces away from the cable, the assembler gets no power.',
        'Если передняя грань турбины смотрит мимо кабеля, сборщик останется без питания.'), [1.5, 1.8, 2.5])
      warn(scene, tr('LV machines take at most 32 V. A higher-tier source makes them explode.',
        'Станки LV держат не больше 32 В. Источник уровнем выше взорвёт их.'), end)
    }

    function lvSolder(scene) {
      const extractor = [1.5, 2.1, 2.5], assembler = [3.5, 2.1, 2.5]
      scene.showBasePlate()
      showBlock(scene, [1, 1, 2], machine('gtceu:lv_extractor'))
      scene.idle(15)
      pass(scene, ['2x gtceu:tin_single_wire', ks('copper_contact_strip'), ks('insulating_gum')], '2x ' + ks('tin_solder_preform'),
        tr('Solder preform: 2 tin wires, a contact strip and insulating gum give 2 preforms.',
          'Заготовка припоя: 2 оловянных провода, контактная полоса и изоляционная смола дают 2 заготовки.'), extractor)
      scene.showControls(60, extractor, PonderPointing.DOWN).withItem(ks('tin_solder_preform'))
      sound(scene, 'fire')
      instruction(scene, tr('The LV extractor melts one preform in 5 seconds (100 ticks) at 16 EU/t: 72 mB of tin. Run two cycles.',
        'Экстрактор LV плавит заготовку за 5 секунд (100 тиков) при 16 EU/t: 72 мБ олова. Проведи два цикла.'), extractor)
      showBlock(scene, [2, 1, 2], 'gtceu:steel_small_fluid_pipe')
      scene.world.modifyBlockEntityNBT([2, 1, 2], nbt => nbt.putInt('connections', 48))
      showBlock(scene, [3, 1, 2], machine('gtceu:lv_assembler'))
      scene.idle(15)
      instruction(scene, tr('Set the extractor output toward the pipe and turn on fluid auto-output. The assembler needs 144 mB.',
        'Направь выход экстрактора на трубу и включи автовывод жидкости. Сборщику нужно 144 мБ.'), [2.5, 1.7, 2.5])
      warn(scene, tr('With less than 144 mB of tin inside, the assembler does not start.',
        'Если в сборщике меньше 144 мБ олова, он не запустится.'), assembler)
      scene.showControls(65, assembler, PonderPointing.DOWN).withItem('gtceu:resin_printed_circuit_board')
      pass(scene, ['2x gtceu:resin_printed_circuit_board', '4x gtceu:resistor', '2x gtceu:vacuum_tube', '4x gtceu:tin_single_wire'], '2x gtceu:basic_electronic_circuit',
        tr('2 boards, 4 resistors, 2 vacuum tubes, 4 tin wires, 2 contact strips, 2 insulation: 2 circuits in 20 seconds (400 ticks), 16 EU/t.',
          '2 платы, 4 резистора, 2 лампы, 4 оловянных провода, 2 контакта, 2 изоляции: 2 схемы за 20 секунд (400 тиков), 16 EU/t.'), assembler)
      scene.world.hideSection([3, 1, 2], Facing.UP)
      scene.idle(15)
      showBlock(scene, [3, 1, 2], machine('gtceu:lv_circuit_assembler'))
      scene.idle(10)
      scene.showControls(65, assembler, PonderPointing.DOWN).withItem('gtceu:fine_copper_wire')
      pass(scene, ['4x gtceu:resin_printed_circuit_board', '8x gtceu:resistor', '4x gtceu:vacuum_tube', '8x gtceu:fine_copper_wire'], '4x gtceu:basic_electronic_circuit',
        tr('The circuit assembler turns the same 144 mB into 4 circuits: 4 boards, 8 fine copper wires, 18 seconds (360 ticks), 28 EU/t.',
          'Монтажный станок делает из тех же 144 мБ 4 схемы: 4 платы, 8 тонких медных проволок, 18 секунд (360 тиков), 28 EU/t.'), assembler)
      warn(scene, tr('A full output slot stops the line. Take the circuits out or set item auto-output.',
        'Полный выходной слот останавливает линию. Забирай схемы или включи автовывод предметов.'), assembler)
    }

    function lvContactor(scene) {
      const end = [2.5, 1.7, 3.5]
      scene.showBasePlate()
      showBlock(scene, [1, 1, 1], machine('gtceu:lv_wiremill'))
      scene.idle(10)
      scene.showControls(65, [1.5, 2.1, 1.5], PonderPointing.DOWN).withItem('gtceu:copper_foil')
      sound(scene, 'mill')
      instruction(scene, tr('The wiremill draws 1 copper foil into 2 fine wires in 5 seconds (100 ticks) at 16 EU/t. The coil needs 4.',
        'Волочильный станок тянет из 1 медной фольги 2 тонкие проволоки за 5 секунд (100 тиков) при 16 EU/t. На катушку нужно 4.'), [1.5, 1.7, 1.5])
      showBlock(scene, [3, 1, 1], machine('gtceu:lv_bender'))
      scene.idle(10)
      scene.showControls(65, [3.5, 2.1, 1.5], PonderPointing.DOWN).withItem(ks('lv_contact_bridge'))
      sound(scene, 'strike')
      instruction(scene, tr('The bender folds 2 contact strips into 1 contact bridge: 9 seconds (180 ticks), 24 EU/t.',
        'Гибочный станок складывает 2 контактные полосы в 1 мостик: 9 секунд (180 тиков), 24 EU/t.'), [3.5, 1.7, 1.5])
      note(scene, tr('Magnetic armature: 4 redstone, 2 iron plates, 2 stamped blanks and a turned spindle.',
        'Магнитный якорь: 4 редстоуна, 2 железные пластины, 2 штампованные заготовки и точёный вал.'), [2.5, 1.7, 1.5])
      showBlock(scene, [2, 1, 3], machine('gtceu:lv_circuit_assembler'))
      scene.idle(10)
      scene.showControls(75, end, PonderPointing.DOWN).withItem(ks('lv_line_contactor'))
      instruction(scene, tr('Circuit assembler: bridge, 2 terminals, 4 fine wires, armature, LV circuit, insulation and 144 mB tin. 18 seconds (360 ticks), 28 EU/t.',
        'Монтажный станок: мостик, 2 клеммника, 4 тонкие проволоки, якорь, схема LV, изоляция и 144 мБ олова. 18 секунд (360 тиков), 28 EU/t.'), end)
      warn(scene, tr('Missing one part or the tin? The recipe does not start. Check every slot against JEI.',
        'Нет одной детали или олова? Рецепт не запустится. Сверь каждый слот с JEI.'), end)
      showBlock(scene, [4, 1, 3], machine('gtceu:lv_energy_input_hatch'))
      scene.idle(10)
      instruction(scene, tr('The first contactor goes into the LV energy input hatch for the EBF. More go into the MV machine casing.',
        'Первый контактор идёт в энерговвод LV для электродомны. Следующие понадобятся для оболочки MV.'), [4.5, 1.6, 3.5])
    }

    function formingPress(scene) {
      const press = [2.5, 2.1, 2.5]
      scene.showBasePlate()
      showBlock(scene, [2, 1, 2], machine('gtceu:lv_forming_press'))
      showBlock(scene, [1, 1, 2], 'gtceu:lv_machine_hull')
      scene.idle(15)
      pass(scene, ['4x gtceu:iron_plate', 'gtceu:flint_hammer'], ks('iron_pressure_slug'),
        tr('Pressure slug: 3 iron plates on top, a hammer in the middle, 1 plate below.',
          'Заготовка под пресс: 3 железные пластины сверху, молот в центре, 1 пластина снизу.'), [2.5, 2.1, 3.2])
      const die = scene.world.createItemEntity([1.85, 1.9, 3.25], [0, .025, 0], Item.of('gtceu:plate_casting_mold'))
      scene.showControls(60, press, PonderPointing.DOWN).withItem('gtceu:plate_casting_mold')
      instruction(scene, tr('Power the LV forming press and put the plate casting mold in the second input slot.',
        'Подай питание LV на формовочный пресс. Пластинчатую форму положи во второй входной слот.'), [2.5, 1.5, 2.8])
      ;[0, 1].forEach(i => {
        const input = scene.world.createItemEntity([2.6, 1.8, 3.2], [0, .05, 0], Item.of(ks('iron_pressure_slug')))
        scene.idle(18)
        sound(scene, 'strike')
        scene.world.removeEntity(input)
        const product = scene.world.createItemEntity([3.05, 1.8, 3.2], [0, .08, 0], Item.of('pneumaticcraft:ingot_iron_compressed', 2))
        instruction(scene, i === 0
          ? tr('Load a slug: 2 compressed iron ingots in 12 seconds (240 ticks) at 24 EU/t.', 'Загрузи заготовку: 2 слитка прессованного железа за 12 секунд (240 тиков) при 24 EU/t.')
          : tr('Feed the next slug and take 2 more ingots. The mold stays in its slot.', 'Подай следующую заготовку и забери ещё 2 слитка. Форма остаётся в слоте.'), [2.8, 1.8, 3.2])
        scene.world.removeEntity(product)
      })
      scene.world.removeEntity(die)
      warn(scene, tr('No mold in the press means no recipe. The mold is not used up, so one is enough.',
        'Без формы в прессе рецепта нет. Форма не расходуется, хватит одной.'), press)
    }

    // ---------- Coke and first steel ----------
    // Coke oven and primitive blast furnace patterns match GTCEu 7.5.3 (GTMultiMachines):
    // coke oven XXX/XXX/XXX, XXX/X#X/XXX, XXX/XYX/XXX; blast furnace XXX x4, XXX/X&X/X#X/X#X, XXX/XYX/XXX/XXX.
    function firstSteel(scene) {
      const front = [2.5, 2.5, 3.95]
      const furnace = [1, 1, 1, 3, 4, 3]
      function course(y, brick, controller) {
        ;[1, 2, 3].forEach(z => [1, 2, 3].forEach(x => {
          // The centre is hollow on the coke oven's middle layer and on every blast furnace layer above the base.
          if (y > 1 && x === 2 && z === 2 && (controller === 'gtceu:primitive_blast_furnace' || y === 2)) return
          scene.world.setBlock([x, y, z], x === 2 && z === 3 && y === 2 ? Block.id(controller).with('facing', 'south') : brick, false)
        }))
        scene.world.showSection([1, y, 1, 3, y, 3], Facing.DOWN)
        sound(scene, 'strike')
        scene.idle(12)
      }
      scene.showBasePlate()
      scene.scaleSceneView(0.8)
      course(1, 'gtceu:coke_oven_bricks', 'gtceu:coke_oven')
      instruction(scene, tr('Coke oven, layer 1: a solid 3×3 of coke oven bricks. The whole oven takes 25 brick blocks.',
        'Коксовая печь, слой 1: сплошной квадрат 3×3 из коксового кирпича. Всего нужно 25 блоков кладки.'), [2.5, 1.6, 2.5])
      course(2, 'gtceu:coke_oven_bricks', 'gtceu:coke_oven')
      instruction(scene, tr('Layer 2: the controller in the middle of the front wall. The centre cell behind it stays empty.',
        'Слой 2: контроллер в центре передней стены. Клетка за ним остаётся пустой.'), front)
      course(3, 'gtceu:coke_oven_bricks', 'gtceu:coke_oven')
      instruction(scene, tr('Layer 3: close the top with a solid 3×3.', 'Слой 3: закрой верх сплошным квадратом 3×3.'), [2.5, 3.6, 2.5])
      pass(scene, ['3x minecraft:coal', '2x gtceu:charcoal_dust', 'gtceu:flint_hammer'], ks('coking_charge'),
        tr('Coking charge: 3 coal, 2 charcoal dust and a hammer in the grid.', 'Коксовая шихта: 3 угля, 2 древесноугольной пыли и молот в сетке.'), [2.5, 4.2, 3.6])
      scene.showControls(55, front, PonderPointing.DOWN).rightClick().withItem(ks('coking_charge'))
      sound(scene, 'fire')
      instruction(scene, tr('One charge bakes for 2 minutes (2400 ticks): 2 coke and 750 mB of creosote.',
        'Одна шихта коксуется 2 минуты (2400 тиков): 2 кокса и 750 мБ креозота.'), front)
      warn(scene, tr('Plain coal is not accepted, only the coking charge.', 'Обычный уголь печь не примет, только коксовую шихту.'), front)
      warn(scene, tr('Creosote collects inside. When its tank is full the oven stops: drain it, for example through a coke oven hatch in the wall.',
        'Креозот копится внутри. Когда бак полон, печь встаёт: сливай его, например, через люк коксовой печи в стене.'), front)
      scene.world.hideSection(furnace, Facing.UP)
      scene.idle(20)
      scene.world.setBlocks(furnace, 'minecraft:air', false)
      course(1, 'gtceu:firebricks', 'gtceu:primitive_blast_furnace')
      instruction(scene, tr('Primitive blast furnace, layer 1: a solid 3×3 of firebricks.', 'Примитивная доменная печь, слой 1: сплошной квадрат 3×3 из огнеупорного кирпича.'), [2.5, 1.6, 2.5])
      course(2, 'gtceu:firebricks', 'gtceu:primitive_blast_furnace')
      instruction(scene, tr('Layer 2: the controller in the middle of the front wall, an empty cell behind it.',
        'Слой 2: контроллер в центре передней стены, за ним пустая клетка.'), front)
      course(3, 'gtceu:firebricks', 'gtceu:primitive_blast_furnace')
      course(4, 'gtceu:firebricks', 'gtceu:primitive_blast_furnace')
      instruction(scene, tr('Layers 3 and 4: rings of 8 firebricks. The shaft stays open at the top. 32 firebricks in total.',
        'Слои 3 и 4: кольца из 8 кирпичей. Шахта остаётся открытой сверху. Всего 32 огнеупорных кирпича.'), [2.5, 4.6, 2.5])
      warn(scene, tr('Anything inside the shaft keeps the furnace from forming.', 'Любой блок внутри шахты не даст печи собраться.'), [2.5, 4.6, 2.5])
      pass(scene, ['2x ' + ks('lime_flux'), '2x minecraft:iron_ingot', '2x gtceu:charcoal_dust'], ks('steel_furnace_charge'),
        tr('Steel charge: 2 lime flux, 2 iron ingots and 2 charcoal dust.', 'Стальная шихта: 2 известкового флюса, 2 железных слитка и 2 древесноугольной пыли.'), [2.5, 5.2, 3.6])
      scene.showControls(50, front, PonderPointing.DOWN).withItem(ks('steel_furnace_charge'))
      instruction(scene, tr('Load the steel charge and 2 coke. The furnace runs without electricity.',
        'Загрузи стальную шихту и 2 кокса. Печь работает без электричества.'), front)
      sound(scene, 'fire')
      const billet = scene.world.createItemEntity([2.5, 1.8, 4.1], [0, .08, 0], Item.of('gtceu:steel_ingot'))
      const ashes = scene.world.createItemEntity([3.0, 1.8, 4.1], [0, .06, 0], Item.of('gtceu:dark_ash_dust'))
      instruction(scene, tr('After 110 seconds (2200 ticks) take 1 steel ingot and dark ash.', 'Через 110 секунд (2200 тиков) забери 1 стальной слиток и тёмную золу.'), [2.5, 1.8, 4.1])
      scene.world.removeEntity(billet)
      scene.world.removeEntity(ashes)
      warn(scene, tr('Iron with plain coal does not work here: the standard GregTech steel recipes are disabled.',
        'Железо с обычным углём здесь не плавится: стандартные рецепты стали GregTech отключены.'), front)
      note(scene, tr('Steel plates: 2 steel ingots, 2 iron plates, a rivet and a hammer make a press blank. The steam forge hammer rolls it into 2 plates.',
        'Стальные пластины: 2 стальных слитка, 2 железные пластины, заклёпка и молот дают заготовку. Паровой молот раскатает её в 2 пластины.'), front)
    }

    // ---------- Registration ----------
    const section = (items, id, title, callback) => event.create(items).scene('gtibd_field_' + id, title, callback)
    section(['minecraft:flint', ks('flint_shard'), ks('scored_flint_core'), ks('lapped_edge'), 'gtceu:flint_knife'], 'flint',
      tr('The first knife', 'Первый нож'), flintKnife)
    section([ks('plant_fibre'), ks('retting_bundle'), ks('retted_bundle'), ks('washed_fibre'), ks('fibre_cord')], 'fibre',
      tr('From stalk to cord', 'От стебля до шнура'), fibreCord)
    section([ks('rough_slat'), ks('wooden_peg'), ks('haft_blank'), ks('wedged_tenon'), 'minecraft:crafting_table'], 'bench',
      tr('A crafting table in the pocket grid', 'Верстак в карманной сетке'), pocketBench)
    section([ks('clay_slip_cake'), ks('kiln_biscuit'), ks('chamotte'), ks('ramming_mix'), ks('fired_tuyere'), ks('ingot_mould')], 'ceramics',
      tr('Clay and chamotte', 'Глина и шамот'), ceramics)
    section([ks('ore_washing_trough'), ks('ore_tailings'), ks('copper_grit'), ks('tin_grit'), ks('iron_grit'), ks('gold_grit')], 'wash',
      tr('Ore and running water', 'Руда и проточная вода'), oreWashing)
    section(['gtceu:field_bloomery', ks('bloomery_masonry'), ks('bloomery_shoulder'), ks('bloomery_stack'), ks('bloomery_casting_basin'), ks('hearth_bellows'), ks('bronze_charge')], 'shaft',
      tr('Building the field bloomery', 'Кладка полевого горна'), bloomery)
    section([ks('roasted_alloy_feed'), ks('bronze_mould_frame')], 'cast',
      tr('Double casting and pure metals', 'Двойная отливка и чистые металлы'), secondCast)
    section([ks('forging_saddle'), ks('stamped_bronze_blank'), 'gtceu:lp_steam_forge_hammer'], 'plate',
      tr('Forging by hand and with steam', 'Ковка вручную и под паром'), plateForging)
    section([ks('turned_spindle'), ks('grinding_runner'), ks('hand_pump_barrel'), ks('five_tube_register'), ks('boiler_tube_bank'), 'gtceu:lp_steam_solid_boiler'], 'boiler',
      tr('Assembling the first boiler', 'Сборка первого котла'), boilerAssembly)
    section([ks('coarse_flour'), ks('camp_dough')], 'food',
      tr('Bread on a campfire', 'Хлеб на костре'), campBread)
    event.create(['gtceu:lp_steam_forge_hammer', 'gtceu:lp_steam_compressor', ks('packed_steam_valve')]).scene('gtibd_valve_tooling',
      tr('Spindles and packing with steam', 'Золотники и набивка на пару'), steamTooling)
    event.create(['gtceu:lv_machine_hull', ks('lv_terminal_block')]).scene('gtibd_lv_terminals',
      tr('From terminal block to the first grid', 'От клеммника до первой сети'), lvTerminals)
    event.create(['gtceu:lv_extractor', 'gtceu:lv_assembler', ks('tin_solder_preform')]).scene('gtibd_lv_solder_line',
      tr('Tin for batch soldering', 'Олово для серийной пайки'), lvSolder)
    event.create(['gtceu:lv_circuit_assembler', ks('lv_contact_bridge'), ks('lv_line_contactor')]).scene('gtibd_lv_contactor',
      tr('Building the line contactor', 'Как собрать силовой контактор'), lvContactor)
    event.create(['gtceu:lv_forming_press', ks('iron_pressure_slug')]).scene('gtibd_forming_press',
      tr('Batch forming in GregTech', 'Серийная формовка в GregTech'), formingPress)
    event.create(['gtceu:coke_oven', 'gtceu:primitive_blast_furnace', ks('steel_furnace_charge')]).scene('gtibd_first_steel',
      tr('Coke and the first steel', 'Кокс и первая сталь'), firstSteel)
  })
}
