package gtibd.addon;

import com.mojang.blaze3d.vertex.PoseStack;
import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.WeakHashMap;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.culling.Frustum;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.client.event.RenderLevelStageEvent;
import net.minecraft.client.renderer.blockentity.BlockEntityRenderer;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.phys.AABB;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.event.ModelEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import org.joml.Quaternionf;
import org.joml.Vector3f;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class SpaceportClient {
    private static final double SHOE_TRAVEL = .44;
    private static final int[] SIDES = {-1, 1};
    private static final Map<Spaceport.Layout, GantryModels> MODELS = new HashMap<>();

    static {
        for (var layout : Spaceport.LAYOUTS) MODELS.put(layout, new GantryModels(layout.tier()));
    }

    private SpaceportClient() {}

    @Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, value = Dist.CLIENT)
    public static final class Scene {
        private static Frustum frustum;
        private static Vec3 camera = Vec3.f_82478_;
        private static Level level;

        @SubscribeEvent
        public static void stage(RenderLevelStageEvent event) {
            if (event.getStage() != RenderLevelStageEvent.Stage.AFTER_ENTITIES) return;
            frustum = event.getFrustum();
            camera = event.getCamera().m_90583_();
            level = Minecraft.m_91087_().f_91073_;
        }
    }

    private enum Piece {
        STRUCTURE, TOWER_FOOTING, TOWER, ARM, LEFT_JAW, RIGHT_JAW, CLAMP, CARRIAGE, PISTON_BARREL, PISTON_ROD,
        CONSOLE_GUARD, LOUVER, BEACON_ROTOR, STANDBY, ALARM
    }

    private static final class GantryModels {
        private final Map<Piece, ResourceLocation> models = new EnumMap<>(Piece.class);

        GantryModels(int tier) {
            for (Piece piece : Piece.values()) {
                models.put(piece, FieldworkSpace.id("spaceport/tier_" + tier + "/"
                    + piece.name().toLowerCase(Locale.ROOT)));
            }
        }
    }

    @SubscribeEvent
    public static void models(ModelEvent.RegisterAdditional event) {
        MODELS.values().forEach(set -> set.models.values().forEach(event::register));
    }

    @SubscribeEvent
    public static void renderer(EntityRenderersEvent.RegisterRenderers event) {
        event.registerBlockEntityRenderer(Spaceport.TILE.get(), context -> new GantryRenderer());
    }

    private static final class GantryRenderer implements BlockEntityRenderer<Spaceport.PadTile> {
        private final Map<Spaceport.PadTile, GantryMotion> poses = new WeakHashMap<>();
        private final Map<Integer, ItemStack> stacks = new HashMap<>();

        @Override public boolean m_5932_(Spaceport.PadTile pad) { return true; }

        @Override public int m_142163_() { return 128; }

        @Override
        public void m_6922_(Spaceport.PadTile pad, float partial, PoseStack pose, MultiBufferSource buffers,
                            int light, int overlay) {
            Level level = pad.m_58904_();
            if (level == null) return;
            if (Scene.level == level && Scene.frustum != null && !Scene.frustum.m_113029_(pad.getRenderBoundingBox())) return;
            var layout = pad.layout();
            var at = pad.m_58899_();
            double dx = Scene.camera.f_82479_ - at.m_123341_() - .5;
            double dy = Scene.camera.f_82480_ - at.m_123342_() - layout.tower() / 2d;
            double dz = Scene.camera.f_82481_ - at.m_123343_() - .5;
            boolean detail = Scene.level != level || dx * dx + dy * dy + dz * dz < 52 * 52;
            var fittings = SpaceportFittings.BY_TIER[layout.tier() - 1];
            var motion = poses.computeIfAbsent(pad, tile -> new GantryMotion());
            motion.update(pad, level, partial, detail);
            ItemStack item = stacks.computeIfAbsent(layout.tier(), tier -> new ItemStack(pad.m_58900_().m_60734_()));
            var render = new RenderParts(MODELS.get(layout), item, pose, buffers, light, overlay, detail);
            pose.m_85836_();
            try {
                pose.m_85837_(.5, 0, .5);
                yaw(pose, -pad.facing().m_122435_());
                render.draw(Piece.STRUCTURE);
                for (int side = 0; side < layout.towers(); side++) {
                    pose.m_85836_();
                    yaw(pose, side * 180f);
                    renderTower(layout, fittings, motion, render, level.m_46467_() + partial);
                    pose.m_85849_();
                }
                renderClamps(fittings, motion, render);
                renderDeck(layout, motion, render, level.m_46467_() + partial);

                if (detail) motion.purge(pad, level);
            } finally {
                pose.m_85849_();
            }
        }

        private void renderTower(Spaceport.Layout layout, SpaceportFittings.Profile fittings,
                                 GantryMotion motion, RenderParts render, double clock) {
            var pose = render.pose();
            float axisY = Spaceport.TOWER_PIVOT_Y, axisZ = -layout.towerBack();
            float angle = -motion.tower * Spaceport.TOWER_TILT;
            float radians = (float) Math.toRadians(angle);
            render.draw(Piece.TOWER_FOOTING);
            for (int side : SIDES) {
                float x = layout.towerCenterX() + side * layout.towerSide();
                var actuator = new Vector3f(x, 1.82f, .29f).rotateX(radians).add(0, axisY, axisZ);
                render.link(new Vector3f(x, .53f, axisZ + 1.15f), actuator, 1.24f, 2.2f);
            }
            pose.m_85836_();
            try {
                pose.m_85837_(0, axisY, axisZ);
                pitch(pose, angle);
                pose.m_85837_(0, -axisY, -axisZ);
                render.draw(Piece.TOWER);
                renderUpper(layout, fittings, motion, render);
                if (motion.warning) {
                    pose.m_85837_(0, layout.tower() + .12, axisZ - .026);
                    yaw(pose, (float) (clock % 24 * 15));
                    render.lit(Piece.BEACON_ROTOR);
                }
            } finally {
                pose.m_85849_();
            }
        }

        private void renderUpper(Spaceport.Layout layout, SpaceportFittings.Profile fittings, GantryMotion motion,
                                 RenderParts render) {
            var pose = render.pose();
            pose.m_85836_();
            try {
                double pivotZ = -layout.towerBack() + .48;
                pose.m_85837_(0, layout.arm(), pivotZ);
                render.draw(Piece.ARM);
                float open = motion.jaw * (layout.towers() == 2 ? 41f : 53f);

                double hinge = fittings.hingeZ() - pivotZ;
                for (int side : SIDES) {
                    pose.m_85836_();
                    pose.m_85837_(side * fittings.fork(), 0, hinge);
                    var ear = new Vector3f(side * .10f, 0, -.22f)
                        .rotateY((float) Math.toRadians(side * open));
                    render.link(new Vector3f(side * .125f, 0, -.43f), ear, .135f, 1f);
                    yaw(pose, side * open);
                    render.draw(side < 0 ? Piece.LEFT_JAW : Piece.RIGHT_JAW);
                    pose.m_85849_();
                }
            } finally {
                pose.m_85849_();
            }
        }

        private void renderClamps(SpaceportFittings.Profile fit, GantryMotion motion, RenderParts render) {
            var pose = render.pose();
            double radius = fit.contact() + .31;
            float travel = (float) (SHOE_TRAVEL * motion.slide);
            for (int index = 0; index < fit.feet(); index++) {
                float heading = fit.azimuth() + index * 360f / fit.feet();
                pose.m_85836_();
                yaw(pose, heading);
                pose.m_85837_(0, Spaceport.DECK_Y, radius);
                render.link(new Vector3f(0, .073f, .70f), new Vector3f(0, .073f, .18f + travel), .19f, 1f);
                pose.m_85837_(0, 0, travel);
                render.draw(Piece.CARRIAGE);
                pose.m_85837_(0, fit.footHeight() + .095, 0);
                pitch(pose, motion.hook * 68);
                render.draw(Piece.CLAMP);
                pose.m_85849_();
            }
        }

        private void renderDeck(Spaceport.Layout layout, GantryMotion motion, RenderParts render, double clock) {
            var pose = render.pose();
            if (render.detail()) for (int side : SIDES) {
                for (int slat = -2; slat <= 2; slat++) {
                    pose.m_85836_();
                    pose.m_85837_(side * (layout.deck() / 2d + .32), .279,
                        layout.deck() / 2d - .44 + slat * .098);
                    pitch(pose, motion.vent * 77);
                    render.draw(Piece.LOUVER);
                    pose.m_85849_();
                }
            }
            pose.m_85836_();
            pose.m_85837_(layout.half() - 1, 1.47, layout.half() - 1 - .227);
            pitch(pose, 24 - motion.guard * 113);
            render.draw(Piece.CONSOLE_GUARD);
            pose.m_85849_();
            if (motion.locked) render.lit(Piece.STANDBY);
            if (render.detail() && motion.cargo > .01f) {
                float x = (float) (layout.deck() / -2d + .35);
                pose.m_85836_();
                pose.m_85837_(x, .46 + .45 * motion.cargo, -.64);
                yaw(pose, 90);
                render.draw(Piece.CARRIAGE);
                pose.m_85849_();
            }
            if (motion.warning || !motion.locked && motion.ship != null) {
                if ((int) (clock / 6) % 2 == 0) render.lit(Piece.ALARM);
            }
        }

        private static void yaw(PoseStack pose, float degrees) {
            pose.m_252781_(new Quaternionf().rotationY((float) Math.toRadians(degrees)));
        }

        private static void pitch(PoseStack pose, float degrees) {
            pose.m_252781_(new Quaternionf().rotationX((float) Math.toRadians(degrees)));
        }
    }

    private record RenderParts(GantryModels models, ItemStack stack, PoseStack pose,
                               MultiBufferSource buffers, int light, int overlay, boolean detail) {
        void draw(Piece piece) { render(piece, light); }

        void lit(Piece piece) { render(piece, 0xf000f0); }

        private void render(Piece piece, int illumination) {
            var game = Minecraft.m_91087_();
            var model = game.m_91304_().getModel(models.models.get(piece));
            game.m_91291_().m_115143_(stack, ItemDisplayContext.NONE, false, pose, buffers, illumination, overlay, model);
        }

        void link(Vector3f mount, Vector3f movingPin, float barrelLength, float diameterScale) {
            if (!detail) return;
            Vector3f dir = new Vector3f(movingPin).sub(mount);
            float length = dir.length();
            if (length < .015f) return;
            dir.div(length);
            pose.m_85836_();
            pose.m_85837_(mount.x, mount.y, mount.z);
            pose.m_252781_(new Quaternionf().rotationTo(0, 0, 1, dir.x, dir.y, dir.z));
            float visibleBarrel = Math.min(barrelLength, length - .012f);
            pose.m_85836_();
            pose.m_85841_(diameterScale, diameterScale, visibleBarrel);
            draw(Piece.PISTON_BARREL);
            pose.m_85849_();
            pose.m_85837_(0, 0, visibleBarrel * .80f);
            pose.m_85841_(diameterScale, diameterScale, length - visibleBarrel * .80f);
            draw(Piece.PISTON_ROD);
            pose.m_85849_();
        }
    }

    private static final class GantryMotion {
        private long searchedAt = Long.MIN_VALUE, purgedAt = Long.MIN_VALUE;
        private Rocket ship;
        private double renderedAt = Double.NaN;
        private float jaw = 1, tower = 1, slide = 1, hook = 1, vent, guard, cargo;
        private boolean warning, locked, exhaust;

        void update(Spaceport.PadTile pad, Level level, float partial, boolean detail) {
            var at = pad.m_58899_();
            long tick = level.m_46467_();
            if (searchedAt == Long.MIN_VALUE || tick < searchedAt || tick - searchedAt >= (detail ? 3 : 9)) {
                searchedAt = tick;
                var slab = new AABB(at).m_82363_(0, pad.layout().tower() + 2, 0);
                ship = level.m_6443_(Rocket.class, slab, rocket -> rocket.tier() == pad.layout().tier()
                    && Math.abs(rocket.m_20185_() - at.m_123341_() - .5) < .22
                    && Math.abs(rocket.m_20189_() - at.m_123343_() - .5) < .22).stream().findFirst().orElse(null);
            }
            double now = tick + partial;
            float step = Double.isNaN(renderedAt) ? 1f : (float) Mth.m_14008_(now - renderedAt, 0, 2) * .063f;
            renderedAt = now;
            cargo = move(cargo, pad.loadingCargo(tick) ? 1 : 0, step * .84f);
            warning = ship != null && (ship.isLaunching() || ship.hasLaunched());
            locked = false;
            exhaust = false;
            if (ship != null && ship.isLaunching()) {
                float remaining = ship.launchTicks() - partial;
                guard = ease((186 - remaining) / 21);
                vent = ease((163 - remaining) / 24);
                float release = Spaceport.TOWER_RELEASE_TICKS - remaining;
                jaw = ease(release / 12);
                tower = ease(release / (Spaceport.TOWER_RELEASE_TICKS - 12));
                hook = ease((47 - remaining) / 18);
                slide = ease((27 - remaining) / 17);
                exhaust = remaining < 131 && remaining > 0;
                return;
            }
            if (ship != null && !ship.hasLaunched() && !TierOneLanding.isDescending(ship)
                    && Math.abs(ship.m_20186_() - at.m_123342_() - Spaceport.DECK_Y) < .12) {
                float age = (float) pad.dockingAge(ship, tick) + partial;
                slide = 1 - ease((age - 4) / 14);
                hook = 1 - ease((age - 18) / 14);
                tower = 1 - ease(age / 51);
                jaw = 1 - ease((age - 50) / 16);
                vent = move(vent, 0, step);
                guard = move(guard, 0, step);
                locked = age >= Spaceport.LOCK_TICKS;
                return;
            }
            jaw = move(jaw, 1, step);
            tower = move(tower, 1, step * .45f);
            slide = move(slide, 1, step);
            hook = move(hook, 1, step);
            boolean departing = warning && !TierOneLanding.isDescending(ship);
            vent = move(vent, departing ? 1 : 0, step * .68f);
            guard = move(guard, departing ? 1 : 0, step * .52f);
        }

        void purge(Spaceport.PadTile pad, Level level) {
            long tick = level.m_46467_();
            if (!exhaust || tick == purgedAt || tick % 9 != 0) return;
            purgedAt = tick;
            var facing = pad.facing();
            var at = pad.m_58899_();
            double z = pad.layout().deck() / 2d - .44;
            for (int side : SIDES) {
                double x = side * (pad.layout().deck() / 2d + .32);
                int dx = facing.m_122429_(), dz = facing.m_122431_();
                level.m_7106_(ParticleTypes.f_123796_, at.m_123341_() + .5 + x * dz + z * dx,
                    at.m_123342_() + .36, at.m_123343_() + .5 - x * dx + z * dz,
                    side * .085 * dz, .036, -side * .085 * dx);
            }
        }

        private static float ease(float x) {
            float value = Mth.m_14036_(x, 0, 1);
            return value * value * (3 - 2 * value);
        }

        private static float move(float current, float target, float step) {
            return current + Mth.m_14036_(target - current, -step, step);
        }
    }
}
