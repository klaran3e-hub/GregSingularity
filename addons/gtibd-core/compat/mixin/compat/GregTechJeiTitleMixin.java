package gtibd.addon.compat.mixin.compat;

import com.gregtechceu.gtceu.api.recipe.category.GTRecipeCategory;
import com.gregtechceu.gtceu.api.registry.GTRegistries;
import java.util.Arrays;
import java.util.Locale;
import net.minecraft.locale.Language;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.gregtechceu.gtceu.integration.jei.recipe.GTRecipeJEICategory", remap = false)
abstract class GregTechJeiTitleMixin {
    @Shadow @Final private GTRecipeCategory category;

    @Inject(method = "getTitle", at = @At("HEAD"), cancellable = true, require = 0)
    private void gregsingularity$translatedMachineName(CallbackInfoReturnable<Component> callback) {
        Language language = Language.m_128107_();
        if (language.m_6722_(category.getLanguageKey())) return;
        var type = category.getRecipeType();
        var id = type.registryName;
        String machineKey = id.m_214296_("block");
        if (language.m_6722_(machineKey)) {
            callback.setReturnValue(Component.m_237115_(machineKey));
            return;
        }
        for (var machine : GTRegistries.MACHINES) {
            if (language.m_6722_(machine.getDescriptionId())
                    && Arrays.asList(machine.getRecipeTypes()).contains(type)) {
                callback.setReturnValue(machine.asStack().m_41786_());
                return;
            }
        }
        String name = id.m_135815_().replace('_', ' ');
        if (!name.isEmpty()) callback.setReturnValue(
            Component.m_237113_(name.substring(0, 1).toUpperCase(Locale.ROOT) + name.substring(1)));
    }
}
