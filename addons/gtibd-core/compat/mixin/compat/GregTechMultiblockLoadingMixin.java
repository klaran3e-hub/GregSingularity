package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets = "com.gregtechceu.gtceu.integration.jei.multipage.MultiblockInfoWrapper", remap = false)
abstract class GregTechMultiblockLoadingMixin {
    @Inject(method = "<init>", at = @At("RETURN"), require = 0)
    private void gregsingularity$serviceWindowAfterPreview(CallbackInfo callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
