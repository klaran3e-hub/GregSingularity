package gtibd.addon.compat.mixin.compat;

import java.util.Map;
import java.util.function.Function;
import net.irisshaders.iris.shaderpack.ShaderPack;
import net.irisshaders.iris.shaderpack.include.AbsolutePackPath;
import net.irisshaders.iris.shaderpack.materialmap.NamespacedId;
import net.irisshaders.iris.shaderpack.programs.ProgramSet;
import net.irisshaders.iris.shaderpack.properties.ShaderProperties;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "net.irisshaders.iris.shaderpack.ShaderPack", remap = false)
abstract class PlanetShaderPackMixin {
    @Unique private static final NamespacedId gregsingularity$DEFAULT_DIMENSION = new NamespacedId("*", "*");
    @Unique private static final String gregsingularity$BASIC_SHADER_OPTION = "USE_BASIC_SH";

    @Shadow @Final private Function<AbsolutePackPath, String> sourceProvider;
    @Shadow @Final private ShaderProperties shaderProperties;
    @Shadow private Map<NamespacedId, String> dimensionMap;

    @Unique private boolean gregsingularity$checkedRootPrograms;
    @Unique private ProgramSet gregsingularity$planetPrograms;

    @Inject(method = "getProgramSet", at = @At("HEAD"), cancellable = true)
    private void gregsingularity$useBasicSpaceShaders(NamespacedId dimension, CallbackInfoReturnable<ProgramSet> callback) {
        if (!"ad_astra".equals(dimension.getNamespace()) && !"zero_shift".equals(dimension.getNamespace())) return;

        ShaderPack pack = (ShaderPack) (Object) this;
        // Legacy packs use world0 for unlisted dimensions, even when they ship generic root programs.
        if (dimensionMap.containsKey(dimension) || !"world0".equals(dimensionMap.get(gregsingularity$DEFAULT_DIMENSION))) return;

        if (!gregsingularity$checkedRootPrograms) {
            gregsingularity$checkedRootPrograms = true;
            var options = pack.getShaderPackOptions();
            if (options.getOptionSet().isBooleanOption(gregsingularity$BASIC_SHADER_OPTION)
                    && options.getOptionValues().getBooleanValueOrDefault(gregsingularity$BASIC_SHADER_OPTION)) {
                var programs = new ProgramSet(AbsolutePackPath.fromAbsolutePath("/"), sourceProvider, shaderProperties, pack);
                if (programs.getGbuffersTerrain().isPresent() && programs.getGbuffersSkyBasic().isPresent()
                        && programs.getGbuffersSkyTextured().isPresent()) {
                    gregsingularity$planetPrograms = programs;
                }
            }
        }

        if (gregsingularity$planetPrograms != null) callback.setReturnValue(gregsingularity$planetPrograms);
    }
}
