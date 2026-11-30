package gtibd.addon.compat.mixin.compat;

import com.lowdragmc.lowdraglib.jei.ClickableIngredient;
import com.lowdragmc.lowdraglib.jei.IRecipeIngredientSlotWrapper;
import java.util.Optional;
import mezz.jei.api.gui.drawable.IDrawable;
import mezz.jei.api.gui.ingredient.IRecipeSlotView;
import mezz.jei.api.ingredients.ITypedIngredient;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "mezz.jei.library.gui.ingredients.RecipeSlot", priority = 1100, remap = false)
abstract class JeiModularIngredientMixin {
    @Shadow private IDrawable overlay;

    @Inject(method = "getDisplayedIngredient", at = @At("HEAD"), cancellable = true, require = 0)
    private void gregsingularity$keepModularSlotIngredient(CallbackInfoReturnable<Optional<ITypedIngredient<?>>> callback) {
        if (!(overlay instanceof IRecipeIngredientSlotWrapper wrapper)) return;
        Object ingredient = wrapper.slot.getXEICurrentIngredient();
        if (ingredient instanceof ITypedIngredient<?> || ingredient instanceof ClickableIngredient clickable
                && clickable.getTypedIngredient() != null) return;

        // LDLib otherwise discards JEI's own ingredient when its widget has not resolved one.
        callback.setReturnValue(((IRecipeSlotView) this).getDisplayedIngredients().findFirst());
    }
}
