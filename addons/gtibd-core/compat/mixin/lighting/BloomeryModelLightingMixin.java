package gtibd.addon.compat.mixin.lighting;

import com.gregtechceu.gtceu.api.machine.property.GTMachineModelProperties;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.registries.ForgeRegistries;
import net.caffeinemc.mods.sodium.api.util.NormI8;
import me.jellysquid.mods.sodium.client.model.light.LightPipeline;
import me.jellysquid.mods.sodium.client.model.light.data.QuadLightData;
import me.jellysquid.mods.sodium.client.model.quad.BakedQuadView;
import me.jellysquid.mods.sodium.client.render.chunk.compile.pipeline.BlockRenderContext;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "me.jellysquid.mods.sodium.client.render.chunk.compile.pipeline.BlockRenderer", remap = false)
abstract class BloomeryModelLightingMixin {
    @Unique private static final ResourceLocation GREGSINGULARITY_BLOOMERY = new ResourceLocation("gtceu", "field_bloomery");

    @Inject(method = "getVertexLight", at = @At("RETURN"))
    private void gregsingularity$lightFurnaceGeometry(BlockRenderContext context, LightPipeline pipeline,
            Direction cullFace, BakedQuadView quad, CallbackInfoReturnable<QuadLightData> callback) {
        var state = context.state();
        var formed = GTMachineModelProperties.IS_FORMED;
        if (!state.m_61138_(formed) || !state.m_61143_(formed)
                || !GREGSINGULARITY_BLOOMERY.equals(ForgeRegistries.BLOCKS.getKey(state.m_60734_()))) return;

        // This mesh spans several blocks but is submitted by the controller at its base.
        // Sample the space just outside each face instead of lighting the chimney from the controller.
        var origin = context.pos();
        float centerX = 0, centerY = 0, centerZ = 0;
        for (int i = 0; i < 4; i++) {
            centerX += quad.getX(i) * .25f;
            centerY += quad.getY(i) * .25f;
            centerZ += quad.getZ(i) * .25f;
        }
        int normal = quad.getModFaceNormal();
        float offsetX = .035f * NormI8.unpackX(normal);
        float offsetY = .035f * NormI8.unpackY(normal);
        float offsetZ = .035f * NormI8.unpackZ(normal);
        var result = callback.getReturnValue();
        var position = new BlockPos.MutableBlockPos();
        for (int i = 0; i < 4; i++) {
            float x = quad.getX(i), y = quad.getY(i), z = quad.getZ(i);
            position.m_122178_(
                origin.m_123341_() + (int) Math.floor(x + (centerX - x) * .015f + offsetX),
                origin.m_123342_() + (int) Math.floor(y + (centerY - y) * .015f + offsetY),
                origin.m_123343_() + (int) Math.floor(z + (centerZ - z) * .015f + offsetZ));
            result.lm[i] = LevelRenderer.m_109541_(context.localSlice(), position);
        }
    }
}
