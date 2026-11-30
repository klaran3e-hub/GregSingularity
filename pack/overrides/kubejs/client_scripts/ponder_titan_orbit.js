if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const k = id => global.gsItemId('titan_' + id)
    const gt = id => 'gtceu:' + id
    const amber = [0.88, 0.48, 0.17], cold = [0.40, 0.80, 0.86], spent = [0.55, 0.57, 0.34]
    function show(scene, pos, id) {
      scene.world.setBlock(pos, id, false)
      scene.world.showSection(pos, Facing.DOWN)
    }
    function flow(scene, at, motion, tint) {
      const Dust = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
      const Vec = Java.loadClass('org.joml.Vector3f')
      const particles = new Dust(new Vec(tint[0], tint[1], tint[2]), 0.66)
      scene.effects.emitParticles(at, scene.effects.simpleParticleEmitter(particles, motion), 0.55, 62)
    }
    function explain(scene, at, text, item, sound) {
      if (sound) scene['addInstruction(java.util.function.Consumer)'](playing => {
        const ui = Client.screen
        if (!Client.player || !ui || typeof ui.getActiveScene !== 'function' || !playing.equals(ui.getActiveScene())) return
        const sounds = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS
        const Id = Java.loadClass('net.minecraft.resources.ResourceLocation')
        const cue = sounds.getValue(new Id('kubejs','fieldwork.' + sound))
        if (cue) Client.player.playSound(cue, 0.36, 1)
      })
      if (item) scene.showControls(54, at, PonderPointing.DOWN).withItem(item)
      scene.text(104, text, at).placeNearTarget().attachKeyFrame()
      scene.idle(114)
    }
    function warn(scene, at, text) {
      scene.text(110, text, at).colored(PonderPalette.RED).placeNearTarget().attachKeyFrame()
      scene.idle(120)
    }
    event.create([k('wick'), 'ad_astra:gregsingularity_zpm_europa_membrane', k('seam_core')])
      .scene('gtibd_titan_extraction', tr('From the ice membrane to Titan condensate', 'От ледовой мембраны до конденсата Титана'), scene => {
        scene.showBasePlate()
        show(scene,[0,1,2],gt('zpm_chemical_bath'))
        flow(scene,[0.5,1.6,3.2],[0,0,-0.065],cold)
        explain(scene,[0.5,2,2.5],tr('Europa. Wash one membrane in 500 mB clean Ceres brine. Take out 2 sorption wicks after 48 s.',
          'Европа. Промой одну мембрану в 500 мБ чистого рассола Цереры. Через 48 с вынь две сорбционные вставки.'),k('wick'),'wash')
        show(scene,[2,1,2],k('seam_core'))
        show(scene,[3,1,2],gt('uv_chemical_reactor'))
        explain(scene,[2.5,2,2.5],tr('On Titan the mill turns 8 seam cores into calcined Titan concentrate.',
          'На Титане мельничная линия перерабатывает 8 кернов в прокалённый концентрат Титана.'),'ad_astra:gregsingularity_mill_titan_assay','mill')
        explain(scene,[3.5,2,2.5],tr('Feed the UV reactor the concentrate, one wick and 500 mB nitrogen. One batch takes 72 s.',
          'В реактор UV подай концентрат, одну вставку и 500 мБ азота. Партия идёт 72 с.'))
        show(scene,[4,1,2],'ae2:pattern_provider')
        flow(scene,[3.5,1.65,2.5],[0.08,0,0],amber)
        scene.world.createItemEntity([3.4,2.2,2.5],[0.035,0.08,0],Item.of(k('spent_wick')))
        explain(scene,[4.4,1.9,2.4],tr('Take 1500 mB condensate and the soaked wick. Both outputs of the same recipe go to orbit.',
          'Забери 1500 мБ конденсата и пропитанную вставку. На орбиту уходят оба выхода одного рецепта.'),k('spent_wick'),'wash')
        warn(scene,[2.5,2,2.5],tr('The wick bath runs only on Europa and the reactor only on Titan. Elsewhere the machines stay idle.',
          'Ванна для вставок работает только на Европе, а реактор только на Титане. В других мирах станки простаивают.'))
      })
    event.create([k('radiator_core'), 'gtceu:gregsingularity_uv_quench_cassette'])
      .scene('gtibd_titan_radiators', tr('Orbital distilling and the return cargo', 'Перегонка на орбите и обратный груз'), scene => {
        scene.showBasePlate()
        show(scene,[0,1,2],gt('uv_distillery'))
        flow(scene,[0.5,1.65,3.3],[0,0,-0.075],amber)
        explain(scene,[0.5,2,2.5],tr('Titan orbit. The distillery turns 1500 mB condensate into 1000 mB coolant in 56 s.',
          'Орбита Титана. Дистиллятор за 56 с превращает 1500 мБ конденсата в литр охладителя.'),gt('uv_distillery'),'wash')
        warn(scene,[0.5,2,2.5],tr('On the Titan surface this distillery recipe does not run. Distill only in orbit.',
          'На поверхности Титана этот рецепт дистиллятора не работает. Перегоняй только на орбите.'))
        show(scene,[2,1,2],gt('uv_chemical_bath'))
        flow(scene,[0.8,1.65,2.5],[0.09,0,0],cold)
        explain(scene,[2.5,2,2.5],tr('Measure 500 mB into the bath with the soaked wick. Keep the other 500 mB for the purge shop.',
          'Отмерь половину литра в ванну с пропитанной вставкой. Другие 500 мБ оставь для продувочного цеха.'),k('spent_wick'),'wash')
        scene.world.createItemEntity([2.6,2.2,2.5],[0.03,0.09,0],Item.of('2x '+k('radiator_core')))
        show(scene,[4,1,2],gt('zpm_chemical_reactor'))
        explain(scene,[3.5,2,2.5],tr('After 82 s take both radiators and 250 mB mother liquor. 2 radiators make a pair of quench cassettes.',
          'Через 82 с забери оба радиатора и 250 мБ маточного раствора. Два радиатора идут на пару кассет закалки.'),k('radiator_core'),'ram')
        explain(scene,[3.5,2,2.5],tr('Each 1440 mB batch of neutronium feed in the Nether uses one more radiator.',
          'На каждую варку 1440 мБ нейтрониевой подачи в Нижнем мире уходит ещё один радиатор.'))
        show(scene,[2,1,4],gt('uv_chemical_reactor'))
        flow(scene,[2.5,1.65,2.9],[0,0,0.08],spent)
        explain(scene,[2.5,2,4.5],tr('Return 250 mB mother liquor to Titan. With cassiterite sand dust and 250 mB helium it gives 500 mB more raw condensate.',
          'Верни 250 мБ маточного раствора на Титан. С пылью касситеритового песка и 250 мБ гелия он даёт ещё 500 мБ сырого конденсата.'),gt('cassiterite_sand_dust'),'wash')
      })
    event.create([k('spent_wick'),'ae2:quantum_ring'])
      .scene('gtibd_titan_freight', tr('Between the terminals of two spaceports', 'Между терминалами двух космопортов'), scene => {
        scene.showBasePlate()
        ;[1, 2, 3].forEach(y => {
          ;[1, 2, 3].forEach(x => { if (x !== 2 || y !== 2) show(scene,[x,y,2],'ae2:quantum_ring') })
          scene.idle(9)
        })
        show(scene,[2,2,2],'ae2:quantum_link')
        explain(scene,[2.5,2.5,2.5],tr('Build this frame in both ports: 8 rings in one plane with the link chamber in the middle. Power goes to the middle of a side.',
          'Собери такую раму в обоих портах. Восемь колец в одной плоскости, соединительная камера в центре. Питание подводится к середине стороны.'),'ae2:quantum_link','ram')
        show(scene,[0,2,2],'ae2:energy_cell')
        explain(scene,[1.5,2.5,2.5],tr('Power both sides and put one singularity of the same pair into each chamber. Both chunks must stay loaded.',
          'Подай питание с обеих сторон и поставь в камеры по одной сингулярности из одной пары. Оба чанка должны быть загружены.'),'ae2:quantum_entangled_singularity','mill')
        show(scene,[4,2,2],'ae2:pattern_provider')
        flow(scene,[1.15,2.35,2.2],[0.09,0,0],amber)
        explain(scene,[4.5,2.5,2.5],tr('The reactor pattern lists condensate and the wick. The bath pattern lists radiators and the liquor.',
          'Опиши в шаблоне реактора конденсат и вставку. В шаблоне ванны укажи радиаторы и обратку.'),'ae2:processing_pattern','wash')
        warn(scene,[4.5,2.5,2.5],tr('Full item or fluid cells stop the return. Keep free space in both kinds of cells.',
          'Заполненные предметные или жидкостные ячейки остановят возврат. Держи свободное место в обоих видах ячеек.'))
        flow(scene,[3.8,2.65,2.2],[-0.10,0,0],cold)
        explain(scene,[2.5,2.5,2.5],tr('Order two radiators from the ground terminal.',
          'Закажи два радиатора из наземного терминала.'),k('radiator_core'),'ram')
        warn(scene,[2.5,2.5,2.5],tr('If a port loses power or its chunk unloads, the link drops. Restore it so the order can come back.',
          'Если порт обесточен или выгружен, связь рвётся. Восстанови её, чтобы заказ смог вернуться.'))
      })
  })
}
