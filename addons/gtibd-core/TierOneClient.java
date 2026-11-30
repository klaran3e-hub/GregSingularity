package gtibd.addon;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.BufferUploader;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.Tesselator;
import com.mojang.blaze3d.vertex.VertexFormat;
import earth.terrarium.adastra.client.screens.PlanetsScreen;
import earth.terrarium.adastra.common.config.AdAstraConfig;
import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import net.minecraft.client.CameraType;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.event.ModelEvent;
import net.minecraftforge.client.event.RenderGuiEvent;
import net.minecraftforge.client.event.ScreenEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.joml.Matrix4f;
import org.joml.Quaternionf;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class TierOneClient {
    private static final ResourceLocation DECK_BEACONS = asset("launch_beacons");
    private static final ResourceLocation LAUNCH_DECK = asset("launch_deck");
    private static final ResourceLocation SUPPORT_ARM = asset("launch_support_arm");
    private static final ResourceLocation SERVICE_ARM = asset("launch_service_arm");
    private static final ResourceLocation EVA_PACK = asset("eva_pack");
    private static final ResourceLocation EVA_FLARE = asset("eva_flare");
    private static final ResourceLocation INSTRUMENT = new ResourceLocation("gregsingularity_flight", "textures/gui/flight_instrument.png");
    private static final int TEXT = 0xffe5edf3;
    private static final int GREEN = 0xff7ae8b3;

    private TierOneClient() {}

    @SubscribeEvent
    public static void models(ModelEvent.RegisterAdditional event) {
        for (var model : List.of(LAUNCH_DECK, DECK_BEACONS, SUPPORT_ARM, SERVICE_ARM, EVA_PACK, EVA_FLARE)) event.register(model);
    }

    @SubscribeEvent
    public static void blockRenderer(EntityRenderersEvent.RegisterRenderers event) {
        event.registerBlockEntityRenderer(TierOneLaunch.SUPPORT_ENTITY.get(), context -> new SupportRenderer());
    }

    @SubscribeEvent
    public static void armorLayers(EntityRenderersEvent.AddLayers event) {
        for (var skin : event.getSkins()) {
            var renderer = event.getSkin(skin);
            if (renderer instanceof net.minecraft.client.renderer.entity.player.PlayerRenderer playerRenderer) {
                playerRenderer.m_115326_(new PackLayer(playerRenderer));
                playerRenderer.m_115326_(new RocketCarry(playerRenderer));
            }
        }
    }

    private static ResourceLocation asset(String name) {
        return FieldworkSpace.id("flight/" + name);
    }

    private static Component tr(String id, Object... values) {
        return Component.m_237110_("gui.gregsingularity.flight." + id, values);
    }

    private static void baked(ResourceLocation id, ItemStack stack, PoseStack pose, MultiBufferSource buffers,
                              int light, int overlay) {
        var mc = Minecraft.m_91087_();
        var model = mc.m_91304_().getModel(id);
        mc.m_91291_().m_115143_(stack, ItemDisplayContext.NONE, false, pose, buffers, light, overlay, model);
    }

    private static final class SupportRenderer implements BlockEntityRenderer<TierOneLaunch.SupportEntity> {
        private final ItemStack stack = new ItemStack(TierOneLaunch.SUPPORT.get());
        @Override
        public void m_6922_(TierOneLaunch.SupportEntity support, float partial, PoseStack pose,
                            MultiBufferSource buffers, int light, int overlay) {
            Level level = support.m_58904_();
            if (level == null) return;
            var pos = support.m_58899_();
            Direction direction = support.outward(level);
            boolean service = support.isServiceArm();
            BlockPos center = service ? pos.m_7918_(0, -TierOneLaunch.SERVICE_LEVEL, 4) : pos.m_5484_(direction.m_122424_(), 2);
            boolean underCountdown = false;
            float open = 0;
            for (var rocket : level.m_45976_(Rocket.class, new AABB(center).m_82377_(-0.1, 14, -0.1))) {
                if (!TierOneLaunch.firstTier(rocket)) continue;
                underCountdown = rocket.isLaunching() || rocket.hasLaunched();
                if (rocket.hasLaunched()) {
                    open = Mth.m_14036_(1f - ((float) (rocket.m_20186_() - center.m_123342_()) - 6f) / 8f, 0, 1);
                } else if (rocket.isLaunching()) {
                    float releaseAt = service ? 105 : 52;
                    open = Mth.m_14036_((releaseAt - rocket.launchTicks() + partial) / 34, 0, 1);
                    open = open * open * (3 - 2 * open);
                }
                break;
            }
            if (!service && direction == Direction.NORTH
                    && level.m_8055_(center).m_60713_(earth.terrarium.adastra.common.registry.ModBlocks.LAUNCH_PAD.get())) {
                pose.m_85836_();
                pose.m_85837_(.5, .5, 2.5);
                baked(LAUNCH_DECK, stack, pose, buffers, light, overlay);
                if (underCountdown && ((level.m_46467_() / 6) & 1) == 0)
                    baked(DECK_BEACONS, stack, pose, buffers, 0xf000f0, overlay);
                pose.m_85849_();
            }
            pose.m_85836_();
            pose.m_85837_(.5, .5, .5);
            float rotation = -direction.m_122435_() + (service ? open * 88f : 0);
            pose.m_252781_(new Quaternionf().rotationY((float) Math.toRadians(rotation)));
            if (!service) pose.m_85837_(0, 0, open * .75);
            baked(service ? SERVICE_ARM : SUPPORT_ARM, stack, pose, buffers, light, overlay);
            pose.m_85849_();
        }
    }

    private static final class PackLayer extends RenderLayer<AbstractClientPlayer, PlayerModel<AbstractClientPlayer>> {
        PackLayer(RenderLayerParent<AbstractClientPlayer, PlayerModel<AbstractClientPlayer>> parent) { super(parent); }

        @Override
        public void m_6494_(PoseStack pose, MultiBufferSource buffers, int light, AbstractClientPlayer player,
                            float swing, float amount, float partial, float age, float yaw, float pitch) {
            ItemStack chest = SpaceEquipment.suitChest(player);
            if (chest.m_41720_() != TierOneLaunch.EVA_CHEST.get()) return;
            pose.m_85836_();
            m_117386_().f_102810_.m_104299_(pose);
            pose.m_85837_(0, .35, .215);
            pose.m_85841_(.73f, .73f, .73f);
            pose.m_252781_(new Quaternionf().rotationX((float) Math.PI));
            baked(EVA_PACK, chest, pose, buffers, light, OverlayTexture.f_118083_);
            if (TierOneLaunch.EvaChest.thrusting(chest)) {
                pose.m_85837_(0, -.39, 0);
                pose.m_85841_(1, .72f + .19f * (float) Math.sin(age * 4), 1);
                baked(EVA_FLARE, chest, pose, buffers, 0xf000f0, OverlayTexture.f_118083_);
            }
            pose.m_85849_();
        }
    }

    @Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, value = Dist.CLIENT)
    public static final class Events {
        @SubscribeEvent
        public static void screen(ScreenEvent.Opening event) {
            if (!(event.getNewScreen() instanceof PlanetsScreen screen) ||
                    event.getNewScreen() instanceof SolarNavigationScreen) return;
            var player = Minecraft.m_91087_().f_91074_;
            if (player != null && player.m_20202_() instanceof Rocket)
                event.setNewScreen(new SolarNavigationScreen(screen.m_6262_(), player, screen.m_96636_(), null));
        }

        @SubscribeEvent
        public static void cockpitHud(RenderGuiEvent.Pre event) {
            var mc = Minecraft.m_91087_();
            var pilot = mc.f_91074_;
            if (!visibleHud(mc) || pilot == null) return;
            if (pilot.m_20202_() instanceof Rocket rocket && FieldworkSpace.airframe(rocket) != null) {
                boolean firstPerson = mc.f_91066_.m_92176_() == CameraType.FIRST_PERSON;
                departureView(event.getGuiGraphics(), rocket, event.getPartialTick(), firstPerson);
                if (firstPerson) cockpit(event.getGuiGraphics(), rocket);
            }
        }

        @SubscribeEvent
        public static void hud(RenderGuiEvent.Post event) {
            var mc = Minecraft.m_91087_();
            var pilot = mc.f_91074_;
            if (!visibleHud(mc) || pilot == null) return;
            var g = event.getGuiGraphics();
            if (pilot.m_20202_() instanceof Rocket rocket && FieldworkSpace.airframe(rocket) != null) {
                if (TierOneLanding.isDescending(rocket)) {
                    var hint = tr("brake_hint");
                    int x = (g.m_280182_() - mc.f_91062_.m_92895_(hint.getString())) / 2;
                    var pose = g.m_280168_();
                    pose.m_85836_();
                    try {
                        pose.m_252880_(0f, 0f, 200f);
                        label(g, mc, hint, x, g.m_280206_() - 76, 0xffffffff);
                    } finally {
                        pose.m_85849_();
                    }
                } else if (rocket.isLaunching()) {
                    var countdown = tr("countdown", Math.max(0, (rocket.launchTicks()+19)/20));
                    int x = (g.m_280182_() - mc.f_91062_.m_92895_(countdown.getString())) / 2;
                    label(g, mc, countdown, x, g.m_280206_() - 64, 0xffffccb0);
                }
                return;
            }
            if (mc.f_91066_.m_92176_() != CameraType.FIRST_PERSON) return;
            var chest = SpaceEquipment.suitChest(pilot);
            if (chest.m_41720_() instanceof TierOneLaunch.EvaChest suit) {
                int y = g.m_280206_() - 60;
                g.m_280509_(8, y, 129, y + 26, 0xd4111d29);
                g.m_280509_(8, y, 129, y + 1, 0xff64bda4);
                label(g, mc, tr("eva_oxygen", SpaceSuitItem.getOxygenAmount(pilot)), 13, y + 5, TEXT);
                label(g, mc, tr("eva_energy", suit.getEnergyStorage(chest).getStoredEnergy()), 13, y + 15, GREEN);
            }
        }

        private static boolean visibleHud(Minecraft mc) {
            return mc.f_91080_ == null && !mc.f_91066_.f_92062_;
        }
    }

    private static final Mesh CABIN = buildCabin();
    private static final ResourceLocation ASCENT_STARS = new ResourceLocation("gregsingularity_flight", "textures/gui/solar/stars.png");
    private static java.util.UUID cockpitRocket;
    private static net.minecraft.resources.ResourceKey<Level> departureWorld;
    private static ResourceLocation departureSprite;
    private static double departureY;

    private static Mesh buildCabin() {
        Mesh cabin = new Mesh();
        // Real cuboids are projected toward the camera; no quad covers the glass opening.
        cabin.box(-1.3, -.92, .84, -.32, .94, 1.16, 0x1a2936);
        cabin.box(.32, -.92, .84, 1.3, .94, 1.16, 0x1a2936);
        cabin.box(-.34, -.95, .82, .34, -.192, 1.15, 0x202d39);
        cabin.box(-.36, .177, .80, .36, .95, 1.15, 0x23333e);
        cabin.box(-.355, -.208, 1.08, .355, -.188, 1.12, 0x526b77);
        cabin.box(-.36, .176, 1.08, .36, .195, 1.12, 0x526b77);
        cabin.box(-.344, -.2, 1.08, -.322, .185, 1.12, 0x5d7580);
        cabin.box(.322, -.2, 1.08, .344, .185, 1.12, 0x5d7580);
        for (int side : new int[]{-1, 1}) {
            for (int vertical : new int[]{-1, 1}) {
                Point corner = new Point(.323 * side, .182 * vertical, 1.012);
                Point along = new Point(.258 * side, .182 * vertical, 1.012);
                Point upright = new Point(.323 * side, .111 * vertical, 1.012);
                cabin.quad(along, corner, upright, upright, 0x435c65);
                cabin.quad(along.add(-.018 * side, 0, -.012), along, upright,
                    upright.add(0, -.019 * vertical, -.012), 0x718e91);
            }
        }
        for (int side : new int[]{-1, 1}) {
            double lo = side < 0 ? -.40 : .328;
            for (int strip = 0; strip < 3; strip++)
                cabin.box(lo + strip * .02, -.165, .98, lo + .008 + strip * .02, .15, 1.04, 0x324957);
        }
        // Fasteners, longitudinal ribs and two deep instrument housings share the shell's perspective.
        for (int side : new int[]{-1, 1}) {
            double edge = side * .355;
            for (int n = 0; n < 7; n++) {
                double y = -.183 + n * .058;
                cabin.box(edge - .006, y, 1.065, edge + .006, y + .010, 1.082, 0x8eaaa9);
            }
            double l = side < 0 ? -.59 : .38;
            cabin.box(l, .11, .81, l + .21, .34, .98, 0x0e141d);
            cabin.box(l + .024, .129, .799, l + .186, .221, .816, 0x19313b);
            for (int n = 0; n < 5; n++) {
                double x = l + .025 + n * .031;
                cabin.box(x, .249, .798, x + .015, .266, .813, n < 2 ? 0xda9f56 : 0x599c98);
            }
            cabin.box(l + .012, -.31, .84, l + .023, .08, .89, 0x475f65);
        }
        cabin.box(-.31, .145, .93, .31, .247, 1.03, 0x3d5860);
        cabin.box(-.303, .158, .88, .303, .29, .976, 0x263941);
        for (int i = 0; i < 10; i++) {
            double x = -.285 + i * .063;
            cabin.box(x, -.23, .94, x + .048, -.219, .97, 0x283e48);
        }
        for (int side : new int[]{-1, 1}) {
            double x = .23 * side;
            cabin.box(x - .052, .169, .864, x + .052, .268, .89, 0x4b6266);
            cabin.box(x - .046, .174, .857, x + .046, .263, .876, 0x18242d);
        }
        for (int i = 0; i < 5; i++) {
            double x = -.058 + i * .024;
            cabin.box(x, .177, .854, x + .01, .185, .874, i < 2 ? 0xda9f56 : 0x599c98);
        }
        for (int i = 0; i < 12; i++) {
            double x = -.31 + i * .056;
            cabin.box(x, -.218, 1.08, x + .011, -.205, 1.10, 0x829a9a);
            cabin.box(x, .179, 1.08, x + .011, .190, 1.10, 0x647f84);
        }
        for (int side : new int[]{-1,1}) {
            double x = side < 0 ? -.48 : .405;
            for (int rib = 0; rib < 4; rib++) {
                double y = -.115 + rib*.09;
                cabin.box(x, y, 1.04, x + .073, y + .021, 1.09, 0x2e4855);
            }
        }
        return cabin.bake();
    }

    public static boolean suppressNativeRocketHud() {
        var pilot = Minecraft.m_91087_().f_91074_;
        return pilot != null && pilot.m_20202_() instanceof Rocket ship && FieldworkSpace.airframe(ship) != null;
    }

    private static void cockpit(GuiGraphics graphics, Rocket rocket) {
        double thrust = TierOneLanding.isDescending(rocket) ? TierOneLanding.isBraking(rocket) ? .72 : .13
            : rocket.hasLaunched() ? 1 : rocket.isLaunching()
                ? 1 - Math.max(0, rocket.launchTicks()) / (double) Rocket.COUNTDOWN_LENGTH : 0;
        CABIN.render(graphics);
        var pilot = Minecraft.m_91087_().f_91074_;
        long oxygen = pilot == null ? 0 : SpaceSuitItem.getOxygenAmount(pilot);
        boolean braking = TierOneLanding.isBraking(rocket);
        int w = graphics.m_280182_(), h = graphics.m_280206_();
        int panel = Math.min(w / 4, Math.max(62, h / 4)), y = (int)(h * .757);
        instrument(graphics, (int)(w*.13), y, panel, Math.min(1, oxygen / (double) SpaceEquipment.overlayCapacity()),
            "O₂", oxygen > 0 ? Long.toString(oxygen) : "0", oxygen > 750 ? GREEN : 0xfff0a060);
        instrument(graphics, w - (int)(w*.13) - panel, y, panel, thrust,
            braking ? tr("braking").getString() : tr("thrust").getString(),
            Math.round(thrust * 100) + "%", 0xffefac6d);
    }

    private static void departureView(GuiGraphics g, Rocket rocket, float partial, boolean cockpit) {
        var world = rocket.m_9236_().m_46472_();
        if (!rocket.m_20148_().equals(cockpitRocket) || !world.equals(departureWorld)) {
            cockpitRocket = rocket.m_20148_();
            departureWorld = world;
            departureSprite = SolarNavigationScreen.departureSprite(world);
            departureY = rocket.hasLaunched() ? Math.min(rocket.m_20186_(), 64) : rocket.m_20186_();
        }
        if (!rocket.hasLaunched()) {
            departureY = rocket.m_20186_();
            return;
        }
        if (departureSprite == null || TierOneLanding.isDescending(rocket)) return;
        double top = Math.max(AdAstraConfig.atmosphereLeave, departureY + Spaceport.MINIMUM_ASCENT);
        double ascent = (rocket.m_20299_(partial).f_82480_ - departureY) / Math.max(1, top - departureY);
        float distance = Mth.m_14036_((float) ((ascent - .22) / .72), 0, 1);
        if (distance <= 0) return;
        float fade = Mth.m_14036_(distance * 4.5f, 0, 1);
        fade *= fade * (3 - 2 * fade);
        int width = g.m_280182_(), height = g.m_280206_();
        int x = width / 2;
        float scale = (cockpit ? .96f : 1.04f) - .20f * distance;
        int y = Math.round(height * (cockpit ? .62f + .08f * distance : 1.20f - .025f * distance));
        int diameter = Math.round(Math.min(height * scale, width * .82f));
        int frame = (int) ((rocket.m_9236_().m_46467_() / 5) & 7);
        if (cockpit) g.m_280588_(width / 12, height / 8, width - width / 12, height * 7 / 8);
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        try {
            g.m_280246_(1, 1, 1, fade);
            if (cockpit) g.m_280411_(ASCENT_STARS, width / 12, height / 8, width * 5 / 6, height * 3 / 4, 0, 0, 768, 432, 768, 432);
            g.m_280411_(departureSprite, x - diameter / 2, y - diameter / 2, diameter, diameter,
                frame * 64, 0, 64, 64, 512, 64);
        } finally {
            g.m_280246_(1, 1, 1, 1);
            if (cockpit) g.m_280618_();
            RenderSystem.disableBlend();
        }
    }

    private static void instrument(GuiGraphics g, int x, int y, int width, double fraction,
                                   String title, String value, int color) {
        var font = Minecraft.m_91087_().f_91062_;
        int height = width / 2;
        g.m_280411_(INSTRUMENT, x, y, width, height, 0, 0, 128, 64, 128, 64);
        double theta = Math.toRadians(140 + Math.max(0, Math.min(1, fraction)) * 260);
        float pivotX = x + width * .298f, pivotY = y + width * .247f;
        float end = width * .102f;
        var pose = g.m_280168_();
        pose.m_85836_();
        pose.m_252880_(pivotX, pivotY, 0);
        pose.m_252781_(new Quaternionf().rotationZ((float)theta));
        g.m_280509_(0, -1, (int)end, 1, color);
        pose.m_85849_();
        g.m_280509_((int)pivotX - 1, (int)pivotY - 1, (int)pivotX + 2, (int)pivotY + 2, 0xff788e8a);
        g.m_280056_(font, title, x+(int)(width*.53), y+Math.max(2,height/7), 0xffaac1bd, true);
        g.m_280056_(font, value, x+(int)(width*.57), y+height/2-2, color, true);
    }

    private static void label(GuiGraphics g, Minecraft mc, Component text, int x, int y, int color) {
        g.m_280056_(mc.f_91062_, text.getString(), x, y, color, false);
    }

    private record Point(double x, double y, double z) {
        Point add(double dx, double dy, double dz) { return new Point(x + dx, y + dy, z + dz); }
    }

    /** Cabin shell is projected and sorted once. Only the needles are emitted dynamically. */
    private static final class Mesh {
        private record Triangle(Point a, Point b, Point c, int color) {
            double depth() { return a.z + b.z + c.z; }
        }
        private final List<Triangle> triangles = new ArrayList<>(768);
        private float[] vertices;
        private int[] palette;

        Mesh bake() {
            triangles.sort(Comparator.comparingDouble(Triangle::depth).reversed());
            vertices = new float[triangles.size() * 6];
            palette = new int[triangles.size()];
            for (int i = 0; i < triangles.size(); i++) {
                var face = triangles.get(i);
                project(face.a, i * 6);
                project(face.b, i * 6 + 2);
                project(face.c, i * 6 + 4);
                palette[i] = face.color;
            }
            triangles.clear();
            return this;
        }

        private void project(Point point, int offset) {
            vertices[offset] = (float) (point.x / point.z);
            vertices[offset + 1] = (float) (point.y / point.z);
        }

        private void quad(Point a, Point b, Point c, Point d, int color) {
            triangles.add(new Triangle(a, b, c, color));
            triangles.add(new Triangle(a, c, d, color));
        }

        void box(double l, double t, double n, double r, double b, double f, int color) {
            Point a = new Point(l,t,n), c = new Point(r,b,n), e = new Point(l,t,f), g = new Point(r,b,f);
            Point bb = new Point(r,t,n), d = new Point(l,b,n), ff = new Point(r,t,f), h = new Point(l,b,f);
            quad(e,ff,g,h,shade(color,.61));
            quad(a,bb,ff,e,shade(color,1.11));
            quad(d,c,g,h,shade(color,.72));
            quad(a,d,h,e,shade(color,.81));
            quad(bb,c,g,ff,shade(color,1.25));
            quad(a,bb,c,d,color);
        }

        void render(GuiGraphics g) {
            g.m_280262_();
            RenderSystem.disableCull();
            RenderSystem.disableDepthTest();
            RenderSystem.setShader(GameRenderer::m_172811_);
            Matrix4f matrix = g.m_280168_().m_85850_().m_252922_();
            BufferBuilder buffer = Tesselator.m_85913_().m_85915_();
            float width = g.m_280182_(), height = g.m_280206_();
            float focalY = Math.min(width, height * 1.68f);
            buffer.m_166779_(VertexFormat.Mode.TRIANGLES, DefaultVertexFormat.f_85815_);
            for (int i = 0; i < palette.length; i++) {
                for (int vertex = i * 6; vertex < i * 6 + 6; vertex += 2) {
                    emit(buffer, matrix, width * (.5f + vertices[vertex] * 1.22f),
                        height * .489f + vertices[vertex + 1] * focalY, palette[i]);
                }
            }
            BufferUploader.m_231202_(buffer.m_231175_());
            RenderSystem.enableDepthTest();
            RenderSystem.enableCull();
        }

        private static void emit(BufferBuilder buffer, Matrix4f matrix, float x, float y, int color) {
            buffer.m_252986_(matrix, x, y, 0).m_6122_(color >> 16 & 255, color >> 8 & 255, color & 255, 255).m_5752_();
        }

        private static int shade(int color, double factor) {
            int r = Math.min(255, (int) ((color >> 16 & 255) * factor));
            int g = Math.min(255, (int) ((color >> 8 & 255) * factor));
            int b = Math.min(255, (int) ((color & 255) * factor));
            return r << 16 | g << 8 | b;
        }
    }
}
