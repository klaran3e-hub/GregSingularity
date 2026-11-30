package gtibd.addon;

import com.mojang.blaze3d.vertex.PoseStack;
import earth.terrarium.adastra.common.items.vehicles.RocketItem;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.model.geom.ModelPart;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.RenderLayerParent;
import net.minecraft.client.renderer.entity.layers.RenderLayer;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.client.resources.model.ModelResourceLocation;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.registries.ForgeRegistries;
import org.joml.Matrix3f;
import org.joml.Quaternionf;
import org.joml.Vector3f;

public final class RocketCarry extends RenderLayer<AbstractClientPlayer, PlayerModel<AbstractClientPlayer>> {
    private static final float CARRY_LENGTH = 3.65f;

    // World height, balance point and palm contacts are measured on each OBJ.
    private record Grip(float height, float balance, float leftRadius, float rightRadius) {}
    private static final Map<String, Grip> GRIPS = Map.of(
        "tier_1_rocket", new Grip(8f, 3.68f, .720f, .644f),
        "tier_2_rocket", new Grip(9.5f, 4.37f, .702f, .736f),
        "tier_3_rocket", new Grip(11f, 5.06f, .840f, 1.276f),
        "tier_4_rocket", new Grip(12.5f, 5.75f, .997f, 1.048f),
        "surveyor", new Grip(14f, 6.44f, 1.005f, 1.075f),
        "courier", new Grip(15.75f, 7.245f, 1.860f, 1.885f),
        "freighter", new Grip(17.5f, 8.05f, 1.712f, 1.788f)
    );

    RocketCarry(RenderLayerParent<AbstractClientPlayer, PlayerModel<AbstractClientPlayer>> renderer) {
        super(renderer);
    }

    private static ItemStack rocket(LivingEntity player) {
        var main = player.m_21205_();
        if (main.m_41720_() instanceof RocketItem item && Spaceport.usesSpaceportItem(item)) return main;
        var off = player.m_21206_();
        return off.m_41720_() instanceof RocketItem item && Spaceport.usesSpaceportItem(item) ? off : ItemStack.f_41583_;
    }

    public static void pose(PlayerModel<?> model, LivingEntity player) {
        if (rocket(player).m_41619_()) return;
        var right = model.f_102811_;
        var left = model.f_102812_;
        right.f_104203_ = left.f_104203_ = -2.75f;
        right.f_104204_ = left.f_104204_ = 0;
        right.f_104205_ = .03f;
        left.f_104205_ = -.03f;
        model.f_103375_.m_104315_(right);
        model.f_103374_.m_104315_(left);
    }

    private static Vector3f palm(ModelPart arm) {
        PoseStack local = new PoseStack();
        arm.m_104299_(local);
        return local.m_85850_().m_252922_().transformPosition(0, 10f / 16, 0, new Vector3f());
    }

    @Override
    public void m_6494_(PoseStack matrices, MultiBufferSource buffers, int light, AbstractClientPlayer player,
                        float walk, float swing, float partial, float age, float yaw, float pitch) {
        ItemStack stack = rocket(player);
        if (!(stack.m_41720_() instanceof RocketItem item)) return;
        var key = ForgeRegistries.ENTITY_TYPES.getKey(item.type());
        if (key == null) return;
        Grip grip = GRIPS.get(key.m_135815_());
        if (grip == null) return;
        float scale = CARRY_LENGTH / grip.height();

        // The two palm transforms include the baked skin, arm rotation and crouching translation.
        var model = m_117386_();
        Vector3f left = palm(model.f_102812_);
        Vector3f right = palm(model.f_102811_);
        left.y -= grip.leftRadius() * scale;
        right.y -= grip.rightRadius() * scale;
        Vector3f axis = new Vector3f(left).sub(right).normalize();
        Vector3f down = new Vector3f(0, 1, 0).fma(-axis.y, axis).normalize();
        Vector3f radial = new Vector3f(down).cross(axis);
        var rotation = new Matrix3f(down, axis, radial).getNormalizedRotation(new Quaternionf());
        var center = left.add(right).mul(.5f);
        var id = new ModelResourceLocation(ForgeRegistries.ITEMS.getKey(item), "inventory");

        matrices.m_85836_();
        try {
            matrices.m_85837_(center.x, center.y, center.z);
            matrices.m_252781_(rotation);
            matrices.m_85841_(scale, scale, scale);
            matrices.m_85837_(0, .5 - grip.balance(), 0);
            var client = Minecraft.m_91087_();
            client.m_91291_().m_115143_(stack, ItemDisplayContext.NONE, false, matrices, buffers, light,
                OverlayTexture.f_118083_, client.m_91304_().getModel(id));
        } finally {
            matrices.m_85849_();
        }
    }
}
