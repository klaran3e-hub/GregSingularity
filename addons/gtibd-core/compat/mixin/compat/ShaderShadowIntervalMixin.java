package gtibd.addon.compat.mixin.compat;

import net.irisshaders.iris.api.v0.IrisApi;
import net.irisshaders.iris.compat.sodium.impl.options.OptionImplExtended;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "net.irisshaders.iris.compat.sodium.impl.options.IrisSodiumOptions", remap = false)
abstract class ShaderShadowIntervalMixin {
    @Inject(method = "createShadowIntervalSlider", at = @At("RETURN"), require = 0)
    private static void gregsingularity$disableInactiveShadowInterval(CallbackInfoReturnable<Object> callback) {
        if (callback.getReturnValue() instanceof OptionImplExtended option) {
            option.iris$dynamicallyEnable(() -> IrisApi.getInstance().isShaderPackInUse());
        }
    }
}
