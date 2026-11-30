// priority: -100
const gsAstraIndustrial = Java.loadClass('gtibd.addon.AstraIndustrial')
const gsAstraRetired = Array.from(gsAstraIndustrial.retiredPaths(), path => String(path))

ServerEvents.recipes(event => {
  gsAstraRetired.forEach(path => {
    var retiredItem = 'ad_astra:' + path
    event.remove({output:retiredItem})
    event.replaceInput({input:retiredItem}, retiredItem, String(gsAstraIndustrial.replacement(path)))
  })
  for (const type of ['alloying','compressing','cryo_freezing','refining'])
    event.remove({type:'ad_astra:' + type})
  // The distributor alone uses this remaining internal Ad Astra recipe to fill its breathable output buffer.
  event.remove({id:'ad_astra:oxygen_loading/oxygen_from_oxygen_loading_water'})
  event.remove({id:'ad_astra:oxygen_loading/oxygen_from_oxygen_loading_oxygen'})

  const steel = 'ad_astra:gregsingularity_oxygen_cylinder'
  const titanium = 'ad_astra:gregsingularity_reinforced_oxygen_cylinder'
  const oxygen = 'gtceu:oxygen'
  const prefix = 'zero_shift:space_equipment/'
  event.recipes.gtceu.assembler(prefix+'steel_cylinder')
    .itemInputs('3x gtceu:stainless_steel_plate','gtceu:steel_fluid_cell','gtceu:steel_ring',
      'gtceu:steel_small_fluid_pipe',global.gsItemId('chemical_grade_seal'))
    .inputFluids(Fluid.of('gtceu:soldering_alloy',144)).itemOutputs(steel).duration(480).EUt(384)
  event.recipes.gtceu.assembler(prefix+'titanium_cylinder')
    .itemInputs(Item.of(steel).strongNBT(),'4x gtceu:titanium_plate','2x gtceu:titanium_ring',
      'gtceu:ev_sensor',global.gsItemId('vacuum_gasket'))
    .inputFluids(Fluid.of('gtceu:soldering_alloy',288)).itemOutputs(titanium).duration(840).EUt(1920)
  const fillRecipes = [
    ['steel', steel, 3000, 180, 384],
    ['titanium', titanium, 6000, 280, 1920]
  ]
  const upgrades = [
    ['iv', 'tungsten_steel', 9000, 7680, 576],
    ['luv', 'rhodium_plated_palladium', 12000, 30720, 864],
    ['zpm', 'naquadah_alloy', 16000, 122880, 1152],
    ['uv', 'darmstadtium', 24000, 491520, 1440],
    ['uv', 'neutronium', 32000, 491520, 1728]
  ]
  var previous = titanium
  upgrades.forEach(([machineTier, metal, amount, voltage, solder], index) => {
    var tier = index + 3
    var result = 'ad_astra:gregsingularity_oxygen_cylinder_tier_' + tier
    event.recipes.gtceu.assembler(prefix+'cylinder_tier_'+tier)
      .itemInputs(Item.of(previous).strongNBT(), '6x gtceu:'+metal+'_plate',
        'gtceu:'+machineTier+'_sensor', 'gtceu:'+machineTier+'_electric_pump', global.gsItemId('vacuum_gasket'))
      .inputFluids(Fluid.of('gtceu:soldering_alloy',solder))
      .itemOutputs(result).duration(880 + tier * 240).EUt(voltage)
    fillRecipes.push(['tier_'+tier, result, amount, 160 + tier * 72, voltage])
    previous = result
  })
  fillRecipes.forEach(([metal, cylinder, amount, duration, voltage]) => {
    var full = Item.of(cylinder, {Fluid:{FluidName:oxygen,Amount:amount}})
    event.recipes.gtceu.canner(prefix+'fill_'+metal)
      .itemInputs(Item.of(cylinder).strongNBT()).inputFluids(Fluid.of(oxygen,amount))
      .itemOutputs(full).duration(duration).EUt(voltage)
  })
})

ServerEvents.tags('item', event => {
  for (const path of gsAstraRetired) event.removeAllTagsFrom('ad_astra:' + path)
  event.add('ad_astra:wrenches','#forge:tools/wrenches')
})
