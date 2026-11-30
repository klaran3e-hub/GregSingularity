package gtibd.addon.compat.mixin.compat;

import earth.terrarium.adastra.client.dimension.ModDimensionSpecialEffects;
import net.irisshaders.iris.gl.blending.AlphaTest;
import net.irisshaders.iris.gl.blending.AlphaTests;
import net.irisshaders.iris.pipeline.programs.ShaderKey;
import net.irisshaders.iris.shaderpack.loading.ProgramId;
import net.minecraft.client.Minecraft;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "net.irisshaders.iris.pipeline.programs.ShaderKey", remap = false)
public abstract class PlanetSkyAlphaMixin {
    @Inject(method = "getAlphaTest", at = @At("RETURN"), cancellable = true)
    private void gregsingularity$preserveSkyTextureAlpha(CallbackInfoReturnable<AlphaTest> callback) {
        if (((ShaderKey) (Object) this).getProgram() != ProgramId.SkyTextured
                || callback.getReturnValue() != AlphaTests.OFF) return;

        var level = Minecraft.m_91087_().f_91073_;
        if (level != null && level.m_104583_() instanceof ModDimensionSpecialEffects effects
                && effects.renderer().customSky()) {
            callback.setReturnValue(AlphaTests.NON_ZERO_ALPHA);
        }
    }
}
