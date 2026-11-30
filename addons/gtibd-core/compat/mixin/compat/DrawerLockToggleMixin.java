package gtibd.addon.compat.mixin.compat;

import com.jaquadro.minecraft.storagedrawers.block.BlockDrawers;
import com.jaquadro.minecraft.storagedrawers.block.FaceSlotBlock.InteractContext;
import gtibd.addon.compat.drawers.DrawerExtractionLock;
import java.util.Optional;
import net.minecraft.world.InteractionResult;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

// Sneak + empty hand on a filled drawer toggles the lock. On an empty drawer or the frame it still opens the GUI.
@Mixin(value = BlockDrawers.class, remap = false)
abstract class DrawerLockToggleMixin {
    @Inject(method = "useSlotInvertible", at = @At("HEAD"), cancellable = true)
    private void gregsingularity$toggleLock(InteractContext context,
            CallbackInfoReturnable<Optional<InteractionResult>> callback) {
        var result = DrawerExtractionLock.toggle(context);
        if (result != null) callback.setReturnValue(Optional.of(result));
    }
}
