package gtibd.addon.compat.mixin.compat;

import net.irisshaders.iris.api.v0.IrisApi;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "net.irisshaders.iris.gui.option.IrisVideoSettings", remap = false)
abstract class ShaderShadowOptionsMixin {
    @Inject(method = "isShadowDistanceSliderEnabled", at = @At("HEAD"), cancellable = true, require = 0)
    private static void gregsingularity$disableInactiveShadowControls(CallbackInfoReturnable<Boolean> callback) {
        if (!IrisApi.getInstance().isShaderPackInUse()) {
            callback.setReturnValue(false);
        }
    }
}
