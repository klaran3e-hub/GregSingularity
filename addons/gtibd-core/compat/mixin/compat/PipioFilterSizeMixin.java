package gtibd.addon.compat.mixin.compat;

import gtibd.addon.compat.pipio.PipioFilterLayout;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Mutable;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// Both PipIO item filters hold twelve entries. The stored entry list grows to the new size on first read,
// so filters made before the change keep their entries.
@Pseudo
@Mixin(targets = "com.veydiz.pipio.core.common.capability.ItemFilterCapability", remap = false)
abstract class PipioFilterSizeMixin {
    @Shadow @Final @Mutable private int size;

    @Inject(method = "<init>", at = @At("RETURN"))
    private void gregsingularity$twelveEntries(ItemStack container, int stockSize, CallbackInfo callback) {
        if (size < PipioFilterLayout.SLOTS) size = PipioFilterLayout.SLOTS;
    }
}
