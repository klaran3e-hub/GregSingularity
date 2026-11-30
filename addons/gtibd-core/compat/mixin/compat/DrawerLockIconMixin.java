package gtibd.addon.compat.mixin.compat;

import com.jaquadro.minecraft.storagedrawers.block.BlockDrawers;
import com.jaquadro.minecraft.storagedrawers.block.tile.BlockEntityDrawers;
import com.jaquadro.minecraft.storagedrawers.client.renderer.BlockEntityDrawersRenderer;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import gtibd.addon.compat.drawers.DrawerLockState;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.Property;
import net.minecraft.world.phys.AABB;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// A small padlock in the top right corner of each locked slot's label.
@Mixin(value = BlockEntityDrawersRenderer.class, remap = false)
abstract class DrawerLockIconMixin {
    @Unique private static final RenderType GS_LOCK = RenderType.m_110454_(
        new ResourceLocation("gtibd_core", "textures/block/drawer_lock.png"), false);

    @Shadow private void alignRendering(PoseStack matrix, Direction side) {}

    @Inject(method = "render(Lcom/jaquadro/minecraft/storagedrawers/block/tile/BlockEntityDrawers;FLcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/MultiBufferSource;II)V",
        at = @At("RETURN"))
    private void gregsingularity$drawLocks(BlockEntityDrawers drawers, float partialTicks, PoseStack matrix,
            MultiBufferSource buffer, int light, int overlay, CallbackInfo callback) {
        BlockState state = drawers.m_58900_();
        if (!(state.m_60734_() instanceof BlockDrawers block)) return;
        var group = drawers.getGroup();
        VertexConsumer sink = null;
        for (int slot = 0; slot < group.getDrawerCount() && slot < block.labelGeometry.length; slot++) {
            var drawer = group.getDrawer(slot);
            if (!(drawer instanceof DrawerLockState lock) || !lock.gsLocked() || drawer.isEmpty()) continue;
            if (sink == null) sink = buffer.m_6299_(GS_LOCK);
            AABB label = block.labelGeometry[slot];
            float size = (float) Math.min(label.m_82362_(), label.m_82376_()) * .4f;
            float x1 = (float) label.f_82291_ - .3f, x0 = x1 - size;
            float y1 = (float) label.f_82292_ - .3f, y0 = y1 - size;
            float z = 1 - ((float) label.f_82290_ * .0625f - .004f);
            matrix.m_85836_();
            alignRendering(matrix, (Direction) state.m_61143_((Property<Direction>) BlockDrawers.f_54117_));
            var pose = matrix.m_85850_();
            vertex(sink, pose, x0, y0, z, 0, 1, light);
            vertex(sink, pose, x1, y0, z, 1, 1, light);
            vertex(sink, pose, x1, y1, z, 1, 0, light);
            vertex(sink, pose, x0, y1, z, 0, 0, light);
            matrix.m_85849_();
        }
    }

    @Unique
    private static void vertex(VertexConsumer sink, PoseStack.Pose pose, float x, float y, float z, float u, float v, int light) {
        sink.m_252986_(pose.m_252922_(), x / 16f, y / 16f, z).m_6122_(255, 255, 255, 255).m_7421_(u, v)
            .m_86008_(OverlayTexture.f_118083_).m_85969_(light).m_252939_(pose.m_252943_(), 0, 0, 1).m_5752_();
    }
}
