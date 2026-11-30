package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.gregtechceu.gtceu.api.recipe.lookup.StagingRecipeDB", remap = false)
abstract class GregTechRecipeLoadingMixin {
    @Inject(method = "populateDB", at = @At(value = "INVOKE",
        target = "Ljava/util/Iterator;next()Ljava/lang/Object;", ordinal = 0), require = 0)
    private void gregsingularity$serviceWindowDuringInsertion(CallbackInfo callback) {
        WorldEntryEvents.loadingCheckpoint();
    }

    @Inject(method = "inputFrequencies", at = @At(value = "INVOKE",
        target = "Ljava/util/Iterator;next()Ljava/lang/Object;"), require = 0)
    private void gregsingularity$serviceWindowDuringCounting(CallbackInfoReturnable<?> callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
