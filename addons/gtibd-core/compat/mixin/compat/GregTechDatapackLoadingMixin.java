package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets = "com.gregtechceu.gtceu.data.pack.GTDynamicDataPack", remap = false)
abstract class GregTechDatapackLoadingMixin {
    @Inject(method = "addRecipe", at = @At("HEAD"), require = 0)
    private static void gregsingularity$serviceWindowWhileGeneratingRecipe(CallbackInfo callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
