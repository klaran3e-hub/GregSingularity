package gtibd.addon;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import java.util.WeakHashMap;
import net.minecraft.client.renderer.LightTexture;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.particles.ParticleOptions;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.registries.ForgeRegistries;
import org.joml.Quaternionf;
import org.joml.Vector3f;

final class RocketExhaust {
    private static final RenderType PLUME = RenderType.m_234335_(FieldworkSpace.id("textures/particle/exhaust.png"), false);
    private static final int FULL_LIGHT = LightTexture.m_109885_(15, 15);
    private static final ResourceLocation SMOKE_ID = new ResourceLocation("minecraft", "campfire_cosy_smoke");
    private static final int SIDES = 8;
    private static final float[] X = new float[SIDES], Z = new float[SIDES];
    private final WeakHashMap<Rocket, Integer> lastSmoke = new WeakHashMap<>();
    private final RocketGearGeometry.Nozzle[] outlets;
    private final int tier;

    static {
        for (int i = 0; i < SIDES; i++) {
            double angle = i * (2 * Math.PI / SIDES);
            X[i] = (float) Math.cos(angle);
            Z[i] = (float) Math.sin(angle);
        }
    }

    RocketExhaust(int tier) {
        this.tier = tier;
        this.outlets = RocketGearGeometry.NOZZLES[tier - 1];
    }

    static float thrust(Rocket ship) {
        if (TierOneLanding.isDescending(ship)) return ship.m_20184_().f_82480_ < -.08 ? .34f : .15f;
        if (ship.hasLaunched()) return 1;
        if (!ship.isLaunching()) return 0;
        float start = Math.max(0, Math.min(1, (38 - ship.launchTicks()) / 38f));
        return start * start * (3 - 2 * start);
    }

    void draw(PoseStack pose, MultiBufferSource buffers, float age, float thrust) {
        if (thrust < .035f) return;
        var vertices = buffers.m_6299_(PLUME);
        var matrix = pose.m_85850_();
        for (int i = 0; i < outlets.length; i++) {
            var port = outlets[i];
            float pulse = .91f + .14f * (float) Math.sin(age * 1.56 + i * 1.7)
                + .06f * (float) Math.cos(age * 4.42 - i * 2.8);
            float length = (1.25f + port.radius() * 4.2f) * thrust * pulse;
            float width = port.radius() * (.57f + .20f * thrust);
            float r = tier < 3 ? 1f : tier < 5 ? .37f : .31f;
            float g = tier < 3 ? .57f : tier < 5 ? .77f : 1f;
            float b = tier < 3 ? .17f : .99f;
            tube(vertices, matrix, port, width, length, r, g, b, .72f * thrust, pulse);
            tube(vertices, matrix, port, width * .56f, length * .69f,
                .73f + .27f*r, .73f + .27f*g, .73f + .27f*b, .96f * thrust, pulse);
        }
    }

    private static void tube(VertexConsumer vertices, PoseStack.Pose matrix, RocketGearGeometry.Nozzle port,
                             float width, float length, float red, float green, float blue, float alpha, float pulse) {
        float y = port.y() - .5f;
        for (int i = 0; i < SIDES; i++) {
            int next = (i + 1) % SIDES;
            quad(vertices, matrix, port, i, next, y, width, alpha, y - length * .38f,
                width * (1.11f + pulse * .23f), alpha * .78f, red, green, blue);
            quad(vertices, matrix, port, i, next, y - length * .38f, width * (1.11f + pulse * .23f),
                alpha * .78f, y - length, width * .14f, 0, red, green, blue);
        }
    }

    private static void quad(VertexConsumer vertices, PoseStack.Pose matrix, RocketGearGeometry.Nozzle port,
                             int i, int j, float y0, float r0, float a0, float y1, float r1, float a1,
                             float red, float green, float blue) {
        point(vertices, matrix, port, i, y0, r0, a0, red, green, blue);
        point(vertices, matrix, port, j, y0, r0, a0, red, green, blue);
        point(vertices, matrix, port, j, y1, r1, a1, red, green, blue);
        point(vertices, matrix, port, i, y1, r1, a1, red, green, blue);
    }

    private static void point(VertexConsumer vertices, PoseStack.Pose matrix, RocketGearGeometry.Nozzle port,
                              int index, float y, float radius, float opacity, float red, float green, float blue) {
        vertices.m_252986_(matrix.m_252922_(), port.x() + X[index] * radius, y, port.z() + Z[index] * radius)
            .m_85950_(red, green, blue, opacity).m_7421_(.5f, .5f)
            .m_86008_(OverlayTexture.f_118083_).m_85969_(FULL_LIGHT)
            .m_252939_(matrix.m_252943_(), X[index], 0, Z[index]).m_5752_();
    }

    void smoke(Rocket ship, float thrust) {
        int tick = ship.f_19797_;
        if (thrust < .18f || tick % 3 != 0 || lastSmoke.getOrDefault(ship, -1) == tick) return;
        lastSmoke.put(ship, tick);
        var smoke = ForgeRegistries.PARTICLE_TYPES.getValue(SMOKE_ID);
        if (!(smoke instanceof ParticleOptions particle)) return;
        var orientation = new Quaternionf().rotationY((float) Math.toRadians(-ship.m_146908_()))
            .rotateX((float) Math.toRadians(-ship.m_146909_()));
        var level = ship.m_9236_();
        for (int i = 0; i < outlets.length; i++) {
            var port = outlets[i];
            // Once emitted, the smoke belongs to the world. Ship movement leaves it behind.
            float wave = (float) Math.sin(tick * .91 + i * 1.92);
            var from = orientation.transform(new Vector3f(port.x() + wave * .06f, port.y() - .36f, port.z()));
            var speed = orientation.transform(new Vector3f(wave * .045f, -.19f * thrust, .036f));
            level.m_7106_(particle, ship.m_20185_() + from.x, ship.m_20186_() + from.y, ship.m_20189_() + from.z,
                speed.x, speed.y, speed.z);
        }
    }
}
