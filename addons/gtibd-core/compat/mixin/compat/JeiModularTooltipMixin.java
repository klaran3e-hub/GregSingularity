package gtibd.addon.compat.mixin.compat;

import com.lowdragmc.lowdraglib.gui.ingredient.IRecipeIngredientSlot;
import java.util.List;
import mezz.jei.api.gui.builder.ITooltipBuilder;
import net.minecraft.client.Minecraft;
import net.minecraft.network.chat.Component;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraftforge.fluids.FluidStack;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.lowdragmc.lowdraglib.jei.ModularUIRecipeCategory$2", remap = false)
abstract class JeiModularTooltipMixin {
    @Shadow @Final IRecipeIngredientSlot val$slot;

    @Unique
    private List<Component> gregsingularity$tooltip(Object ingredient, TooltipFlag flag) {
        List<Component> widget = val$slot.getFullTooltipTexts();
        if (!widget.isEmpty()) return widget;
        if (ingredient instanceof ItemStack stack && !stack.m_41619_()) {
            return stack.m_41651_(Minecraft.m_91087_().f_91074_, flag);
        }
        if (ingredient instanceof FluidStack fluid && !fluid.isEmpty()) return List.of(fluid.getDisplayName());
        return List.of();
    }

    @Inject(method = "getTooltip(Ljava/lang/Object;Lnet/minecraft/world/item/TooltipFlag;)Ljava/util/List;",
        at = @At("HEAD"), cancellable = true, require = 0)
    private void gregsingularity$legacyTooltip(Object ingredient, TooltipFlag flag,
            CallbackInfoReturnable<List<Component>> callback) {
        callback.setReturnValue(gregsingularity$tooltip(ingredient, flag));
    }

    @Inject(method = "getTooltip(Lmezz/jei/api/gui/builder/ITooltipBuilder;Ljava/lang/Object;Lnet/minecraft/world/item/TooltipFlag;)V",
        at = @At("HEAD"), cancellable = true, require = 0)
    private void gregsingularity$richTooltip(ITooltipBuilder tooltip, Object ingredient, TooltipFlag flag,
            CallbackInfo callback) {
        tooltip.addAll(gregsingularity$tooltip(ingredient, flag));
        callback.cancel();
    }
}
