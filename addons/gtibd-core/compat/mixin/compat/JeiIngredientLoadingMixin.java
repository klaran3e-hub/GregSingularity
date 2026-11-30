package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets = "mezz.jei.gui.ingredients.IngredientFilter", remap = false)
abstract class JeiIngredientLoadingMixin {
    @Inject(method = "addIngredient", at = @At("HEAD"), require = 0)
    private void gregsingularity$serviceWindowWhileIndexingIngredient(CallbackInfo callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
