package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "mezz.jei.library.recipes.RecipeManagerInternal", remap = false)
abstract class JeiRecipeLoadingMixin {
    @Inject(method = "addRecipe", at = @At("HEAD"), require = 0)
    private void gregsingularity$serviceWindowWhileIndexingRecipe(CallbackInfoReturnable<Boolean> callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
