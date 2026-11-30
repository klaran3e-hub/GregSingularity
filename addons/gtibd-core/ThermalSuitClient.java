package gtibd.addon;

import net.minecraft.client.Minecraft;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelLayerLocation;
import net.minecraft.client.model.geom.PartPose;
import net.minecraft.client.model.geom.builders.CubeListBuilder;
import net.minecraft.client.model.geom.builders.LayerDefinition;
import net.minecraft.client.model.geom.builders.MeshDefinition;
import net.minecraft.client.model.geom.builders.PartDefinition;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.extensions.common.IClientItemExtensions;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

import java.util.HashMap;
import java.util.Map;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, bus = Mod.EventBusSubscriber.Bus.MOD, value = Dist.CLIENT)
public final class ThermalSuitClient {
    private static final Map<ModelLayerLocation, HumanoidModel<?>> MODELS = new HashMap<>();
    private static final int SHELL = 0, TRIM = 1, GRAPHITE = 2, FLEX = 3, GLASS = 4, ALLOY = 5,
        TELEMETRY = 6, FASTENER = 7, FOAM = 8, COPPER = 9;
    static final float SOLE_WIDTH = 5.3f, SOLE_LENGTH = 6.25f;

    private ThermalSuitClient() {}

    private enum Section { SHELL, LEGS, BOOTS }

    private static ModelLayerLocation location(ThermalSuit.Form form, Section section) {
        return new ModelLayerLocation(FieldworkSpace.id(form.id + "_suit"), section.name());
    }

    @SubscribeEvent
    public static void layers(EntityRenderersEvent.RegisterLayerDefinitions event) {
        for (ThermalSuit.Form form : ThermalSuit.Form.values()) {
            for (Section section : Section.values())
                event.registerLayerDefinition(location(form, section), () -> build(form, section));
        }
    }

    @SubscribeEvent
    public static void reload(EntityRenderersEvent.AddLayers event) { MODELS.clear(); }

    static final IClientItemExtensions EXTENSIONS = new IClientItemExtensions() {
            @Override
            public HumanoidModel<?> getHumanoidArmorModel(LivingEntity entity, ItemStack stack,
                                                           EquipmentSlot slot, HumanoidModel<?> base) {
                if (!(stack.m_41720_() instanceof ThermalSuit.Wearable piece)) return base;
                Section section = switch (slot) {
                    case LEGS -> Section.LEGS;
                    case FEET -> Section.BOOTS;
                    default -> Section.SHELL;
                };
                return MODELS.computeIfAbsent(location(piece.form(), section),
                    layer -> new HumanoidModel<>(Minecraft.m_91087_().m_167973_().m_171103_(layer)));
            }
    };

    private static LayerDefinition build(ThermalSuit.Form form, Section section) {
        var mesh = new MeshDefinition();
        var root = mesh.m_171576_();
        boolean cold = form == ThermalSuit.Form.CRYO;
        boolean pressure = form == ThermalSuit.Form.PRESSURE || form == ThermalSuit.Form.REFRACTORY;
        var headCubes = section == Section.SHELL ? helmet(cold) : cubes();
        if (pressure && section == Section.SHELL) {
            box(headCubes, ALLOY, -5.10f,-2.04f,-4.95f, 10.2f,1.25f,9.90f);
            box(headCubes, GRAPHITE, -4.34f,-7.08f,-5.62f, 8.68f,.50f,.38f);
            box(headCubes, ALLOY, -4.18f,-2.68f,-5.57f, 8.36f,.64f,.50f);
        }
        var head = part(root, "head", 0, 0, 0, headCubes);
        part(root, "hat", 0, 0, 0, cubes());
        var body = switch (section) {
            case SHELL -> torso(cold);
            case LEGS -> waist(cold);
            case BOOTS -> cubes();
        };
        if (pressure && section == Section.SHELL) {
            for (int i = 0; i < 4; i++)
                box(body, ALLOY, -4.76f,2.52f + i*1.52f,-3.32f, 9.52f,.53f,1.20f);
            box(body, TRIM, -3.34f,2.85f,3.48f, 6.68f,6.25f,1.04f);
            box(body, TELEMETRY, -1.30f,3.88f,4.51f, 2.60f,1.22f,.14f);
        }
        part(root, "body", 0, 0, 0, body);
        if (section == Section.SHELL) {
            boxBearing(head, cold);
            part(root, "right_arm", -5, 2, 0, arm(-1, cold));
            part(root, "left_arm", 5, 2, 0, arm(1, cold));
        } else {
            part(root, "right_arm", -5, 2, 0, cubes());
            part(root, "left_arm", 5, 2, 0, cubes());
        }
        for (int side : new int[]{-1,1}) {
            var leg = switch (section) {
                case SHELL -> cubes();
                case LEGS -> trousers(side, cold);
                case BOOTS -> boot(cold);
            };
            if (pressure && section == Section.BOOTS)
                box(leg, ALLOY, -2.86f,10.31f,-3.94f, 5.72f,1.14f,7.04f);
            part(root, side < 0 ? "right_leg" : "left_leg", side * 1.9f, 12, 0, leg);
        }
        return LayerDefinition.m_171565_(mesh, 256, 128);
    }

    private static CubeListBuilder helmet(boolean cold) {
        var c = cubes();
        box(c, GRAPHITE, -4.65f,-8.25f,-4.55f, 9.3f,8.45f,9.1f);
        box(c, SHELL, -4.9f,-7.9f,-4.65f, 9.8f,7.1f,9.25f);
        box(c, SHELL, -4.35f,-8.8f,-4.15f, 8.7f,1.02f,8.35f);
        box(c, TRIM, -4.45f,-7.25f,-5.05f, 8.9f,5.3f,1.15f);
        box(c, GLASS, -3.85f,-6.65f,-5.33f, 7.7f,4.15f,.64f);
        box(c, GLASS, -3.44f,-6.22f,-5.47f, 6.88f,3.38f,.17f);
        box(c, GRAPHITE, -3.8f,-1.95f,-5.10f, 7.6f,1.68f,1.74f);
        box(c, TELEMETRY, -1.82f,-1.42f,-5.32f, 3.64f,.79f,.26f);
        box(c, FLEX, -4.61f,-.79f,-4.45f, 9.22f,1.02f,8.83f);
        for (int side : new int[]{-1,1}) {
            float x = side < 0 ? -5.45f : 4.62f;
            box(c, GRAPHITE, x,-6.12f,-2.35f,.83f,3.72f,4.6f);
            box(c, cold ? FOAM : COPPER, x + (side < 0 ? -.24f : .77f),-5.51f,-1.73f,.32f,2.60f,3.3f);
            box(c, ALLOY, x,-5.68f,-4.11f,.90f,2.65f,1.19f);
        }
        if (cold) {
            box(c, FOAM, -4.93f,-2.05f,-4.79f, 9.86f,1.45f,9.51f);
            box(c, ALLOY, -3.32f,-1.82f,-5.58f, 6.64f,.79f,.61f);
            for (int i = 0; i < 3; i++) box(c, GRAPHITE, -2.46f+i*1.61f,-1.63f,-5.72f, 1.1f,.42f,.16f);
        } else {
            box(c, SHELL, -4.27f,-8.35f,-5.36f, 8.54f,.84f,1.42f);
            box(c, ALLOY, -3.72f,-7.66f,-5.71f, 7.44f,.39f,.63f);
            for (int i = 0; i < 3; i++) box(c, COPPER, 3.96f,-6.7f+i*.91f,-5.33f,.77f,.38f,.63f);
        }
        return c;
    }

    private static void boxBearing(PartDefinition head, boolean cold) {
        var sensor = cubes();
        box(sensor, GRAPHITE, -.76f,-.54f,-.78f, 1.52f,1.1f,1.55f);
        box(sensor, TELEMETRY, -.53f,-.36f,-1.02f, 1.06f,.74f,.25f);
        head.m_171599_("visor_sensor", sensor, PartPose.m_171423_(3.45f,-7.91f,-4.06f,-.18f,.12f,0));
        if (cold) {
            var whip = cubes();
            box(whip, ALLOY, -.33f,-2.3f,-.31f,.66f,2.37f,.62f);
            box(whip, TRIM, -.45f,-2.7f,-.43f,.90f,.46f,.86f);
            head.m_171599_("beacon", whip, PartPose.m_171423_(-3.58f,-8.05f,2.42f,-.1f,0,-.22f));
        }
    }

    private static CubeListBuilder torso(boolean cold) {
        var c = cubes();
        box(c, FLEX,-4.48f,.1f,-2.65f,8.96f,11.6f,5.3f);
        box(c, SHELL,-4.52f,.45f,-3.08f,9.04f,6.33f,5.95f);
        box(c, GRAPHITE,-3.83f,6.16f,-2.94f,7.66f,4.93f,5.87f);
        box(c, ALLOY,-3.05f,2.18f,-3.57f,6.1f,4.01f,.62f);
        box(c, TELEMETRY,-2.55f,2.8f,-3.75f,2.87f,1.17f,.24f);
        box(c, TRIM,1.15f,3.02f,-3.77f,1.44f,2.48f,.22f);
        for (int i=0;i<3;i++)
            box(c, cold ? FOAM : ALLOY,-3.6f,6.61f+i*1.29f,-3.27f,7.2f,.89f,.5f);
        if (cold) {
            box(c, FOAM,-4.64f,-.37f,-3.27f,9.28f,1.26f,6.76f);
            box(c, ALLOY,-3.64f,1.06f,-3.61f,7.28f,.58f,.52f);
            for (int side : new int[]{-1, 1}) {
                float x = side < 0 ? -4.1f : 2.75f;
                box(c, TRIM,x,2.68f,-3.72f,1.36f,6.29f,.59f);
            }
        } else {
            for (int i=0;i<5;i++) {
                box(c, COPPER,-3.53f+i*1.52f,6.85f,-3.73f,.67f,3.73f,.52f);
            }
        }
        box(c, GRAPHITE,-4.22f,.31f,2.08f,8.44f,10.51f,1.47f);
        box(c, TRIM,-3.65f,.47f,3.36f,7.30f,10.01f,1.14f);
        box(c, SHELL,-1.84f,.68f,4.23f,3.68f,9.2f,1.56f);
        for (int side : new int[]{-1,1}) {
            float x = side < 0 ? -4.19f : 1.59f;
            if (cold) {
                box(c, ALLOY,x,1.18f,4.06f,2.6f,8.55f,2.9f);
                box(c, SHELL,x+.31f,.59f,4.40f,1.98f,9.73f,2.25f);
                box(c, FOAM,x-.1f,3.04f,3.98f,2.80f,.85f,3.03f);
                box(c, FOAM,x-.1f,7.12f,3.98f,2.80f,.85f,3.03f);
            } else {
                box(c, GRAPHITE,x,.64f,4.04f,2.58f,8.8f,2.32f);
                for (int i=0;i<6;i++)
                    box(c, COPPER,x-.07f,1.12f+i*1.23f,5.82f,2.71f,.57f,.86f);
                box(c, TRIM,x,.55f,5.21f,2.58f,.52f,1.48f);
            }
            box(c, ALLOY,x+.36f,9.2f,4.25f,1.85f,2.38f,2.39f);
            box(c, GRAPHITE,x+.19f,10.73f,4.04f,2.22f,.91f,2.75f);
        }
        box(c, TELEMETRY,-.98f,2.12f,5.7f,1.96f,1.31f,.22f);
        return c;
    }

    private static CubeListBuilder arm(int side, boolean cold) {
        var c = cubes();
        float x = side < 0 ? -3.2f : -1.2f;
        box(c, FLEX,x,-1.97f,-2.31f,4.4f,11.95f,4.63f);
        box(c, SHELL,x-.43f,-2.68f,-2.67f,5.26f,3.79f,5.35f);
        box(c, TRIM,x-.23f,-1.93f,-2.95f,4.83f,1.02f,.43f);
        box(c, cold ? FOAM : ALLOY,x-.28f,3.35f,-2.57f,4.96f,2.42f,5.19f);
        box(c, SHELL,x-.49f,6.08f,-2.77f,5.4f,3.54f,5.56f);
        box(c, GRAPHITE,x-.12f,8.87f,-2.45f,4.65f,1.57f,4.92f);
        box(c, side == -1 ? TELEMETRY : FASTENER,x+.77f,6.49f,-2.99f,2.6f,1.65f,.34f);
        return c;
    }

    private static CubeListBuilder waist(boolean cold) {
        var c = cubes();
        box(c, GRAPHITE,-4.52f,9.95f,-2.52f,9.04f,2.59f,5.07f);
        box(c, cold ? FOAM : TRIM,-4.68f,10.26f,-2.72f,9.36f,1.23f,5.46f);
        box(c, FASTENER,-1.16f,10.14f,-3.14f,2.32f,1.56f,.48f);
        return c;
    }

    private static CubeListBuilder trousers(int side, boolean cold) {
        var c = cubes();
        box(c, FLEX,-2.24f,-.2f,-2.19f,4.48f,10.6f,4.39f);
        box(c, SHELL,-2.24f,.13f,-2.43f,4.48f,4.17f,4.48f);
        box(c, ALLOY,-1.77f,3.92f,-2.83f,3.54f,3.65f,1.04f);
        box(c, cold ? FOAM : TRIM,-1.31f,4.37f,-3.13f,2.62f,2.47f,.43f);
        box(c, GRAPHITE,side < 0 ? -2.70f : 1.93f,1.15f,-1.6f,.82f,4.45f,3.18f);
        box(c, SHELL,-1.89f,7.43f,-2.39f,3.78f,2.04f,4.53f);
        return c;
    }

    private static CubeListBuilder boot(boolean cold) {
        var c = cubes();
        box(c, GRAPHITE,-2.45f,7.07f,-2.43f,4.90f,4.74f,4.88f);
        box(c, cold ? FOAM : ALLOY,-2.55f,7.22f,-2.63f,5.10f,1.41f,5.24f);
        box(c, SHELL,-2.55f,9.04f,-3.14f,5.10f,2.62f,5.68f);
        box(c, TRIM,-2.38f,9.63f,-3.57f,4.76f,1.32f,.71f);
        box(c, FLEX,-2.62f,11.18f,-3.58f,5.24f,.85f,SOLE_LENGTH);
        for(int i=0;i<3;i++)
            box(c, ALLOY,-SOLE_WIDTH/2,11.55f,-2.88f+i*2.1f,SOLE_WIDTH,.65f,.7f);
        return c;
    }

    private static CubeListBuilder cubes() { return CubeListBuilder.m_171558_(); }

    private static PartDefinition part(PartDefinition root, String name, float x, float y, float z, CubeListBuilder c) {
        return root.m_171599_(name, c, PartPose.m_171419_(x, y, z));
    }

    private static void box(CubeListBuilder cubes, int material, float x, float y, float z,
                            float width, float height, float depth) {
        cubes.m_171514_((material % 5) * 48, (material / 5) * 36)
            .m_171481_(x, y, z, width, height, depth);
    }
}
