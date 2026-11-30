package gtibd.addon;

import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.registry.ModBlocks;
import earth.terrarium.adastra.common.registry.ModEntityTypes;
import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import earth.terrarium.adastra.common.items.armor.materials.SpaceSuitMaterial;
import earth.terrarium.adastra.common.utils.KeybindManager;
import earth.terrarium.botarium.common.energy.base.BotariumEnergyItem;
import earth.terrarium.botarium.common.energy.impl.SimpleEnergyContainer;
import earth.terrarium.botarium.common.energy.impl.WrappedItemEnergyContainer;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityDimensions;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.event.entity.EntityEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

import java.util.List;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class TierOneLaunch {
    static final int TOWER_HEIGHT = 9;
    static final int SERVICE_LEVEL = 5;
    private static final String NAMESPACE = "ad_astra";
    private static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, NAMESPACE);
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, NAMESPACE);
    private static final DeferredRegister<BlockEntityType<?>> BLOCK_ENTITIES =
        DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, NAMESPACE);
    static final RegistryObject<Block> FRAME = block("gregsingularity_launch_frame", () -> new Block(steel()));
    static final RegistryObject<Block> CONSOLE = block("gregsingularity_launch_console", () -> new Block(steel().m_60955_()));
    static final RegistryObject<Block> SUPPORT = block("gregsingularity_launch_support", Support::new);
    static final RegistryObject<Block> TOWER = block("gregsingularity_launch_tower", () -> new Block(steel().m_60955_()));
    static final RegistryObject<Block> SERVICE = block("gregsingularity_launch_service", Support::new);
    static final RegistryObject<BlockEntityType<SupportEntity>> SUPPORT_ENTITY =
        BLOCK_ENTITIES.register("gregsingularity_launch_support", () ->
            BlockEntityType.Builder.m_155273_(SupportEntity::new, SUPPORT.get(), SERVICE.get()).m_58966_(null));
    static final RegistryObject<Item> EVA_CHEST = ITEMS.register("gregsingularity_eva_chest", EvaChest::new);
    private static final String THRUSTING = "gregsingularity_eva_thrusting";

    private TierOneLaunch() {}

    static void register(IEventBus bus) {
        FlightNavigation.register();
        BLOCKS.register(bus);
        ITEMS.register(bus);
        BLOCK_ENTITIES.register(bus);
        bus.addListener(TierOneLaunch::fillTab);
    }

    private static void fillTab(BuildCreativeModeTabContentsEvent event) {
        if (!event.getTabKey().m_135782_().toString().equals("ad_astra:main")) return;
        event.accept(EVA_CHEST);
    }

    static boolean firstTier(Rocket rocket) {
        return rocket.m_6095_() == ModEntityTypes.TIER_1_ROCKET.get();
    }

    @SubscribeEvent
    public static void rocketSize(EntityEvent.Size event) {
        if (!(event.getEntity() instanceof Rocket rocket)) return;
        var frame = FieldworkSpace.airframe(rocket);
        if (frame != null) event.setNewSize(new EntityDimensions(frame.width(), frame.height(), true));
    }

    public static double seatHeight(double vanillaHeight, Rocket rocket) {
        var frame = FieldworkSpace.airframe(rocket);
        return frame == null ? vanillaHeight : frame.seatHeight();
    }

    private static BlockBehaviour.Properties steel() {
        return BlockBehaviour.Properties.m_284310_().m_60913_(4.0f, 8.0f).m_60918_(SoundType.f_56743_);
    }

    private static RegistryObject<Block> block(String name, java.util.function.Supplier<Block> factory) {
        var block = BLOCKS.register(name, factory);
        ITEMS.register(name, () -> new BlockItem(block.get(), new Item.Properties()));
        return block;
    }

    private static final class Support extends BaseEntityBlock {
        Support() { super(steel().m_60955_()); }

        @Override public BlockEntity m_142194_(BlockPos pos, BlockState state) { return new SupportEntity(pos, state); }
        @Override public RenderShape m_7514_(BlockState state) { return RenderShape.MODEL; }
    }

    public static final class SupportEntity extends BlockEntity {
        SupportEntity(BlockPos pos, BlockState state) { super(SUPPORT_ENTITY.get(), pos, state); }

        // Client interpolation uses the same synced countdown value that drives the rocket renderer.
        boolean isServiceArm() { return m_58900_().m_60713_(SERVICE.get()); }

        Direction outward(Level level) {
            if (isServiceArm()) return Direction.NORTH;
            for (var direction : Direction.Plane.HORIZONTAL) {
                var center = m_58899_().m_5484_(direction, 2);
                if (level.m_8055_(center).m_60713_(ModBlocks.LAUNCH_PAD.get())) return direction.m_122424_();
            }
            return Direction.SOUTH;
        }
    }

    static class EvaChest extends SpaceSuitItem implements BotariumEnergyItem<WrappedItemEnergyContainer> {
        static final int CAPACITY = 16000;
        private static final int BOOST_COST = 40;

        EvaChest() {
            this(new SpaceSuitMaterial(), 2000);
        }

        EvaChest(SpaceSuitMaterial material, long oxygenCapacity) {
            super(material, ArmorItem.Type.CHESTPLATE, oxygenCapacity, new Item.Properties());
        }

        @Override
        public WrappedItemEnergyContainer getEnergyStorage(ItemStack stack) {
            return new WrappedItemEnergyContainer(stack, new SimpleEnergyContainer(CAPACITY));
        }

        @Override
        public void m_6883_(ItemStack stack, Level level, Entity entity, int slot, boolean selected) {
            super.m_6883_(stack, level, entity, slot, selected);
            if (level.m_5776_() || !(entity instanceof ServerPlayer player)
                    || SpaceEquipment.suitChest(player) != stack) return;
            var data = stack.m_41784_();
            boolean thrust = false;
            if (!player.m_20159_() && !player.m_150110_().f_35935_ && !player.m_20096_()
                    && SpaceSuitItem.hasFullSet(player) && KeybindManager.suitFlightEnabled(player)
                    && KeybindManager.jumpDown(player)) {
                var battery = getEnergyStorage(stack);
                if (battery.getStoredEnergy() >= BOOST_COST) {
                    var velocity = player.m_20184_();
                    player.m_20334_(velocity.f_82479_, Math.min(0.52D, Math.max(-0.10D, velocity.f_82480_) + 0.12D),
                        velocity.f_82481_);
                    player.f_19812_ = true;
                    player.f_19864_ = true;
                    player.f_19789_ = 0.0f;
                    battery.internalExtract(BOOST_COST, false);
                    battery.update(stack);
                    thrust = true;
                }
            }
            if (thrust != data.m_128471_(THRUSTING)) data.m_128379_(THRUSTING, thrust);
        }

        static boolean thrusting(ItemStack stack) {
            var data = stack.m_41783_();
            return data != null && data.m_128471_(THRUSTING);
        }

        @Override
        public void m_7373_(ItemStack stack, Level level, List<Component> tooltip, TooltipFlag flag) {
            super.m_7373_(stack, level, tooltip, flag);
            tooltip.add(Component.m_237110_("message.gregsingularity.eva.energy", getEnergyStorage(stack).getStoredEnergy(), CAPACITY));
            tooltip.add(Component.m_237115_("message.gregsingularity.eva.controls"));
        }
    }
}
