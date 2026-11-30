if (Platform.isLoaded('betterquesting')) {
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$RightClickItem', event => {
    if (!event.getLevel().isClientSide()) return
    var stack = event.getItemStack()
    var tag = stack.nbt
    if (String(stack.id) !== 'minecraft:book' || !tag || !tag.getBoolean('GregSingularityQuestJournal')) return

    var Preset = Java.loadClass('funwayguy.betterquesting.client.layouts.presets.PresetGui')
    var Argument = Java.loadClass('funwayguy.betterquesting.client.layouts.args.GArgBasic')
    var InteractionResult = Java.loadClass('net.minecraft.world.InteractionResult')
    Preset.CHAPTERS.openWindow(Argument.NONE)
    event.setCancellationResult(InteractionResult.SUCCESS)
    event.setCanceled(true)
  })
}
