package gtibd.addon;

import earth.terrarium.adastra.common.config.AdAstraConfig;
import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.items.vehicles.RocketItem;
import earth.terrarium.botarium.common.fluid.FluidConstants;
import earth.terrarium.botarium.common.fluid.base.FluidHolder;
import gtibd.addon.compat.feedback.Sounds;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.game.ClientboundBlockEntityDataPacket;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.context.BlockPlaceContext;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.BaseEntityBlock;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.HorizontalDirectionalBlock;
import net.minecraft.world.level.block.RenderShape;
import net.minecraft.world.level.block.SoundType;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.StateDefinition;
import net.minecraft.world.level.block.state.properties.DirectionProperty;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.BlockHitResult;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.world.phys.shapes.Shapes;
import net.minecraft.world.phys.shapes.VoxelShape;
import net.minecraftforge.common.capabilities.Capability;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.common.util.LazyOptional;
import net.minecraftforge.items.IItemHandler;
import net.minecraftforge.items.wrapper.InvWrapper;
import net.minecraftforge.items.wrapper.RangedWrapper;
import earth.terrarium.botarium.common.menu.MenuHooks;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class Spaceport {
    static final int MINIMUM_ASCENT = 12;
    static final int LOCK_TICKS = 68;
    static final int TOWER_RELEASE_TICKS = 80;
    // Countdown tick at which the engines light, matching the exhaust ramp in RocketExhaust.
    private static final int IGNITION_TICKS = 38;
    static final float TOWER_TILT = 38;
    static final float TOWER_PIVOT_Y = .72f;
    private static final double TOWER_SLOPE = Math.tan(Math.toRadians(TOWER_TILT));
    static final double DECK_Y = 6 / 16d;
    static final double PLINTH_Y = 4 / 16d;
    static final DirectionProperty FACING = HorizontalDirectionalBlock.f_54117_;
    static final Layout[] LAYOUTS = {
        new Layout(1, 3, 7, 9,  7.18, 2, 1),
        new Layout(2, 5, 9, 11, 8.33, 3, 1),
        new Layout(3, 5, 9, 13, 9.60, 3, 1),
        new Layout(4, 5, 11, 15, 10.93, 4, 2),
        new Layout(5, 7, 11, 16, 11.93, 4, 2),
        new Layout(6, 7, 13, 18, 13.70, 5, 2),
        new Layout(7, 7, 13, 20, 15.53, 5, 2)
    };
    private static final String SPACEPORTS = "GregSingularitySpaceports";
    private static final String FUEL_TYPE = "GSLaunchFuelType";
    private static final String FUEL_AMOUNT = "GSLaunchFuelAmount";
    private static final String LAST_NOTICE = "GSLaunchNotice";
    private static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS, "ad_astra");
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, "ad_astra");
    private static final DeferredRegister<BlockEntityType<?>> TILES =
        DeferredRegister.create(ForgeRegistries.BLOCK_ENTITY_TYPES, "ad_astra");
    private static final Map<Layout, RegistryObject<Pad>> PADS = new LinkedHashMap<>();
    private static final Map<Layout, RegistryObject<Item>> PAD_ITEMS = new LinkedHashMap<>();
    private static final RegistryObject<Block> APRON = BLOCKS.register("gregsingularity_spaceport_apron",
        () -> new Cell(Kind.APRON));
    private static final RegistryObject<Block> TABLE = BLOCKS.register("gregsingularity_spaceport_table",
        () -> new Cell(Kind.TABLE));
    private static final RegistryObject<Block> MAST = BLOCKS.register("gregsingularity_spaceport_mast",
        () -> new Cell(Kind.MAST));
    private static final RegistryObject<Block> PULT = BLOCKS.register("gregsingularity_spaceport_terminal",
        () -> new Cell(Kind.TERMINAL));
    static final RegistryObject<Block> BEACON = BLOCKS.register("gregsingularity_navigation_beacon", Beacon::new);
    static final RegistryObject<Item> BEACON_ITEM = ITEMS.register("gregsingularity_navigation_beacon",
        () -> new BlockItem(BEACON.get(), new Item.Properties()));

    static final RegistryObject<BlockEntityType<PadTile>> TILE = TILES.register("gregsingularity_spaceport",
        () -> BlockEntityType.Builder.m_155273_(PadTile::new,
            PADS.values().stream().map(RegistryObject::get).toArray(Block[]::new)).m_58966_(null));

    static {
        for (Layout layout : LAYOUTS) {
            String name = "gregsingularity_launch_pad_tier_" + layout.tier();
            var block = BLOCKS.register(name, () -> new Pad(layout));
            PADS.put(layout, block);
            PAD_ITEMS.put(layout, ITEMS.register(name, () -> new BlockItem(block.get(), new Item.Properties())));
        }
    }

    private Spaceport() {}

    static void register(IEventBus bus) {
        BLOCKS.register(bus);
        ITEMS.register(bus);
        TILES.register(bus);
        bus.addListener(Spaceport::fillCreativeTab);
    }

    private static void fillCreativeTab(BuildCreativeModeTabContentsEvent event) {
        if (!event.getTabKey().m_135782_().toString().equals("ad_astra:main")) return;
        PAD_ITEMS.values().forEach(event::accept);
        event.accept(BEACON_ITEM);
    }

    private static BlockBehaviour.Properties structureProperties() {
        return BlockBehaviour.Properties.m_284310_().m_60913_(4, 8).m_60918_(SoundType.f_56743_).m_60955_();
    }

    record Layout(int tier, int deck, int footprint, int tower, double arm, int towerBack, int towerWidth) {
        int half() { return footprint / 2; }
        int towers() { return tier >= 4 ? 2 : 1; }
        float towerCenterX() { return (towerWidth - 1) * .5f; }
        float towerSide() { return towerWidth == 1 ? .555f : 1f; }

        Kind cell(int x, int y, int z) {
            if (y == 0) {
                if (x == 0 && z == 0) return null;
                if (Math.abs(x) > half() || Math.abs(z) > half()) return null;
                if (x == half() - 1 && z == half() - 1) return Kind.TERMINAL;
                if (z == -towerBack && x >= 0 && x < towerWidth
                        || towers() == 2 && z == towerBack && x <= 0 && x > -towerWidth) return Kind.MAST;
                return Math.abs(x) <= deck / 2 && Math.abs(z) <= deck / 2 ? Kind.TABLE : Kind.APRON;
            }
            if (y > 0 && y < tower && x >= 0 && x < towerWidth && z == -towerBack) return Kind.MAST;
            if (y == 1 && x == half() - 1 && z == half() - 1) return Kind.TERMINAL;
            return null;
        }

        List<Part> parts(BlockPos center, Direction front) {
            List<Part> result = new ArrayList<>(footprint * footprint + tower * towerWidth);
            for (int x = -half(); x <= half(); x++) {
                for (int z = -half(); z <= half(); z++) {
                    if (x == 0 && z == 0) continue;
                    result.add(new Part(relative(center, front, x, 0, z), cell(x, 0, z)));
                }
            }
            for (int y = 1; y < tower; y++) {
                for (int x = 0; x < towerWidth; x++) {
                    result.add(new Part(relative(center, front, x, y, -towerBack), Kind.MAST));
                }
            }
            result.add(new Part(relative(center, front, half() - 1, 1, half() - 1), Kind.TERMINAL));
            return result;
        }
    }

    private record Part(BlockPos pos, Kind kind) {}

    private enum Kind {
        APRON, TABLE, MAST, TERMINAL;

        Block block() {
            return switch (this) {
                case APRON -> Spaceport.APRON.get();
                case TABLE -> Spaceport.TABLE.get();
                case MAST -> Spaceport.MAST.get();
                case TERMINAL -> Spaceport.PULT.get();
            };
        }
    }

    static BlockPos relative(BlockPos center, Direction front, int x, int y, int z) {
        return center.m_7918_(x * front.m_122431_() + z * front.m_122429_(), y,
            -x * front.m_122429_() + z * front.m_122431_());
    }

    private static boolean clearCell(Level level, BlockPos pos, Player builder) {
        return !level.m_151570_(pos) && level.m_46805_(pos) && level.m_6857_().m_61937_(pos)
            && (builder == null || level.m_7966_(builder, pos))
            && level.m_8055_(pos).m_247087_() && level.m_6425_(pos).m_76178_();
    }

    private static boolean canDeploy(Level level, BlockPos pos, Layout layout, Direction front, Player builder) {
        if (pos.m_123342_() + layout.tower() >= level.m_151558_()) return false;
        for (Part part : layout.parts(pos, front)) {
            if (!clearCell(level, part.pos(), builder)) return false;
        }
        return clearTowerMotion(level, pos, layout, front);
    }

    private static boolean clearTowerMotion(Level level, BlockPos at, Layout layout, Direction front) {
        double reach = layout.tower() - TOWER_PIVOT_Y + .44;
        for (int side = 0; side < layout.towers(); side++) {
            Direction inward = side == 0 ? front : front.m_122424_();
            for (int y = 1; y <= layout.tower(); y++) {
                // At each height the sweep is bounded by the tilt and by the length of the truss.
                double high = y + 1 - TOWER_PIVOT_Y;
                double low = Math.max(0, y - TOWER_PIVOT_Y - .35);
                int travel = (int) Math.ceil(Math.min(high * TOWER_SLOPE,
                    Math.sqrt(Math.max(0, reach * reach - low * low))) + .38);
                for (int z = -layout.towerBack(); z >= -layout.towerBack() - travel; z--) {
                    for (int x = -1; x <= layout.towerWidth(); x++) {
                        BlockPos cell = relative(at, inward, x, y, z);
                        if (!level.m_46805_(cell) || level.m_151570_(cell)) return false;
                        BlockState state = level.m_8055_(cell);
                        if (side == 0 && z == -layout.towerBack() && x >= 0 && x < layout.towerWidth()
                                && y < layout.tower() && state.m_60713_(MAST.get())) continue;
                        if (!state.m_247087_() || !level.m_6425_(cell).m_76178_()) return false;
                    }
                }
            }
        }
        return true;
    }

    private static BlockPos owner(Level level, BlockPos pos) {
        BlockState state = level.m_8055_(pos);
        if (state.m_60734_() instanceof Pad) return pos;
        if (!(state.m_60734_() instanceof Cell cell)) return null;
        return findOwner(level, pos, cell.kind);
    }

    private static BlockPos findOwner(Level level, BlockPos pos, Kind kind) {
        if (kind == Kind.MAST) {
            for (Direction front : Direction.Plane.HORIZONTAL) {
                for (int back = 2; back <= 5; back++) for (int side = 0; side < 2; side++) {
                    BlockPos column = relative(pos, front, -side, 0, back);
                    if (!level.m_46805_(column)) continue;
                    for (int y = 0; y < 20; y++) {
                        BlockPos candidate = column.m_7918_(0, -y, 0);
                        if (owns(level, candidate, pos, kind)) return candidate;
                    }
                }
            }
            return null;
        }
        int layers = kind == Kind.TERMINAL ? 2 : 1;
        for (int y = 0; y < layers; y++) {
            for (int x = -6; x <= 6; x++) for (int z = -6; z <= 6; z++) {
                BlockPos candidate = pos.m_7918_(x, -y, z);
                if (owns(level, candidate, pos, kind)) return candidate;
            }
        }
        return null;
    }

    private static boolean owns(Level level, BlockPos candidate, BlockPos part, Kind kind) {
        if (!level.m_46805_(candidate) || level.m_151570_(candidate)) return false;
        BlockState state = level.m_8055_(candidate);
        if (!(state.m_60734_() instanceof Pad pad)) return false;
        Direction front = state.m_61143_(FACING);
        int dx = part.m_123341_() - candidate.m_123341_(), dz = part.m_123343_() - candidate.m_123343_();
        return pad.layout.cell(dx * front.m_122431_() - dz * front.m_122429_(),
            part.m_123342_() - candidate.m_123342_(),
            dx * front.m_122429_() + dz * front.m_122431_()) == kind;
    }

    private static Component message(String key, Object... args) {
        return Component.m_237110_("message.gregsingularity.spaceport." + key, args);
    }

    private static InteractionResult usePad(Level level, BlockPos pos, Player player, InteractionHand hand) {
        ItemStack stack = player.m_21120_(hand);
        if (namedTag(stack)) {
            var center = owner(level, pos);
            if (center != null && level.m_8055_(center).m_60734_() instanceof Pad pad) {
                if (player instanceof ServerPlayer pilot) rememberNamed(pilot, center, pad.layout.tier(), stack);
                return InteractionResult.m_19078_(level.m_5776_());
            }
        }
        if (!stack.m_41619_()) return InteractionResult.PASS;
        if (!player.m_6144_() || player.m_20202_() != null) return InteractionResult.PASS;
        BlockPos center = owner(level, pos);
        if (center == null) return InteractionResult.PASS;
        var pad = (Pad) level.m_8055_(center).m_60734_();
        var deck = new AABB(center).m_82377_(0, 1, 0);
        Rocket ship = level.m_6443_(Rocket.class, deck, rocket -> rocket.tier() >= 5 && matchingPad(rocket) == pad)
            .stream().findFirst().orElse(null);
        if (ship != null) {
            if (player instanceof ServerPlayer pilot) MenuHooks.openMenu(pilot, ship);
            return InteractionResult.m_19078_(level.m_5776_());
        }
        return InteractionResult.PASS;
    }

    private static boolean namedTag(ItemStack stack) {
        return stack.m_41788_() && stack.m_150930_(ForgeRegistries.ITEMS.getValue(new ResourceLocation("minecraft", "name_tag")));
    }

    private static void rememberNamed(ServerPlayer player, BlockPos pos, int tier, ItemStack tag) {
        FlightNavigation.remember(player, pos, tier, tag.m_41786_().getString());
        player.m_5661_(message("marker_saved", pos.m_123341_(), pos.m_123343_()), true);
    }

    private static final class Beacon extends Block {
        Beacon() { super(structureProperties().m_60953_(state -> 7).m_60910_()); }

        @Override public InteractionResult m_6227_(BlockState state, Level level, BlockPos pos, Player player,
                                                   InteractionHand hand, BlockHitResult hit) {
            var stack = player.m_21120_(hand);
            if (!stack.m_41619_() && !namedTag(stack)) return InteractionResult.PASS;
            if (player instanceof ServerPlayer pilot) {
                if (namedTag(stack)) rememberNamed(pilot, pos, 0, stack);
                else {
                    FlightNavigation.remember(pilot, pos, 0);
                    pilot.m_5661_(message("marker_saved", pos.m_123341_(), pos.m_123343_()), true);
                }
            }
            return InteractionResult.m_19078_(level.m_5776_());
        }
    }

    static String roman(int tier) {
        return switch (tier) {
            case 1 -> "I";
            case 2 -> "II";
            case 3 -> "III";
            case 4 -> "IV";
            case 5 -> "V";
            case 6 -> "VI";
            case 7 -> "VII";
            default -> Integer.toString(tier);
        };
    }

    public static boolean usesSpaceportItem(RocketItem item) {
        return FieldworkSpace.airframe(item.type()) != null;
    }

    public static InteractionResult placeRocket(RocketItem item, UseOnContext context) {
        Level level = context.m_43725_();
        Player player = context.m_43723_();
        BlockPos center = owner(level, context.m_8083_());
        if (center == null) {
            if (level.m_8055_(context.m_8083_()).m_204336_(earth.terrarium.adastra.common.tags.ModBlockTags.LAUNCH_PADS)) {
                if (!level.m_5776_() && player != null) player.m_5661_(message("required"), true);
                return InteractionResult.FAIL;
            }
            return InteractionResult.PASS;
        }
        if (level.m_5776_()) return InteractionResult.SUCCESS;
        if (player != null && !level.m_7966_(player, center)) return InteractionResult.FAIL;
        if (!(item.type().m_20615_(level) instanceof Rocket rocket)) return InteractionResult.FAIL;
        BlockState state = level.m_8055_(center);
        Pad pad = (Pad) state.m_60734_();
        if (pad.layout.tier() != rocket.tier()) {
            if (player != null) player.m_5661_(message("wrong_tier", roman(rocket.tier())), true);
            return InteractionResult.FAIL;
        }

        Direction front = state.m_61143_(FACING);
        if (!clearTowerMotion(level, center, pad.layout, front)) {
            if (player != null) player.m_5661_(message("tower_blocked"), true);
            return InteractionResult.FAIL;
        }
        rocket.m_6034_(center.m_123341_() + .5, center.m_123342_() + DECK_Y, center.m_123343_() + .5);
        rocket.m_146922_(front.m_122435_());
        if (!level.m_45756_(rocket, rocket.m_20191_())) {
            if (player != null) player.m_5661_(message("occupied"), true);
            return InteractionResult.FAIL;
        }
        ItemStack stack = context.m_43722_();
        var fuel = item.getFluidContainer(stack).getFirstFluid();
        if (!fuel.isEmpty() && RocketFuel.fillRocket(rocket, fuel, false) != fuel.getFluidAmount()) {
            if (player != null) player.m_5661_(Component.m_237115_("message.gregsingularity.drain_rocket_fuel"), true);
            return InteractionResult.FAIL;
        }
        if (!level.m_7967_(rocket)) return InteractionResult.FAIL;
        if (player == null || !player.m_150110_().f_35937_) stack.m_41774_(1);
        level.m_5594_(null, center, SoundEvents.f_12200_, SoundSource.BLOCKS, 1, 1);
        return InteractionResult.SUCCESS;
    }

    // Supported ships use the single-item pads instead of the native three-by-three binding and redstone trigger.
    public static boolean usesSpaceport(Rocket ship) {
        return FieldworkSpace.airframe(ship) != null;
    }

    public static void alignDocked(Rocket rocket) {
        if (rocket.hasLaunched() || !usesSpaceport(rocket)) return;
        BlockPos at = rocket.m_20183_();
        Level level = rocket.m_9236_();
        Pad dock = matchingPad(rocket);
        if (!level.m_5776_()) {
            if (rocket.isLaunching() && (dock == null || !(rocket.m_6688_() instanceof ServerPlayer))) {
                abortCountdown(rocket);
                return;
            }
            if (!rocket.isLaunching()) refundLegacyFuel(rocket);
        }
        if (dock == null) return;
        BlockState state = level.m_8055_(at);
        rocket.m_6034_(at.m_123341_() + .5, at.m_123342_() + DECK_Y, at.m_123343_() + .5);
        rocket.m_146922_(state.m_61143_(FACING).m_122435_());
        rocket.m_146926_(0);
        rocket.m_20256_(Vec3.f_82478_);
        if (!level.m_5776_() && level.m_7702_(at) instanceof PadTile pad) {
            long elapsed = pad.bind(rocket);
            int remaining = rocket.launchTicks();
            if (rocket.isLaunching()) {
                if (remaining == 156 || remaining == TOWER_RELEASE_TICKS || remaining == 47) hydraulic(level, at, false);
                if (remaining == 12) hydraulic(level, at, true);
                // The one-second klaxon repeats from the console guard opening until ignition.
                if (remaining <= 186 && remaining > IGNITION_TICKS && (186 - remaining) % 20 == 0)
                    level.m_5594_(null, at, Sounds.PAD_ALARM, SoundSource.BLOCKS, 2, 1);
                if (remaining == IGNITION_TICKS) level.m_5594_(null, at, Sounds.IGNITION, SoundSource.BLOCKS, 3, 1);
            } else if (elapsed == 3 || elapsed == 26 || elapsed == LOCK_TICKS - 2) {
                hydraulic(level, at, true);
            }
        }
    }

    private static void hydraulic(Level level, BlockPos at, boolean lock) {
        level.m_5594_(null, at, Sounds.CLAMP_RELEASE, SoundSource.BLOCKS, 1, lock ? .78f : 1);
    }

    private static Pad matchingPad(Rocket rocket) {
        BlockPos center = rocket.m_20183_();
        if (Math.abs(rocket.m_20185_() - center.m_123341_() - .5) > .14
                || Math.abs(rocket.m_20189_() - center.m_123343_() - .5) > .14) return null;
        var level = rocket.m_9236_();
        var pad = compatible(level, center, rocket.tier());
        if (pad == null) return null;
        double deckDistance = Math.abs(rocket.m_20186_() - center.m_123342_() - DECK_Y);
        // A final passenger position packet can arrive after the orbital touchdown tick.
        if (deckDistance <= .12 || (deckDistance <= .42 && level.m_7702_(center) instanceof PadTile tile
                && tile.isBound(rocket))) return pad;
        return null;
    }

    // Jade lines for any block of a pad. Runs on the client from the synced pad tile and rocket data.
    public static List<Component> padTooltip(Level level, BlockPos pos) {
        Block block = level.m_8055_(pos).m_60734_();
        if (!(block instanceof Pad) && !(block instanceof Cell)) return List.of();
        BlockPos center = owner(level, pos);
        if (center == null || !(level.m_7702_(center) instanceof PadTile tile)) return List.of();
        int tier = tile.layout().tier();
        List<Component> lines = new ArrayList<>(3);
        lines.add(Component.m_237110_("tooltip.gregsingularity.launch_pad.tier", roman(tier)));
        Rocket ship = level.m_6443_(Rocket.class, new AABB(center).m_82377_(0, 1, 0),
            rocket -> rocket.tier() == tier && !rocket.hasLaunched()).stream().findFirst().orElse(null);
        if (ship == null) {
            lines.add(Component.m_237115_("tooltip.gregsingularity.launch_pad.empty"));
            return lines;
        }
        long fuel = FluidConstants.toMillibuckets(ship.fluid().getFluidAmount());
        lines.add(fuel > 0 ? Component.m_237110_("tooltip.gregsingularity.launch_pad.fuel", fuel)
            : Component.m_237115_("tooltip.gregsingularity.launch_pad.no_fuel"));
        if (ship.isLaunching()) {
            lines.add(Component.m_237110_("tooltip.gregsingularity.launch_pad.countdown",
                Math.max(0, (ship.launchTicks() + 19) / 20)));
        } else {
            lines.add(Component.m_237115_("tooltip.gregsingularity.launch_pad."
                + (tile.locked(ship) ? "locked" : "locking")));
        }
        return lines;
    }

    static Pad compatible(Level level, BlockPos pos, int tier) {
        return level.m_8055_(pos).m_60734_() instanceof Pad pad && pad.layout.tier() == tier ? pad : null;
    }

    static BlockPos knownPad(Rocket rocket, ServerLevel level) {
        var sites = rocket.getPersistentData().m_128469_(SPACEPORTS);
        String key = level.m_46472_().m_135782_().toString();
        return sites.m_128441_(key) ? BlockPos.m_122022_(sites.m_128454_(key)) : null;
    }

    public static int minimumTransferAltitude(int nativeLimit, Rocket ship) {
        if (!usesSpaceport(ship) || !(ship.m_9236_() instanceof ServerLevel level)) return nativeLimit;
        BlockPos pad = knownPad(ship, level);
        return pad == null ? nativeLimit : Math.max(nativeLimit, pad.m_123342_() + MINIMUM_ASCENT);
    }

    private static void recordPad(Rocket rocket) {
        var data = rocket.getPersistentData();
        var sites = data.m_128469_(SPACEPORTS);
        sites.m_128356_(rocket.m_9236_().m_46472_().m_135782_().toString(), rocket.m_20183_().m_121878_());
        data.m_128365_(SPACEPORTS, sites);
    }

    public static boolean clearance(boolean fuelReady, Rocket rocket) {
        if (!usesSpaceport(rocket)) return fuelReady;
        if (rocket.m_9236_().m_5776_() || TierOneLanding.waitingForBrakeRelease(rocket)
                || !fuelReady || !rocket.passengerHasSpaceDown()
                || !(rocket.m_6688_() instanceof ServerPlayer pilot)) return false;
        if (matchingPad(rocket) == null) {
            notice(rocket, pilot, "wrong_tier", roman(rocket.tier()));
            return false;
        }
        if (!(rocket.m_9236_().m_7702_(rocket.m_20183_()) instanceof PadTile tile) || !tile.locked(rocket)) {
            notice(rocket, pilot, "locking");
            return false;
        }
        return true;
    }

    private static void notice(Rocket ship, ServerPlayer pilot, String key, Object... args) {
        var data = ship.getPersistentData();
        long now = ship.m_9236_().m_46467_();
        if (data.m_128441_(LAST_NOTICE) && now - data.m_128454_(LAST_NOTICE) < 28) return;
        data.m_128356_(LAST_NOTICE, now);
        pilot.m_5661_(message(key, args), true);
    }

    static boolean clearShaft(Level level, Rocket ship, double x, double y, double z, double top) {
        double half = ship.m_20205_() / 2d - .025;
        var box = new AABB(x - half, y + .002, z - half, x + half, top, z + half);
        return level.m_6857_().m_61935_(box) && !level.m_186431_(ship, box).iterator().hasNext();
    }

    private static boolean launchCorridor(Rocket ship) {
        Level level = ship.m_9236_();
        double transferAltitude = Math.max(AdAstraConfig.atmosphereLeave, ship.m_20186_() + MINIMUM_ASCENT);
        double roof = Math.min(level.m_151558_(), transferAltitude + ship.m_20206_());
        return clearShaft(level, ship, ship.m_20185_(), ship.m_20186_(), ship.m_20189_(), roof);
    }

    public static boolean blockCountdown(Rocket ship) {
        if (!usesSpaceport(ship)) return false;
        if (ship.m_9236_().m_5776_() || !ship.canLaunch() || !(ship.m_6688_() instanceof ServerPlayer pilot))
            return true;
        Pad pad = matchingPad(ship);
        if (pad == null) return true;
        if (!launchCorridor(ship)) {
            notice(ship, pilot, "blocked");
            return true;
        }
        BlockPos at = ship.m_20183_();
        if (!clearTowerMotion(ship.m_9236_(), at, pad.layout, ship.m_9236_().m_8055_(at).m_61143_(FACING))) {
            notice(ship, pilot, "tower_blocked");
            return true;
        }
        return false;
    }

    public static boolean simulateCountdownFuel(boolean simulate, Rocket ship) {
        return simulate || usesSpaceport(ship);
    }

    public static boolean blockIgnition(Rocket ship) {
        if (!usesSpaceport(ship)) return false;
        if (ship.m_9236_().m_5776_()) return true;
        BlockPos at = ship.m_20183_();
        Pad pad = matchingPad(ship);
        var data = ship.getPersistentData();
        boolean prepaid = data.m_128441_(FUEL_TYPE);
        if (ship.isLaunching() && ship.launchTicks() == 0 && pad != null && ship.m_6688_() instanceof ServerPlayer pilot
                && launchCorridor(ship)
                && clearTowerMotion(ship.m_9236_(), at, pad.layout, ship.m_9236_().m_8055_(at).m_61143_(FACING))
                && (prepaid || ship.consumeFuel(false))) {
            recordPad(ship);
            ship.m_9236_().m_5594_(null, at, Sounds.LAUNCH_ROAR, SoundSource.BLOCKS, 4, 1);
            FlightNavigation.remember(pilot, at, ship.tier());
            if (ship.m_9236_().m_7702_(at) instanceof PadTile tile) tile.release();
            data.m_128473_(FUEL_TYPE);
            data.m_128473_(FUEL_AMOUNT);
            return false;
        }
        abortCountdown(ship);
        return true;
    }

    private static void abortCountdown(Rocket ship) {
        refundLegacyFuel(ship);
        if (ship.m_9236_().m_7702_(ship.m_20183_()) instanceof PadTile tile && tile.isBound(ship)) tile.release();
        ship.m_20088_().m_135381_(Rocket.IS_LAUNCHING, false);
        ship.m_20088_().m_135381_(Rocket.LAUNCH_TICKS, -1);
        if (ship.m_6688_() instanceof ServerPlayer pilot) notice(ship, pilot, "aborted");
    }

    private static void refundLegacyFuel(Rocket ship) {
        var data = ship.getPersistentData();
        if (!data.m_128441_(FUEL_TYPE)) return;
        var id = ResourceLocation.m_135820_(data.m_128461_(FUEL_TYPE));
        var fluid = id == null ? null : ForgeRegistries.FLUIDS.getValue(id);
        long volume = data.m_128454_(FUEL_AMOUNT);
        if (fluid != null && volume > 0) RocketFuel.fillRocket(ship, FluidHolder.of(fluid, volume), false);
        data.m_128473_(FUEL_TYPE);
        data.m_128473_(FUEL_AMOUNT);
    }

    static final class Pad extends BaseEntityBlock {
        private static final VoxelShape DECK = Block.m_49796_(0, 0, 0, 16, 6, 16);
        final Layout layout;

        Pad(Layout layout) {
            super(structureProperties());
            this.layout = layout;
            m_49959_(m_49966_().m_61124_(FACING, Direction.SOUTH));
        }

        @Override protected void m_7926_(StateDefinition.Builder<Block, BlockState> builder) {
            builder.m_61104_(FACING);
        }

        @Override public BlockState m_5573_(BlockPlaceContext context) {
            Level level = context.m_43725_();
            Direction front = context.m_8125_().m_122424_();
            if (!level.m_5776_() && !canDeploy(level, context.m_8083_(), layout, front, context.m_43723_())) {
                if (context.m_43723_() != null)
                    context.m_43723_().m_5661_(message("no_room", layout.footprint(), layout.tower()), true);
                return null;
            }
            return m_49966_().m_61124_(FACING, front);
        }

        @Override public void m_6807_(BlockState state, Level level, BlockPos pos, BlockState previous, boolean moving) {
            super.m_6807_(state, level, pos, previous, moving);
            if (level.m_5776_() || previous.m_60713_(this)) return;
            Direction front = state.m_61143_(FACING);
            if (!canDeploy(level, pos, layout, front, null)) {
                level.m_7471_(pos, false);
                return;
            }
            for (Part part : layout.parts(pos, front)) {
                level.m_7731_(part.pos(), part.kind().block().m_49966_(), 2);
            }
        }

        @Override public void m_6402_(Level level, BlockPos pos, BlockState state, LivingEntity builder, ItemStack stack) {
            super.m_6402_(level, pos, state, builder, stack);
            if (builder instanceof ServerPlayer pilot && level.m_8055_(pos).m_60713_(this))
                FlightNavigation.remember(pilot, pos, layout.tier());
        }

        @Override public void m_6810_(BlockState state, Level level, BlockPos pos, BlockState next, boolean moving) {
            if (!level.m_5776_() && !next.m_60713_(this) && level.m_7702_(pos) instanceof PadTile) {
                for (Part part : layout.parts(pos, state.m_61143_(FACING))) {
                    BlockState cell = level.m_8055_(part.pos());
                    boolean oldFooting = part.kind() == Kind.MAST && part.pos().m_123342_() == pos.m_123342_()
                        && (cell.m_60713_(APRON.get()) || cell.m_60713_(TABLE.get()));
                    if (cell.m_60713_(part.kind().block()) || oldFooting) level.m_7471_(part.pos(), false);
                }
            }
            super.m_6810_(state, level, pos, next, moving);
        }

        @Override public VoxelShape m_5940_(BlockState state, BlockGetter world, BlockPos pos, CollisionContext context) {
            return DECK;
        }

        @Override public BlockEntity m_142194_(BlockPos pos, BlockState state) { return new PadTile(pos, state); }

        @Override public RenderShape m_7514_(BlockState state) { return RenderShape.ENTITYBLOCK_ANIMATED; }

        @Override public InteractionResult m_6227_(BlockState state, Level level, BlockPos pos, Player player,
                                                   InteractionHand hand, BlockHitResult hit) {
            return usePad(level, pos, player, hand);
        }

        @Override public void m_5871_(ItemStack stack, BlockGetter level, List<Component> tip, TooltipFlag flag) {
            tip.add(message("tooltip", layout.deck(), layout.footprint(), layout.tower()));
        }
    }

    public static final class PadTile extends BlockEntity {
        private UUID dockedShip;
        private long dockedAt = -1;
        private long cargoAt = Long.MIN_VALUE / 4;
        private Rocket cargoShip;
        private RangedWrapper cargoSlots;
        private AABB renderBounds;

        PadTile(BlockPos pos, BlockState state) { super(TILE.get(), pos, state); }

        long bind(Rocket ship) {
            long now = m_58904_().m_46467_();
            if (!ship.m_20148_().equals(dockedShip)) {
                dockedShip = ship.m_20148_();
                dockedAt = now;
                sync();
            }
            return now - dockedAt;
        }

        void release() {
            if (dockedShip == null) return;
            dockedShip = null;
            dockedAt = -1;
            cargoShip = null;
            cargoSlots = null;
            sync();
        }

        boolean isBound(Rocket ship) {
            return ship.m_20148_().equals(dockedShip);
        }

        double dockingAge(Rocket ship, long now) {
            return isBound(ship) ? Math.max(0, now - dockedAt) : 0;
        }

        boolean locked(Rocket ship) {
            return dockingAge(ship, m_58904_().m_46467_()) >= LOCK_TICKS;
        }

        private Rocket connectedShip() {
            if (!(m_58904_() instanceof ServerLevel server) || dockedShip == null) return null;
            if (!(server.m_8791_(dockedShip) instanceof Rocket rocket) || rocket.isLaunching() || rocket.hasLaunched()
                || TierOneLanding.isDescending(rocket) || matchingPad(rocket) == null
                || !m_58899_().equals(rocket.m_20183_())) return null;
            return rocket;
        }

        private final IItemHandler cargo = new IItemHandler() {
            @Override public int getSlots() { return 8; }

            @Override public ItemStack getStackInSlot(int slot) {
                var wrapper = cargoWrapper();
                return wrapper == null ? ItemStack.f_41583_ : wrapper.getStackInSlot(slot);
            }

            @Override public ItemStack insertItem(int slot, ItemStack stack, boolean simulate) {
                var wrapper = cargoWrapper();
                if (wrapper == null) return stack;
                ItemStack remaining = wrapper.insertItem(slot, stack, simulate);
                if (!simulate && remaining.m_41613_() < stack.m_41613_()) cargoPulse();
                return remaining;
            }

            @Override public ItemStack extractItem(int slot, int amount, boolean simulate) {
                var wrapper = cargoWrapper();
                if (wrapper == null) return ItemStack.f_41583_;
                ItemStack taken = wrapper.extractItem(slot, amount, simulate);
                if (!simulate && !taken.m_41619_()) cargoPulse();
                return taken;
            }

            @Override public int getSlotLimit(int slot) { return 64; }

            @Override public boolean isItemValid(int slot, ItemStack stack) {
                var wrapper = cargoWrapper();
                return wrapper != null && wrapper.isItemValid(slot, stack);
            }
        };
        private LazyOptional<IItemHandler> cargoCap = LazyOptional.of(() -> cargo);

        private RangedWrapper cargoWrapper() {
            var ship = connectedShip();
            if (ship == null || ship.tier() < 5) return null;
            if (cargoShip != ship) {
                cargoShip = ship;
                cargoSlots = new RangedWrapper(new InvWrapper(ship.inventory()), 2, 10);
            }
            return cargoSlots;
        }

        boolean loadingCargo(long time) { return time >= cargoAt && time - cargoAt <= 18; }

        private void cargoPulse() {
            long now = m_58904_().m_46467_();
            if (loadingCargo(now) && now - cargoAt < 9) return;
            if (!loadingCargo(now)) hydraulic(m_58904_(), m_58899_(), true);
            cargoAt = now;
            sync();
        }



        @Override public <T> LazyOptional<T> getCapability(Capability<T> cap, Direction side) {
            if (cap == ForgeCapabilities.ITEM_HANDLER && (side == null || side == Direction.DOWN) && layout().tier() >= 5)
                return cargoCap.cast();
            return super.getCapability(cap, side);
        }

        @Override public void invalidateCaps() {
            super.invalidateCaps();
            cargoCap.invalidate();
        }

        @Override public void reviveCaps() {
            super.reviveCaps();
            cargoCap = LazyOptional.of(() -> cargo);
        }

        private void sync() {
            m_6596_();
            m_58904_().m_7260_(m_58899_(), m_58900_(), m_58900_(), 2);
        }

        @Override public void m_142466_(CompoundTag tag) {
            super.m_142466_(tag);
            dockedShip = tag.m_128403_("DockedShip") ? tag.m_128342_("DockedShip") : null;
            dockedAt = dockedShip == null ? -1 : tag.m_128454_("DockedAt");
            cargoAt = tag.m_128441_("CargoAt") ? tag.m_128454_("CargoAt") : Long.MIN_VALUE / 4;
        }

        @Override protected void m_183515_(CompoundTag tag) {
            super.m_183515_(tag);
            if (cargoAt >= 0) tag.m_128356_("CargoAt", cargoAt);
            if (dockedShip != null) {
                tag.m_128362_("DockedShip", dockedShip);
                tag.m_128356_("DockedAt", dockedAt);
            }
        }

        @Override public CompoundTag m_5995_() {
            CompoundTag tag = new CompoundTag();
            m_183515_(tag);
            return tag;
        }

        @Override public ClientboundBlockEntityDataPacket m_58483_() {
            return ClientboundBlockEntityDataPacket.m_195640_(this);
        }

        Layout layout() { return ((Pad) m_58900_().m_60734_()).layout; }

        Direction facing() { return m_58900_().m_61143_(FACING); }

        @Override public AABB getRenderBoundingBox() {
            if (renderBounds != null) return renderBounds;
            Layout layout = layout();
            BlockPos pos = m_58899_();
            int radius = layout.towerBack() + (int) Math.ceil(layout.tower() * Math.sin(Math.toRadians(TOWER_TILT))) + 2;
            renderBounds = new AABB(pos.m_7918_(-radius, 0, -radius),
                pos.m_7918_(radius + 1, layout.tower() + 3, radius + 1));
            return renderBounds;
        }
    }

    private static final class Cell extends Block {
        private static final VoxelShape APRON_SHAPE = Block.m_49796_(0, 0, 0, 16, 4, 16);
        private static final VoxelShape PULT_SHAPE = Block.m_49796_(0, 0, 0, 16, 16, 16);
        private static final VoxelShape HINGE_SHAPE = Block.m_49796_(0, 0, 0, 16, 10, 16);
        private final Kind kind;

        Cell(Kind kind) {
            super(kind == Kind.MAST ? structureProperties().m_60988_() : structureProperties().m_60910_());
            this.kind = kind;
        }

        @Override public RenderShape m_7514_(BlockState state) { return RenderShape.INVISIBLE; }

        @Override public VoxelShape m_5940_(BlockState state, BlockGetter world, BlockPos pos, CollisionContext context) {
            return switch (kind) {
                case APRON -> APRON_SHAPE;
                case TABLE -> Pad.DECK;
                case TERMINAL -> PULT_SHAPE;
                case MAST -> world.m_8055_(pos.m_7918_(0, -1, 0)).m_60713_(this)
                    ? Shapes.m_83040_() : HINGE_SHAPE;
            };
        }

        @Override public InteractionResult m_6227_(BlockState state, Level level, BlockPos pos, Player player,
                                                   InteractionHand hand, BlockHitResult hit) {
            return usePad(level, pos, player, hand);
        }

        @Override public ItemStack m_7397_(BlockGetter world, BlockPos pos, BlockState state) {
            if (!(world instanceof Level level)) return ItemStack.f_41583_;
            BlockPos center = owner(level, pos);
            return center == null ? ItemStack.f_41583_ : new ItemStack(level.m_8055_(center).m_60734_());
        }

        @Override public void m_6810_(BlockState state, Level level, BlockPos pos, BlockState next, boolean moving) {
            if (!level.m_5776_() && !next.m_60713_(this)) {
                BlockPos center = findOwner(level, pos, kind);
                if (center != null) level.m_7471_(center, true);
            }
            super.m_6810_(state, level, pos, next, moving);
        }
    }

}
