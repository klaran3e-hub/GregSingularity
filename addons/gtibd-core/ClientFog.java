package gtibd.addon;

import earth.terrarium.adastra.client.dimension.ModDimensionSpecialEffects;
import net.irisshaders.iris.api.v0.IrisApi;
import net.minecraft.client.Minecraft;
import net.minecraft.world.effect.MobEffects;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.material.FogType;
import net.minecraftforge.client.event.ViewportEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.fml.ModList;

final class ClientFog {
    // Both planes must be distinct so that vanilla's fog interpolation remains finite.
    private static final float NEAR = 1_000_000.0F;
    private static final float FAR = NEAR + 1_024.0F;

    private ClientFog() {}

    static void register() {
        MinecraftForge.EVENT_BUS.addListener(EventPriority.LOWEST, true, ViewportEvent.RenderFog.class, ClientFog::clear);
        MinecraftForge.EVENT_BUS.addListener(EventPriority.LOWEST, false, ViewportEvent.ComputeFogColor.class, ClientFog::skyHorizon);
    }

    // Without fog blending, the clear color is visible beyond the sky mesh.
    private static void skyHorizon(ViewportEvent.ComputeFogColor event) {
        var level = Minecraft.m_91087_().f_91073_;
        if (level == null || event.getCamera().m_167685_() != FogType.NONE) return;
        var dimension = level.m_46472_();
        if (dimension == Level.f_46428_) {
            if (ModList.get().isLoaded("oculus") && IrisApi.getInstance().isShaderPackInUse()) return;
            if (event.getCamera().m_90592_() instanceof LivingEntity entity
                    && (entity.m_21023_(MobEffects.f_19610_) || entity.m_21023_(MobEffects.f_216964_))) return;
        } else if (!(level.m_104583_() instanceof ModDimensionSpecialEffects effects)
                || !effects.renderer().customSky()) return;
        var color = level.m_171660_(event.getCamera().m_90583_(), (float) event.getPartialTick());
        event.setRed((float) color.f_82479_);
        event.setGreen((float) color.f_82480_);
        event.setBlue((float) color.f_82481_);
    }

    private static void clear(ViewportEvent.RenderFog event) {
        event.setNearPlaneDistance(NEAR);
        event.setFarPlaneDistance(FAR);
        event.setCanceled(true);
    }
}
