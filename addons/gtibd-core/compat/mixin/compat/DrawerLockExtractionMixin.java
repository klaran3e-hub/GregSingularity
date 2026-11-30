package gtibd.addon.compat.mixin.compat;

import com.jaquadro.minecraft.storagedrawers.api.storage.IDrawer;
import gtibd.addon.compat.drawers.DrawerExtractionLock;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

// Locked drawers look disabled to automation that pulls items: item handlers (pipes, conduits, GregTech covers)
// and the item repository (ME storage buses, drawer controllers). Insertion and hand use are unchanged.
@Mixin(targets = {
    "com.jaquadro.minecraft.storagedrawers.capabilities.DrawerItemHandler",
    "com.jaquadro.minecraft.storagedrawers.capabilities.DrawerItemRepository"
}, remap = false)
abstract class DrawerLockExtractionMixin {
    @Redirect(method = "extractItem", at = @At(value = "INVOKE",
        target = "Lcom/jaquadro/minecraft/storagedrawers/api/storage/IDrawer;isEnabled()Z"))
    private boolean gregsingularity$skipLocked(IDrawer drawer) {
        return drawer.isEnabled() && !DrawerExtractionLock.blocksExtraction(drawer);
    }
}
