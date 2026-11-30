package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets = "com.gregtechceu.gtceu.integration.xei.widgets.GTRecipeWidget", remap = false)
abstract class GregTechRecipeWidgetLoadingMixin {
    @Inject(method = "<init>", at = @At("RETURN"))
    private void gregsingularity$pollBetweenRecipeLayouts(CallbackInfo callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
