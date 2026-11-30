if (typeof Ponder !== 'undefined') {
  // Captions are tr(English, Russian). English is the PonderJS default; tools/build-ponder-lang.mjs writes both lang files.
  // Sources: server_scripts/luv_fusion.js, zpm_fusion.js, uv_fusion.js (recipes, fusionStartEU) and the GTCEu 7.5.3
  // fusion reactor descriptions (hatch tiers, 10M/20M/40M EU buffer per energy hatch).
  const tr = global.gsPonderText || ((en, ru) => en)
  Ponder.registry(event => {
    const reactors = ['gtceu:luv_fusion_reactor', 'gtceu:zpm_fusion_reactor', 'gtceu:uv_fusion_reactor']
    const facing = (id, side) => Block.id(id).with('facing', side)

    function say(scene, ticks, text, at, color) {
      let caption = scene.text(ticks, text, at)
      if (color) caption = caption.colored(color)
      caption.placeNearTarget().attachKeyFrame()
      scene.idle(ticks + 10)
    }

    // A straight piece of the ring: casing floor, coil core between glass walls, casing roof.
    function ring(scene, casing, coil) {
      scene.world.setBlocks([0, 1, 2, 4, 1, 2], casing, false)
      scene.world.showSection([0, 1, 2, 4, 1, 2], Facing.DOWN)
      scene.idle(15)
      scene.world.setBlocks([0, 2, 2, 4, 2, 2], coil, false)
      scene.world.showSection([0, 2, 2, 4, 2, 2], Facing.DOWN)
      scene.idle(15)
      scene.world.setBlocks([0, 2, 1, 4, 2, 1], 'gtceu:fusion_glass', false)
      scene.world.setBlocks([0, 2, 3, 4, 2, 3], 'gtceu:fusion_glass', false)
      scene.world.showSection([0, 2, 1, 4, 2, 1], Facing.SOUTH)
      scene.world.showSection([0, 2, 3, 4, 2, 3], Facing.NORTH)
      scene.idle(15)
      scene.world.setBlocks([0, 3, 2, 4, 3, 2], casing, false)
      scene.world.showSection([0, 3, 2, 4, 3, 2], Facing.DOWN)
      scene.idle(15)
    }

    event.create(reactors).scene('gs_fusion_ring', tr('Fusion ring, coils and ignition energy', 'Кольцо термояда, катушки и энергия поджига'), scene => {
      scene.showBasePlate()
      scene.idle(10)
      const core = [2.5, 2.5, 2.5]
      ring(scene, 'gtceu:fusion_casing', 'gtceu:superconducting_coil')
      say(scene, 130, tr('This is a short straight piece of the ring. Build the full ring by the multiblock preview in JEI: casing floor, coils in the middle, casing roof.',
        'Это короткий прямой участок кольца. Полное кольцо строй по превью мультиблока в JEI: пол из корпусов, катушки посередине, крыша из корпусов.'), core)
      say(scene, 120, tr('Fusion Reactor MK I takes fusion casings and superconducting coils. The pack makes both in the assembler at LuV power.',
        'Термоядерный реактор MK I собирается из термоядерных корпусов и сверхпроводящих катушек. В сборке они делаются в сборщике на питании LuV.'), [2.5, 1.5, 2.5])

      scene.world.setBlock([1, 2, 3], facing('gtceu:luv_energy_input_hatch', 'south'), false)
      scene.world.setBlock([1, 2, 1], facing('gtceu:luv_input_hatch', 'north'), false)
      scene.world.setBlock([3, 2, 1], facing('gtceu:luv_input_hatch', 'north'), false)
      scene.world.setBlock([3, 3, 2], facing('gtceu:luv_output_hatch', 'up'), false)
      scene.world.setBlock([2, 2, 3], facing('gtceu:luv_fusion_reactor', 'south'), true)
      scene.idle(20)
      say(scene, 130, tr('The controller and the hatches replace ring blocks only in the spots the preview marks. Two fluid inputs and one output are enough for a recipe.',
        'Контроллер и люки заменяют блоки кольца только там, где их отмечает превью. Для рецепта хватит двух входов жидкости и одного выхода.'), [2.5, 2.5, 3.5])
      say(scene, 140, tr('Each energy hatch adds to the buffer: 10M EU on MK I, 20M on MK II, 40M on MK III. Up to 16 hatches: 160M, 320M and 640M EU.',
        'Каждый энергетический люк увеличивает буфер: 10M EU у MK I, 20M у MK II, 40M у MK III. Люков до 16: это 160M, 320M и 640M EU.'), [1.5, 2.5, 3.5])
      say(scene, 140, tr('The pack recipes need large ignition energy: helium plasma on MK I 80M EU, so at least 8 LuV energy hatches.',
        'Рецептам сборки нужен большой запас на поджиг: гелиевая плазма на MK I требует 80M EU, то есть не меньше 8 энергетических люков LuV.'), [1.5, 2.5, 3.5])
      say(scene, 130, tr('Too few hatches means the buffer never reaches the ignition energy. The screen shows "Insufficient Energy to Initiate Fusion Reaction".',
        'Если люков мало, буфер не дотянет до энергии поджига, и контроллер сообщит, что энергии для запуска реакции не хватает.'), [2.5, 2.5, 3.5], PonderPalette.RED)
      say(scene, 120, tr('Hatch tier matters: MK I takes LuV, ZPM and UV energy hatches, MK II only ZPM and UV, MK III only UV.',
        'Важен и тир люков: MK I принимает энергетические люки LuV, ZPM и UV, MK II только ZPM и UV, MK III только UV.'), [1.5, 2.5, 3.5], PonderPalette.RED)

      scene.world.setBlocks([0, 1, 2, 4, 1, 2], 'gtceu:fusion_casing_mk2', true)
      scene.world.setBlocks([0, 3, 2, 2, 3, 2], 'gtceu:fusion_casing_mk2', true)
      scene.world.setBlock([4, 3, 2], 'gtceu:fusion_casing_mk2', true)
      scene.world.setBlocks([0, 2, 2, 4, 2, 2], 'gtceu:fusion_coil', true)
      scene.world.setBlock([1, 2, 3], facing('gtceu:zpm_energy_input_hatch', 'south'), true)
      scene.world.setBlock([2, 2, 3], facing('gtceu:zpm_fusion_reactor', 'south'), true)
      scene.idle(20)
      say(scene, 140, tr('MK II: Mk II casings and fusion coils. The assembly line takes your MK I controller. Americium needs 240M EU, so 12 ZPM energy hatches.',
        'MK II: корпуса Mk II и термоядерные катушки. Сборочная линия забирает твой контроллер MK I. Америцию нужно 240M EU, то есть 12 люков ZPM.'), core)

      scene.world.setBlocks([0, 1, 2, 4, 1, 2], 'gtceu:fusion_casing_mk3', true)
      scene.world.setBlocks([0, 3, 2, 2, 3, 2], 'gtceu:fusion_casing_mk3', true)
      scene.world.setBlock([4, 3, 2], 'gtceu:fusion_casing_mk3', true)
      scene.world.setBlock([1, 2, 3], facing('gtceu:uv_energy_input_hatch', 'south'), true)
      scene.world.setBlock([2, 2, 3], facing('gtceu:uv_fusion_reactor', 'south'), true)
      scene.idle(20)
      say(scene, 140, tr('MK III: Mk III casings, the same fusion coils, built from the MK II controller. Neutronium needs 600M EU (15 UV hatches), naquadria 440M (11).',
        'MK III: корпуса Mk III, те же термоядерные катушки, собирается из контроллера MK II. Нейтронию нужно 600M EU (15 люков UV), наквадрии 440M (11).'), core)
      say(scene, 120, tr('Ignition is paid from the buffer into heat. Keep the reactor busy: idle, it loses heat and must charge up again.',
        'Поджиг оплачивается из буфера и переходит в нагрев. Держи реактор занятым: в простое он остывает, и разгон придётся повторить.'), core, PonderPalette.GREEN)
    })

    event.create(reactors).scene('gs_fusion_fuel', tr('Fusion fuel in this pack', 'Термоядерное топливо в сборке'), scene => {
      scene.showBasePlate()
      scene.idle(10)
      const left = [0.5, 1.5, 2.5], middle = [2.5, 1.5, 2.5], right = [4.5, 1.5, 2.5]
      scene.world.setBlock([0, 1, 2], facing('gtceu:luv_centrifuge', 'south'), false)
      scene.world.showSection([0, 1, 2], Facing.DOWN)
      scene.idle(15)
      say(scene, 140, tr('Deuterium: a LuV centrifuge turns 12000 mB hydrogen into 2250 mB deuterium. 67.5 s at 16384 EU/t, two dielectric laminates stay inside.',
        'Дейтерий: центрифуга LuV делает из 12000 мБ водорода 2250 мБ дейтерия. 67,5 с при 16384 EU/t, два диэлектрических ламината остаются внутри.'), left)
      say(scene, 130, tr('Tritium: 1250 mB deuterium gives 750 mB tritium in the same centrifuge. 55 s at 24576 EU/t with two neutron reflectors inside.',
        'Тритий: из 1250 мБ дейтерия выходит 750 мБ трития в той же центрифуге. 55 с при 24576 EU/t, внутри два отражателя нейтронов.'), left)

      scene.world.setBlock([2, 1, 2], facing('gtceu:luv_fusion_reactor', 'south'), false)
      scene.world.showSection([2, 1, 2], Facing.DOWN)
      scene.idle(15)
      say(scene, 140, tr('MK I: 1000 mB deuterium and 750 mB tritium give 1000 mB helium plasma. 12 s at 24576 EU/t, ignition 80M EU.',
        'MK I: 1000 мБ дейтерия и 750 мБ трития дают 1000 мБ гелиевой плазмы. 12 с при 24576 EU/t, поджиг 80M EU.'), middle)
      say(scene, 120, tr('Stock fusion recipes for helium plasma are removed. Only this deuterium and tritium recipe makes it.',
        'Стандартные рецепты гелиевой плазмы удалены. Её даёт только этот рецепт из дейтерия и трития.'), middle, PonderPalette.RED)

      scene.world.setBlock([4, 1, 2], facing('gtceu:plasma_large_turbine', 'south'), false)
      scene.world.showSection([4, 1, 2], Facing.DOWN)
      scene.idle(15)
      say(scene, 140, tr('Large plasma turbine: each mB of helium plasma runs 40 ticks at 2048 EU/t and leaves 1 mB spent fusion helium.',
        'Большая плазменная турбина: каждый мБ гелиевой плазмы даёт 40 тиков по 2048 EU/t и оставляет 1 мБ отработанного гелия.'), right)
      say(scene, 130, tr('A LuV distillery recovers 850 mB helium from 1000 mB spent helium. 79 s at 22528 EU/t.',
        'Дистиллятор LuV возвращает 850 мБ гелия из 1000 мБ отработанного. 79 с при 22528 EU/t.'), right)
      say(scene, 120, tr('Spent helium has nowhere to go? The turbine output fills up and power stops. Pipe it away to a tank.',
        'Отработанному гелию некуда уходить? Выход турбины забьётся, и выработка встанет. Отводи его в бак.'), right, PonderPalette.RED)

      scene.world.setBlock([2, 1, 2], facing('gtceu:zpm_fusion_reactor', 'south'), true)
      scene.idle(15)
      say(scene, 140, tr('MK II: 1440 mB americium feed and 1440 mB chromium give 720 mB americium plasma. 36 s at 65536 EU/t, ignition 240M EU.',
        'MK II: 1440 мБ америциевого сырья и 1440 мБ хрома дают 720 мБ америциевой плазмы. 36 с при 65536 EU/t, поджиг 240M EU.'), middle)
      scene.world.setBlock([2, 1, 2], facing('gtceu:uv_fusion_reactor', 'south'), true)
      scene.idle(15)
      say(scene, 140, tr('MK III: 1440 mB neutronium feed and 1440 mB americium give 720 mB neutronium. 54 s at 262144 EU/t, ignition 600M EU.',
        'MK III: 1440 мБ нейтрониевого сырья и 1440 мБ америция дают 720 мБ нейтрония. 54 с при 262144 EU/t, поджиг 600M EU.'), middle)
      say(scene, 130, tr('The feeds are made elsewhere: the naquadria capsule only in the End, the neutronium feed only in the Nether. Check JEI before you plan the line.',
        'Сырьё готовится в других местах: наквадриевая капсула только в Энде, нейтрониевое сырьё только в Незере. Проверь JEI, прежде чем планировать линию.'), middle, PonderPalette.RED)
    })
  })
}
