package gtibd.addon;

import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.items.vehicles.RocketItem;
import earth.terrarium.botarium.common.fluid.FluidConstants;
import earth.terrarium.botarium.common.fluid.impl.WrappedItemFluidContainer;
import java.util.List;
import java.util.Map;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.MobCategory;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.material.Fluid;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.fml.loading.FMLEnvironment;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

@Mod(FieldworkSpace.MOD)
public final class FieldworkSpace {
    public static final String MOD = "gtibd_core";
    private static final DeferredRegister<EntityType<?>> ENTITIES = DeferredRegister.create(ForgeRegistries.ENTITY_TYPES, MOD);
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, "ad_astra");

    record Airframe(float width, float height, double seatHeight) {}

    private static final Airframe SURVEYOR_FRAME = new Airframe(4.4f, 14f, 8.35);
    private static final Airframe COURIER_FRAME = new Airframe(4.9f, 15.75f, 10.03);
    private static final Airframe FREIGHTER_FRAME = new Airframe(5.4f, 17.5f, 11.76);
    private static final Map<ResourceLocation, Airframe> AIRFRAMES = Map.of(
        new ResourceLocation("ad_astra", "tier_1_rocket"), new Airframe(2.6f, 8f, 4.58),
        new ResourceLocation("ad_astra", "tier_2_rocket"), new Airframe(3.0f, 9.5f, 5.99),
        new ResourceLocation("ad_astra", "tier_3_rocket"), new Airframe(3.45f, 11f, 6.79),
        new ResourceLocation("ad_astra", "tier_4_rocket"), new Airframe(3.9f, 12.5f, 7.94),
        id("surveyor"), SURVEYOR_FRAME, id("courier"), COURIER_FRAME, id("freighter"), FREIGHTER_FRAME);

    static Airframe airframe(Rocket rocket) {
        return airframe(rocket.m_6095_());
    }

    static Airframe airframe(EntityType<?> type) {
        var id = ForgeRegistries.ENTITY_TYPES.getKey(type);
        return id == null ? null : AIRFRAMES.get(id);
    }

    enum Ship {
        SURVEYOR("surveyor", 5, SURVEYOR_FRAME),
        COURIER("courier", 6, COURIER_FRAME),
        FREIGHTER("freighter", 7, FREIGHTER_FRAME);
        final String name;
        final int tier;
        final TagKey<Fluid> fuel;
        final RegistryObject<EntityType<Rocket>> entity;
        final RegistryObject<Item> item;
        Ship(String name, int tier, Airframe frame) {
            this.name = name;
            this.tier = tier;
            this.fuel = TagKey.m_203882_(Registries.f_256808_, id(name + "_fuel"));
            this.entity = ENTITIES.register(name, () -> EntityType.Builder.<Rocket>m_20704_(
                (type, level) -> new Rocket(type, level, new Rocket.RocketProperties(tier, rocketItem(), (float) frame.seatHeight(), fuel)),
                MobCategory.MISC).m_20719_().m_20702_(10).m_20699_(frame.width(), frame.height()).m_20712_(id(name).toString()));
            this.item = ITEMS.register("gregsingularity_" + name, () -> new RocketItem(entity::get, new Item.Properties().m_41487_(1)) {
                @Override public WrappedItemFluidContainer getFluidContainer(ItemStack stack) {
                    var tank = RocketFuel.tierTank(FluidConstants.fromMillibuckets(3000), fuel);
                    return new WrappedItemFluidContainer(stack, tank);
                }
            });
        }
        private Item rocketItem() { return item.get(); }
    }

    static List<String> rocketSearchAliases(int tier) {
        return List.of("rocket", "rockets", "ракета", "ракеты", "tier " + tier,
            "rocket " + tier, "ракета " + tier, "ракета tier " + tier);
    }

    static ResourceLocation rocketItemId(String path) {
        return new ResourceLocation("ad_astra", "gregsingularity_" + path);
    }

    static ResourceLocation id(String path) { return new ResourceLocation(MOD, path); }
    public FieldworkSpace() {
        Ship.values();
        IEventBus bus = FMLJavaModLoadingContext.get().getModEventBus();
        ENTITIES.register(bus);
        ITEMS.register(bus);
        TierOneLaunch.register(bus);
        Spaceport.register(bus);
        RawCoalLoot.register(bus);
        ThermalSuit.register(bus);
        SpaceEquipment.register(bus);
        FactoryToken.register(bus);
        if (net.minecraftforge.fml.ModList.get().isLoaded("pneumaticcraft")) gtibd.addon.compat.PneumaticPower.register(bus);
        bus.addListener(net.minecraftforge.eventbus.api.EventPriority.LOWEST, AstraIndustrial::hideCreative);
        bus.addListener(net.minecraftforge.eventbus.api.EventPriority.LOWEST, LogisticsContent::hideCreative);
        if (FMLEnvironment.dist == Dist.CLIENT) {
            WorldEntryEvents.install();
        }
    }

    public static boolean offworldHive(net.minecraft.world.level.ServerLevelAccessor world) {
        return isOffworld(world.m_6018_().m_46472_());
    }

    static boolean isOffworld(net.minecraft.resources.ResourceKey<net.minecraft.world.level.Level> dimension) {
        return !dimension.equals(net.minecraft.world.level.Level.f_46428_)
            && (dimension.m_135782_().m_135827_().equals("ad_astra")
                || earth.terrarium.adastra.common.planets.AdAstraData.planets().containsKey(dimension));
    }

    public static boolean offworldHiveTree(net.minecraft.world.level.levelgen.feature.treedecorators.TreeDecorator.Context tree) {
        return tree.m_226058_() instanceof net.minecraft.world.level.ServerLevelAccessor world && offworldHive(world);
    }
}
