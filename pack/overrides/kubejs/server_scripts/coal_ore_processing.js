ServerEvents.recipes(event => {
  const ore = '#forge:ores/coal'
  const hammer = '#gtceu:tools/crafting_hammers'
  const crushed = 'gtceu:crushed_coal_ore'
  const prefix = 'zero_shift:coal/'

  event.remove({type: 'minecraft:smelting', input: ore})
  event.remove({type: 'minecraft:blasting', input: ore})
  event.shapeless('minecraft:coal', [ore, hammer]).damageIngredient(hammer).id(prefix + 'hand_crush')

  event.remove({type: 'gtceu:macerator', input: ore})
  event.recipes.gtceu.macerator(prefix + 'crush_ore')
    .itemInputs(ore).itemOutputs('2x ' + crushed).duration(160).EUt(4)
  event.recipes.gtceu.forge_hammer(prefix + 'separate_coal')
    .itemInputs(crushed).itemOutputs('minecraft:coal').duration(80).EUt(4)
})
