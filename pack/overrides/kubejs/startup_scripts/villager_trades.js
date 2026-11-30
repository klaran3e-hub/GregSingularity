// Villagers do not sell finished iron, diamond or enchanted gear: armour and tools come from the workshop.
;(function () {
  const registries = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
  const Villager = Java.loadClass('net.minecraft.world.entity.npc.Villager')
  const gear = /^minecraft:(iron|chainmail|diamond|golden|netherite)_(helmet|chestplate|leggings|boots|sword|axe|pickaxe|shovel|hoe)$|^minecraft:enchanted_book$/

  function bypassesWorkshop(stack) {
    if (stack.isEmpty()) return false
    return stack.isEnchanted() || gear.test(String(registries.ITEMS.getKey(stack.getItem())))
  }

  // Offers are filtered when the player opens trading, which also cleans up offers saved before
  // this update and those added when the villager levels up.
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$EntityInteract', event => {
    const villager = event.getTarget()
    if (event.getLevel().isClientSide() || !(villager instanceof Villager)) return
    villager.getOffers().removeIf(offer => bypassesWorkshop(offer.getResult()))
  })
})()
