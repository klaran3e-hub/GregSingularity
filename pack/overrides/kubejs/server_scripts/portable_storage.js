ServerEvents.recipes(event => {
  var gt = name => 'gtceu:' + name
  var itemRef = item => ({item: item})
  var prefix = 'zero_shift:containers/'

  if (Platform.isLoaded('sophisticatedbackpacks')) {
    var backpackId = name => 'sophisticatedbackpacks:' + name
    var fibre = global.gsItemId('fibre_cord')
    var defineBackpack = function(name, type, pattern, key) {
      var output = backpackId(name)
      event.remove({output: output})
      event.custom({
        type: backpackId(type), pattern: pattern, key: key, result: itemRef(output),
        conditions: [{type: 'sophisticatedcore:item_enabled', itemRegistryName: output}]
      }).id(prefix + name)
    }
    defineBackpack('backpack', 'basic_backpack', ['FLF', 'LCL', 'LPL'], {
      F: itemRef(fibre), L: {tag: 'forge:leather'}, C: itemRef('minecraft:chest'), P: itemRef(global.gsItemId('wooden_peg'))
    })
    var tiers = [
      ['copper_backpack', 'backpack', 'copper_plate', 'gregsingularity_copper_strap'],
      ['iron_backpack', 'copper_backpack', 'iron_plate', 'bronze_plate'],
      ['gold_backpack', 'iron_backpack', 'gold_plate', 'lv_electric_piston'],
      ['diamond_backpack', 'gold_backpack', 'diamond_plate', 'hv_electric_piston'],
      ['netherite_backpack', 'diamond_backpack', 'tungsten_steel_plate', 'iv_electric_piston']
    ]
    tiers.forEach(([name, base, plate, frame]) => {
      var last = name === 'netherite_backpack'
      var key = { P: itemRef(gt(plate)), F: itemRef(gt(frame)), B: itemRef(backpackId(base)) }
      if (last) key.N = itemRef('minecraft:netherite_ingot')
      defineBackpack(name, 'backpack_upgrade', last ? ['PNP', 'FBF', 'PNP'] : [' P ', 'FBF', ' P '], key)
    })
  }

  if (Platform.isLoaded('ironchest')) {
    var filter = {mod: 'ironchest'}
    for (var [tag, material] of [
      ['ingots/copper', 'copper_plate'], ['ingots/iron', 'gregsingularity_hand_forged_plate'],
      ['ingots/gold', 'gold_plate'], ['gems/diamond', 'diamond_plate']
    ]) event.replaceInput(filter, '#forge:' + tag, gt(material))
  }
})
