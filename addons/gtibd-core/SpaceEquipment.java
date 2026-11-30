package gtibd.addon;

import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import earth.terrarium.adastra.common.tags.ModItemTags;
import earth.terrarium.botarium.common.fluid.FluidConstants;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.tags.TagKey;
import net.minecraft.world.SimpleMenuProvider;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.enchantment.EnchantmentHelper;
import net.minecraft.world.level.GameRules;
import net.minecraft.world.level.Level;
import net.minecraftforge.common.capabilities.Capability;
import net.minecraftforge.common.capabilities.CapabilityManager;
import net.minecraftforge.common.capabilities.CapabilityToken;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.common.capabilities.ICapabilityProvider;
import net.minecraftforge.common.capabilities.ICapabilitySerializable;
import net.minecraftforge.common.capabilities.RegisterCapabilitiesEvent;
import net.minecraftforge.common.extensions.IForgeMenuType;
import net.minecraftforge.common.util.LazyOptional;
import net.minecraftforge.event.AttachCapabilitiesEvent;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.living.LivingDropsEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fluids.FluidStack;
import net.minecraftforge.fluids.capability.IFluidHandler.FluidAction;
import net.minecraftforge.fluids.capability.templates.FluidHandlerItemStack;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkHooks;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;
import net.minecraftforge.items.ItemStackHandler;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class SpaceEquipment {
    private static final ResourceLocation ID = FieldworkSpace.id("space_equipment");
    private static final ResourceLocation OXYGEN = new ResourceLocation("gtceu", "oxygen");
    private static final ResourceLocation LEGACY_OXYGEN = new ResourceLocation("ad_astra", "oxygen");
    private static final String MIGRATED = "GregSingularityCylinderUpgrade";
    private static final String MIGRATED_SUIT = "GregSingularitySuitSlots";
    private static final String PROTOCOL = "2";
    static final EquipmentSlot[] SUIT_SLOTS = {
        EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET
    };
    private static final Capability<Bottles> CAPABILITY = CapabilityManager.get(new CapabilityToken<>() {});
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, "ad_astra");
    private static final DeferredRegister<MenuType<?>> MENUS = DeferredRegister.create(ForgeRegistries.MENU_TYPES, FieldworkSpace.MOD);
    static final RegistryObject<Item> STEEL = ITEMS.register("gregsingularity_oxygen_cylinder", () -> new Cylinder(3000));
    static final RegistryObject<Item> TITANIUM = ITEMS.register("gregsingularity_reinforced_oxygen_cylinder", () -> new Cylinder(6000));
    private static final int[] ADVANCED_CAPACITY = {9000, 12000, 16000, 24000, 32000};
    static final RegistryObject<MenuType<SpaceEquipmentMenu>> MENU = MENUS.register("space_equipment",
        () -> IForgeMenuType.create((id, inv, extra) -> new SpaceEquipmentMenu(id, inv)));
    private static final net.minecraftforge.network.simple.SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
        ID, () -> PROTOCOL, PROTOCOL::equals, PROTOCOL::equals);
    private static volatile Air clientAir = new Air(0, 0);

    private SpaceEquipment() {}

    static void register(IEventBus bus) {
        for (int i = 0; i < ADVANCED_CAPACITY.length; i++) {
            int capacity = ADVANCED_CAPACITY[i];
            ITEMS.register("gregsingularity_oxygen_cylinder_tier_" + (i + 3), () -> new Cylinder(capacity));
        }
        ITEMS.register(bus);
        MENUS.register(bus);
        bus.addListener(SpaceEquipment::registerCapability);
        bus.addListener(SpaceEquipment::addCreativeItems);
        CHANNEL.messageBuilder(Open.class, 0, NetworkDirection.PLAY_TO_SERVER)
            .encoder((packet, buf) -> {}).decoder(buf -> new Open())
            .consumerMainThread((packet, ctx) -> {
                var player = ctx.get().getSender();
                if (player != null && player.m_6084_() && !player.m_5833_() && player.f_36096_ == player.f_36095_)
                    NetworkHooks.openScreen(player, new SimpleMenuProvider((id, inv, who) -> new SpaceEquipmentMenu(id, inv), tr("title")));
                ctx.get().setPacketHandled(true);
            }).add();
        CHANNEL.messageBuilder(Air.class, 1, NetworkDirection.PLAY_TO_CLIENT)
            .encoder((packet, buf) -> { buf.m_130130_(packet.amount()); buf.m_130130_(packet.capacity()); })
            .decoder(buf -> new Air(buf.m_130242_(), buf.m_130242_()))
            .consumerMainThread((packet, ctx) -> {
                clientAir = packet;
                ctx.get().setPacketHandled(true);
            }).add();
        CHANNEL.messageBuilder(SuitLook.class, 2, NetworkDirection.PLAY_TO_CLIENT)
            .encoder((packet, buf) -> {
                buf.m_130130_(packet.entityId());
                packet.pieces().forEach(buf::m_130055_);
            })
            .decoder(buf -> {
                int entityId = buf.m_130242_();
                var pieces = new ArrayList<ItemStack>(SUIT_SLOTS.length);
                for (int i = 0; i < SUIT_SLOTS.length; i++) pieces.add(buf.m_130267_());
                return new SuitLook(entityId, pieces);
            })
            .consumerMainThread((packet, ctx) -> {
                DistExecutor.unsafeRunWhenOn(Dist.CLIENT,
                    () -> () -> SpaceEquipmentClient.syncSuit(packet.entityId(), packet.pieces()));
                ctx.get().setPacketHandled(true);
            }).add();
    }

    private static void registerCapability(RegisterCapabilitiesEvent event) { event.register(Bottles.class); }

    private static void addCreativeItems(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey().m_135782_().toString().equals("ad_astra:main")) {
            ITEMS.getEntries().forEach(event::accept);
        }
    }

    static void clearClientAir() { clientAir = new Air(0, 0); }

    public static Component suitHint() { return tr("suit_hint"); }

    static void requestOpen() { CHANNEL.sendToServer(new Open()); }

    static Component tr(String key, Object... args) { return Component.m_237110_("gui.gregsingularity.equipment." + key, args); }

    static Bottles bottles(Player player) { return player.getCapability(CAPABILITY).orElseThrow(IllegalStateException::new); }

    @SubscribeEvent public static void attach(AttachCapabilitiesEvent<Entity> event) {
        if (!(event.getObject() instanceof Player player)) return;
        var bottles = new Bottles(player);
        event.addCapability(ID, bottles);
    }

    @SubscribeEvent public static void login(PlayerEvent.PlayerLoggedInEvent event) {
        if (event.getEntity() instanceof ServerPlayer player) {
            var bottles = bottles(player);
            migrateChest(player, bottles);
            migrateSuit(player, bottles.suit);
            syncEquipment(player);
        }
    }

    @SubscribeEvent public static void respawn(PlayerEvent.PlayerRespawnEvent event) { syncEquipment(event.getEntity()); }

    @SubscribeEvent public static void changedDimension(PlayerEvent.PlayerChangedDimensionEvent event) { syncEquipment(event.getEntity()); }

    @SubscribeEvent public static void track(PlayerEvent.StartTracking event) {
        if (event.getEntity() instanceof ServerPlayer viewer && event.getTarget() instanceof ServerPlayer target)
            CHANNEL.send(PacketDistributor.PLAYER.with(() -> viewer), bottles(target).suit.look());
    }

    @SubscribeEvent public static void tick(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END || !(event.player instanceof ServerPlayer player) || !player.m_6084_()) return;
        var stock = bottles(player).suit;
        var chest = stock.getStackInSlot(1);
        if (chest.m_41720_() instanceof SpaceSuitItem suit)
            suit.m_6883_(chest, player.m_9236_(), player, 38, false);
        if (player.f_19797_ % 4 == 0 && !ItemStack.m_41728_(chest, stock.lastChest)) stock.sync();
    }

    private static void syncEquipment(Player player) {
        var stock = bottles(player);
        stock.sync();
        stock.suit.sync();
    }

    @SubscribeEvent public static void clone(PlayerEvent.Clone event) {
        if (event.isWasDeath() && !keepEquipment(event.getEntity())) return;
        var old = event.getOriginal();
        old.reviveCaps();
        try { old.getCapability(CAPABILITY).ifPresent(stock -> bottles(event.getEntity()).deserializeNBT(stock.serializeNBT())); }
        finally { old.invalidateCaps(); }
    }

    @SubscribeEvent(priority = EventPriority.LOWEST) public static void drop(LivingDropsEvent event) {
        if (!(event.getEntity() instanceof ServerPlayer player) || keepEquipment(player)) return;
        var bottles = bottles(player);
        addDrops(event, player, bottles);
        addDrops(event, player, bottles.suit);
    }

    private static void addDrops(LivingDropsEvent event, ServerPlayer player, ItemStackHandler equipment) {
        for (int i = 0; i < equipment.getSlots(); i++) {
            var stack = equipment.getStackInSlot(i);
            if (stack.m_41619_()) continue;
            if (!EnchantmentHelper.m_44924_(stack)) {
                var drop = new ItemEntity(player.m_9236_(), player.m_20185_(), player.m_20186_(), player.m_20189_(), stack);
                drop.m_32060_();
                event.getDrops().add(drop);
            }
            equipment.setStackInSlot(i, ItemStack.f_41583_);
        }
    }

    private static boolean keepEquipment(Player player) { return player.m_9236_().m_46469_().m_46207_(GameRules.f_46133_); }

    private static void migrateSuit(ServerPlayer player, SuitSlots suit) {
        var forge = player.getPersistentData();
        var persistent = forge.m_128469_(Player.PERSISTED_NBT_TAG);
        if (persistent.m_128471_(MIGRATED_SUIT)) return;
        for (int i = 0; i < SUIT_SLOTS.length; i++) {
            var slot = SUIT_SLOTS[i];
            var worn = player.m_6844_(slot);
            if (!suit.getStackInSlot(i).m_41619_() || !suit.isItemValid(i, worn)) continue;
            player.m_8061_(slot, ItemStack.f_41583_);
            suit.setStackInSlot(i, worn);
        }
        persistent.m_128379_(MIGRATED_SUIT, true);
        forge.m_128365_(Player.PERSISTED_NBT_TAG, persistent);
    }

    public static ItemStack suitStack(LivingEntity wearer, EquipmentSlot slot) {
        int index = switch (slot) {
            case HEAD -> 0;
            case CHEST -> 1;
            case LEGS -> 2;
            case FEET -> 3;
            default -> -1;
        };
        if (index >= 0 && wearer instanceof Player player) {
            var stock = player.getCapability(CAPABILITY).resolve();
            if (stock.isPresent()) {
                var outer = stock.get().suit.getStackInSlot(index);
                if (!outer.m_41619_()) return outer;
            }
        }
        return wearer.m_6844_(slot);
    }

    public static ItemStack suitChest(LivingEntity wearer) {
        return suitStack(wearer, EquipmentSlot.CHEST);
    }

    public static boolean hasTaggedSet(Player player, TagKey<Item> tag) {
        boolean spaceLayer = true, armorLayer = true;
        for (var slot : SUIT_SLOTS) {
            spaceLayer &= suitStack(player, slot).m_204117_(tag);
            armorLayer &= player.m_6844_(slot).m_204117_(tag);
        }
        return spaceLayer || armorLayer;
    }

    private static void migrateChest(ServerPlayer player, Bottles bottles) {
        var forge = player.getPersistentData();
        var persistent = forge.m_128469_(Player.PERSISTED_NBT_TAG);
        if (persistent.m_128471_(MIGRATED)) return;
        var worn = player.m_6844_(EquipmentSlot.CHEST);
        if (worn.m_41720_() instanceof SpaceSuitItem suit) {
            var contents = suit.getFluidContainer(worn);
            var stock = contents.getFirstFluid();
            var oxygen = ForgeRegistries.FLUIDS.getValue(OXYGEN);
            var id = ForgeRegistries.FLUIDS.getKey(stock.getFluid());
            long amount = FluidConstants.toMillibuckets(stock.getFluidAmount());
            if (oxygen != null && (LEGACY_OXYGEN.equals(id) || OXYGEN.equals(id)) && amount > 0) {
                for (int slot = 0; slot < bottles.getSlots() && amount > 0; slot++) {
                    if (!bottles.getStackInSlot(slot).m_41619_()) continue;
                    var cylinder = new ItemStack(STEEL.get());
                    var handler = cylinder.getCapability(ForgeCapabilities.FLUID_HANDLER_ITEM).orElseThrow(IllegalStateException::new);
                    int added = handler.fill(new FluidStack(oxygen, (int) Math.min(amount, capacity(cylinder))), FluidAction.EXECUTE);
                    if (added == 0) break;
                    contents.extractFluid(stock.copyWithAmount(FluidConstants.fromMillibuckets(added)), false);
                    contents.update(worn);
                    bottles.setStackInSlot(slot, cylinder);
                    amount -= added;
                }
            }
        }
        persistent.m_128379_(MIGRATED, true);
        forge.m_128365_(Player.PERSISTED_NBT_TAG, persistent);
    }

    // Called from Ad Astra's original oxygen checks so it still controls breathability and temperature.
    public static long oxygenAmount(Player player) {
        return FluidConstants.fromMillibuckets(air(player).amount());
    }

    public static boolean hasOxygen(Player player) { return air(player).amount() > 0; }

    public static long overlayCapacity() { return FluidConstants.fromMillibuckets(Math.max(1, clientAir.capacity())); }

    static Air air(Player player) {
        if (player.m_9236_().m_5776_()) return clientAir;
        return player.getCapability(CAPABILITY).map(Bottles::air).orElseGet(() -> new Air(0, 0));
    }

    public static void consume(SpaceSuitItem suit, ItemStack worn, long amount, Entity entity) {
        if (!(entity instanceof ServerPlayer player)) {
            suit.consumeOxygen(worn, amount);
            return;
        }
        if (!SpaceSuitItem.hasFullSet(player) || amount <= 0) return;
        var bottles = bottles(player);
        int remaining = (int) Math.min(amount, Integer.MAX_VALUE);
        for (int slot = 0; slot < bottles.getSlots() && remaining > 0; slot++) {
            var stack = bottles.getStackInSlot(slot);
            var capability = stack.getCapability(ForgeCapabilities.FLUID_HANDLER_ITEM).resolve();
            if (capability.isEmpty()) continue;
            remaining -= capability.get().drain(remaining, FluidAction.EXECUTE).getAmount();
        }
        if (remaining < amount) bottles.sync();
    }

    static int capacity(ItemStack stack) { return stack.m_41720_() instanceof Cylinder cylinder ? cylinder.capacity : 0; }

    static int amount(ItemStack stack) {
        if (capacity(stack) == 0 || !stack.m_41782_()) return 0;
        var fluid = FluidStack.loadFluidStackFromNBT(stack.m_41783_().m_128469_(FluidHandlerItemStack.FLUID_NBT_KEY));
        return breathable(fluid) ? Math.min(capacity(stack), fluid.getAmount()) : 0;
    }

    private static boolean breathable(FluidStack stack) {
        return !stack.isEmpty() && OXYGEN.equals(ForgeRegistries.FLUIDS.getKey(stack.getFluid()));
    }

    record Air(int amount, int capacity) {}
    private record Open() {}
    private record SuitLook(int entityId, List<ItemStack> pieces) {}

    static final class Bottles extends ItemStackHandler implements ICapabilitySerializable<CompoundTag> {
        private final Player owner;
        private final LazyOptional<Bottles> optional = LazyOptional.of(() -> this);
        final SuitSlots suit;

        Bottles(Player owner) { super(2); this.owner = owner; this.suit = new SuitSlots(owner); }

        @Override public boolean isItemValid(int slot, ItemStack stack) { return capacity(stack) > 0; }
        @Override public int getSlotLimit(int slot) { return 1; }
        @Override protected void onContentsChanged(int slot) { sync(); }

        Air air() {
            return new Air(amount(getStackInSlot(0)) + amount(getStackInSlot(1)),
                capacity(getStackInSlot(0)) + capacity(getStackInSlot(1)));
        }

        void sync() {
            if (owner instanceof ServerPlayer player && player.f_8906_ != null)
                CHANNEL.send(PacketDistributor.PLAYER.with(() -> player), air());
        }

        @Override public CompoundTag serializeNBT() {
            var tag = super.serializeNBT();
            tag.m_128365_("Suit", suit.serializeNBT());
            return tag;
        }

        @Override public void deserializeNBT(CompoundTag tag) {
            super.deserializeNBT(tag);
            if (tag.m_128425_("Suit", 10)) suit.deserializeNBT(tag.m_128469_("Suit"));
        }

        @Override public <T> LazyOptional<T> getCapability(Capability<T> capability, net.minecraft.core.Direction side) {
            return CAPABILITY.orEmpty(capability, optional);
        }
    }

    static final class SuitSlots extends ItemStackHandler {
        private final Player owner;
        private ItemStack lastChest = ItemStack.f_41583_;

        SuitSlots(Player owner) { super(SUIT_SLOTS.length); this.owner = owner; }

        @Override public int getSlotLimit(int slot) { return 1; }

        @Override public boolean isItemValid(int slot, ItemStack stack) {
            return stack.m_41720_() instanceof ArmorItem piece
                && piece.m_40402_() == SUIT_SLOTS[slot]
                && (piece instanceof SpaceSuitItem || stack.m_204117_(ModItemTags.SPACE_SUITS));
        }

        @Override protected void onContentsChanged(int slot) { sync(); }

        SuitLook look() {
            var pieces = new ArrayList<ItemStack>(getSlots());
            for (int i = 0; i < getSlots(); i++) pieces.add(getStackInSlot(i).m_41777_());
            return new SuitLook(owner.m_19879_(), pieces);
        }

        void sync() {
            if (owner instanceof ServerPlayer player && player.f_8906_ != null) {
                var packet = look();
                lastChest = packet.pieces().get(1);
                CHANNEL.send(PacketDistributor.TRACKING_ENTITY_AND_SELF.with(() -> player), packet);
            }
        }
    }

    static final class Cylinder extends Item {
        final int capacity;

        Cylinder(int capacity) { super(new Item.Properties().m_41487_(1)); this.capacity = capacity; }

        @Override public ICapabilityProvider initCapabilities(ItemStack stack, CompoundTag tag) {
            return new FluidHandlerItemStack(stack, capacity) {
                @Override public boolean canFillFluidType(FluidStack fluid) { return breathable(fluid); }
                @Override public boolean canDrainFluidType(FluidStack fluid) { return breathable(fluid); }
            };
        }

        @Override public void m_7373_(ItemStack stack, Level level, List<Component> lines, TooltipFlag flags) {
            lines.add(tr("pressure", amount(stack), capacity));
            lines.add(tr("cylinder_hint"));
        }

        @Override public boolean m_142522_(ItemStack stack) { return true; }
        @Override public int m_142158_(ItemStack stack) { return Math.round(13f * amount(stack) / capacity); }
        @Override public int m_142159_(ItemStack stack) { return 0x61C7B3; }
    }
}
