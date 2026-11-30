package gtibd.addon;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.UUID;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.RenderLevelStageEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, value = Dist.CLIENT)
public final class BootPrints {
    private static final double STRIDE = .44;
    private static final double WIDTH = ThermalSuitClient.SOLE_WIDTH / 32.0;
    private static final double LENGTH = ThermalSuitClient.SOLE_LENGTH / 32.0;
    private static final int LIFETIME = 480, FADE = 100, MAX_PRINTS = 160;
    private static final int RANGE = 24;
    private static final TagKey<Block> SOIL = TagKey.m_203882_(Registries.f_256747_,
        FieldworkSpace.id("boot_print_surfaces"));
    private static final RenderType TREAD = RenderType.m_110454_(FieldworkSpace.id("textures/particle/boot_tread.png"), false);
    private static final ArrayDeque<Print> prints = new ArrayDeque<>();
    private static final HashMap<UUID, Walk> walkers = new HashMap<>();
    private static ClientLevel current;

    private BootPrints() {}

    @SubscribeEvent public static void tick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        var client = Minecraft.m_91087_();
        var level = client.f_91073_;
        if (level != current) {
            prints.clear();
            walkers.clear();
            current = level;
        }
        var local = client.f_91074_;
        if (level == null || local == null || client.m_91104_() || !FieldworkSpace.isOffworld(level.m_46472_())) return;
        long now = level.m_46467_();
        while (!prints.isEmpty() && now - prints.peekFirst().born >= LIFETIME) prints.removeFirst();
        if (now % 12 == 0) {
            walkers.values().removeIf(walk -> walk.last < now - 12);
            prints.removeIf(print -> !level.m_46805_(print.ground) || level.m_8055_(print.ground) != print.surface);
        }
        for (var player : level.m_6907_()) {
            if (player.m_20280_(local) > RANGE * RANGE || player.m_5833_() || player.m_20159_()
                    || player.m_150110_().f_35935_
                    || (!player.m_20096_() && Math.abs(player.m_20184_().f_82480_) > .055)
                    || !(SpaceEquipment.suitStack(player, EquipmentSlot.FEET)
                        .m_41720_() instanceof SpaceSuitItem)) {
                walkers.remove(player.m_20148_());
                continue;
            }
            walkers.computeIfAbsent(player.m_20148_(), key -> new Walk(player)).step(level, player, now);
        }
    }

    @SubscribeEvent public static void render(RenderLevelStageEvent event) {
        if (event.getStage() != RenderLevelStageEvent.Stage.AFTER_ENTITIES || prints.isEmpty()) return;
        var client = Minecraft.m_91087_();
        var level = client.f_91073_;
        if (level == null || level != current) return;
        var camera = event.getCamera().m_90583_();
        var source = client.m_91269_().m_110104_();
        var sink = source.m_6299_(TREAD);
        var matrix = event.getPoseStack().m_85850_();
        long now = level.m_46467_();
        for (var print : prints) {
            double x = print.x - camera.f_82479_, z = print.z - camera.f_82481_;
            double y = print.ground.m_123342_() + 1.004 - camera.f_82480_;
            if (x*x + y*y + z*z > RANGE * RANGE) continue;
            float age = now - print.born + event.getPartialTick();
            float opacity = .78f * Math.max(0, Math.min(1, (LIFETIME - age) / FADE));
            int light = LevelRenderer.m_109541_(level, print.ground.m_7494_());
            float left = print.left ? 0 : 1;
            vertex(sink, matrix, print, x, y, z, -WIDTH, -LENGTH, left, 1, opacity, light);
            vertex(sink, matrix, print, x, y, z, -WIDTH,  LENGTH, left, 0, opacity, light);
            vertex(sink, matrix, print, x, y, z,  WIDTH,  LENGTH, 1-left, 0, opacity, light);
            vertex(sink, matrix, print, x, y, z,  WIDTH, -LENGTH, 1-left, 1, opacity, light);
        }
        source.m_109912_(TREAD);
    }

    private static void vertex(VertexConsumer sink, PoseStack.Pose matrix, Print print,
                               double x, double y, double z, double cx, double cz,
                               float u, float v, float alpha, int light) {
        sink.m_252986_(matrix.m_252922_(), (float) (x + cx*print.cos - cz*print.sin), (float) y,
                (float) (z + cx*print.sin + cz*print.cos))
            .m_85950_(print.red, print.green, print.blue, alpha)
            .m_7421_(u, v).m_86008_(OverlayTexture.f_118083_).m_85969_(light)
            .m_252939_(matrix.m_252943_(), 0, 1, 0).m_5752_();
    }

    private record Print(double x, double z, BlockPos ground, BlockState surface, double sin, double cos,
                         float red, float green, float blue, boolean left, long born) {}

    private static final class Walk {
        private double x, z, walked;
        private boolean left;
        private long last;

        Walk(AbstractClientPlayer player) { x = player.m_20185_(); z = player.m_20189_(); }

        void step(ClientLevel level, AbstractClientPlayer player, long now) {
            last = now;
            double x1 = player.m_20185_(), z1 = player.m_20189_();
            double dx = x1 - x, dz = z1 - z;
            x = x1;
            z = z1;
            double distance = Math.hypot(dx, dz);
            if (distance > 1.35) { walked = 0; return; }
            if (distance < .015 || (walked += distance) < STRIDE) return;
            walked %= STRIDE;
            left = !left;
            double yaw = Math.toRadians(player.f_20883_);
            double sin = Math.sin(yaw), cos = Math.cos(yaw);
            double side = left ? .138 : -.138;
            double heelX = x1 + side*cos, heelZ = z1 + side*sin;
            BlockPos ground = BlockPos.m_274561_(heelX, player.m_20186_() - .05, heelZ);
            if (!level.m_46805_(ground) || Math.abs(player.m_20186_() - ground.m_123342_() - 1) > .08) return;
            BlockState surface = level.m_8055_(ground);
            if (!surface.m_204336_(SOIL)) return;
            for (int i = -1; i <= 1; i += 2) {
                for (int j = -1; j <= 1; j += 2) {
                    var edge = BlockPos.m_274561_(heelX + i*WIDTH*cos - j*LENGTH*sin, ground.m_123342_(),
                        heelZ + i*WIDTH*sin + j*LENGTH*cos);
                    if (!level.m_46805_(edge) || !level.m_8055_(edge).m_204336_(SOIL)) return;
                }
            }
            int color = surface.m_284242_(level, ground).f_283871_;
            prints.addLast(new Print(heelX, heelZ, ground, surface, sin, cos,
                dryShade(color >> 16), dryShade(color >> 8), dryShade(color), left, now));
            while (prints.size() > MAX_PRINTS) prints.removeFirst();
        }
    }

    private static float dryShade(int component) { return .055f + .24f * (component & 255) / 255f; }
}
