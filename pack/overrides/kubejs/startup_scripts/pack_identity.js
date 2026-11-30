Platform.mods.kubejs.name = 'GregSingularity Core'

const GsCreativeItems = Java.loadClass('gtibd.addon.RegistryMigration')
const gsCreativeTabs = [
  'gtceu:item', 'gtceu:tool', 'gtceu:machine', 'ad_astra:main',
  'ae2:main', 'storagedrawers:storagedrawers'
]
const gsRetiredWorkshopTools = ['flint_knife', 'flint_pickaxe', 'flint_axe', 'stone_hammer']
  .map(name => String(GsCreativeItems.destination('kubejs:' + name)))

const gsCreativeFuels = [
  'kubejs:lunar_transfer_fuel', 'kubejs:calorite_flight_gel', 'kubejs:survey_propellant',
  'kubejs:europa_transfer_medium', 'kubejs:titan_flight_matrix'
]

gsCreativeTabs.forEach(tab => {
  StartupEvents.modifyCreativeTab(tab, event => {
    const items = []
    GsCreativeItems.itemsInTab(tab).forEach(id => {
      if (gsRetiredWorkshopTools.includes(String(id))) return
      const stack = Item.of(id)
      if (!stack.isEmpty()) items.push(stack)
    })
    if (tab === 'ad_astra:main') {
      gsCreativeFuels.forEach(id => {
        const bucket = Item.of(id + '_bucket')
        if (!bucket.isEmpty()) items.push(bucket)
      })
    }
    event.add(items)
  })
})

StartupEvents.modifyCreativeTab('kubejs:tab', event => {
  const moved = gsCreativeFuels.map(id => id + '_bucket')
  gsCreativeTabs.forEach(tab => GsCreativeItems.itemsInTab(tab).forEach(id => moved.push(String(id))))
  event.remove(Ingredient.of(moved))
})
