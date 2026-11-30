package gtibd.addon.compat;

import com.gregtechceu.gtceu.api.GTValues;
import com.gregtechceu.gtceu.api.capability.IEnergyContainer;
import com.gregtechceu.gtceu.api.capability.forge.GTCapability;
import gtibd.addon.FieldworkSpace;
import me.desht.pneumaticcraft.api.block.PNCBlockStateProperties;
import me.desht.pneumaticcraft.common.block.PressureChamberValveBlock;
import me.desht.pneumaticcraft.common.block.entity.AerialInterfaceBlockEntity;
import me.desht.pneumaticcraft.common.block.entity.FluxCompressorBlockEntity;
import me.desht.pneumaticcraft.common.block.entity.PneumaticDynamoBlockEntity;
import me.desht.pneumaticcraft.common.block.entity.PressureChamberValveBlockEntity;
import me.desht.pneumaticcraft.common.block.entity.ProgrammableControllerBlockEntity;
import me.desht.pneumaticcraft.common.core.ModBlockEntities;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.common.capabilities.Capability;
import net.minecraftforge.common.capabilities.ICapabilityProvider;
import net.minecraftforge.common.util.LazyOptional;
import net.minecraftforge.energy.IEnergyStorage;
import net.minecraftforge.event.AttachCapabilitiesEvent;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

public final class PneumaticPower {
    private static final String HATCH_NAME = "gregsingularity_mv_energy_hatch";
    private static final String CHARGE = "GregSingularityPneumaticCharge";
    private static final String DRAW = "GregSingularityPneumaticDraw";
    private static final long HATCH_CAPACITY = 8192;
    private static final int EU_PER_AIR = 4;
    private static final float MAX_PRESSURE = 4.95f;
    private static final ResourceLocation LIVE_EU = new ResourceLocation(FieldworkSpace.MOD,"pneumatic_eu");
    private static final DeferredRegister<Block> BLOCKS = DeferredRegister.create(ForgeRegistries.BLOCKS,"pneumaticcraft");
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS,"pneumaticcraft");
    private static final RegistryObject<Block> HATCH = BLOCKS.register(HATCH_NAME,PressureChamberValveBlock::new);
    private static final RegistryObject<Item> HATCH_ITEM =
        ITEMS.register(HATCH_NAME,() -> new BlockItem(HATCH.get(),new Item.Properties()));

    private PneumaticPower() {}

    public interface InternalStorage {
        IEnergyStorage gregsingularity$internalStorage(Direction side);
    }

    public static void register(IEventBus modBus) {
        BLOCKS.register(modBus);
        ITEMS.register(modBus);
        modBus.addListener((net.minecraftforge.event.BuildCreativeModeTabContentsEvent event) -> {
            if (event.getTabKey().m_135782_().m_135827_().equals("pneumaticcraft")) event.accept(HATCH_ITEM);
        });
        MinecraftForge.EVENT_BUS.addGenericListener(BlockEntity.class,PneumaticPower::attach);
        MinecraftForge.EVENT_BUS.addListener(PneumaticPower::inspect);
    }

    public static boolean electric(BlockEntity block) {
        return block instanceof FluxCompressorBlockEntity || block instanceof PneumaticDynamoBlockEntity
            || block instanceof AerialInterfaceBlockEntity || block instanceof ProgrammableControllerBlockEntity;
    }

    public static boolean isHatch(BlockState state) {
        return state != null && HATCH.isPresent() && state.m_60734_() == HATCH.get();
    }

    public static boolean acceptsHatch(BlockEntityType<?> type, BlockState state) {
        return isHatch(state) && type == ModBlockEntities.PRESSURE_CHAMBER_VALVE.get();
    }

    private static void attach(AttachCapabilitiesEvent<BlockEntity> event) {
        var block = event.getObject();
        if (!isHatch(block.m_58900_()) && !electric(block)) return;
        var rate = new Rate();
        var faces = new java.util.HashMap<Direction,LazyOptional<IEnergyContainer>>();
        event.addCapability(LIVE_EU,new ICapabilityProvider() {
            @Override public <T> LazyOptional<T> getCapability(Capability<T> capability, Direction side) {
                if (capability != GTCapability.CAPABILITY_ENERGY_CONTAINER
                    && capability != GTCapability.CAPABILITY_ENERGY_INFO_PROVIDER) return LazyOptional.empty();
                if (block.m_58901_()) return LazyOptional.empty();
                var port = faces.computeIfAbsent(side, face -> LazyOptional.of(() -> new EnergyPort(block,face,rate)));
                if (capability == GTCapability.CAPABILITY_ENERGY_CONTAINER &&
                    !port.map(value -> value.inputsEnergy(side) || value.outputsEnergy(side)).orElse(false)) return LazyOptional.empty();
                return port.cast();
            }
        });
        event.addListener(() -> {
            faces.values().forEach(LazyOptional::invalidate);
            faces.clear();
        });
    }

    private static final class Rate {
        long tick = Long.MIN_VALUE;
        long amps;
    }

    private record EnergyPort(BlockEntity block, Direction face, Rate rate) implements IEnergyContainer {
        boolean hatch() { return isHatch(block.m_58900_()); }
        boolean generator() { return block instanceof PneumaticDynamoBlockEntity; }
        IEnergyStorage storage() {
            return block instanceof InternalStorage access ? access.gregsingularity$internalStorage(face) : null;
        }
        @Override public boolean inputsEnergy(Direction side) {
            if (hatch()) return side == null || side == ((PressureChamberValveBlockEntity)block).getRotation();
            var energy = storage();
            return !generator() && energy != null && energy.canReceive();
        }
        @Override public boolean outputsEnergy(Direction side) {
            var energy = storage();
            return generator() && energy != null && energy.canExtract();
        }
        @Override public long getInputVoltage() {
            return generator() ? 0 : GTValues.V[GTValues.MV];
        }
        @Override public long getInputAmperage() {
            return generator() ? 0 : hatch() || block instanceof FluxCompressorBlockEntity ? 2 : 1;
        }
        @Override public long getOutputVoltage() { return generator() ? GTValues.V[GTValues.LV] : 0; }
        @Override public long getOutputAmperage() { return generator() ? 1 : 0; }
        @Override public long getEnergyStored() {
            if (hatch()) return block.getPersistentData().m_128454_(CHARGE);
            var energy = storage();
            return energy == null ? 0 : energy.getEnergyStored();
        }
        @Override public long getEnergyCapacity() {
            if (hatch()) return HATCH_CAPACITY;
            var energy = storage();
            return energy == null ? 0 : energy.getMaxEnergyStored();
        }
        @Override public long acceptEnergyFromNetwork(Direction side, long voltage, long amperage) {
            var level = block.m_58904_();
            if (level == null || level.m_5776_() || voltage <= 0 || voltage > getInputVoltage()
                || amperage <= 0 || !inputsEnergy(side)) return 0;
            long tick = level.m_46467_();
            if (rate.tick != tick) { rate.tick = tick; rate.amps = 0; }
            long amount = Math.min(amperage,Math.min(getInputAmperage()-rate.amps,(getEnergyCapacity()-getEnergyStored())/voltage));
            var energy = storage();
            if (!hatch() && energy != null) amount = Math.min(amount,energy.receiveEnergy((int)(amount*voltage),true)/voltage);
            if (amount <= 0) return 0;
            rate.amps += amount;
            changeEnergy(voltage*amount);
            return amount;
        }
        @Override public long changeEnergy(long amount) {
            if (hatch()) {
                long stored = getEnergyStored();
                long delta = Math.max(-stored,Math.min(amount,HATCH_CAPACITY-stored));
                if (delta != 0) {
                    block.getPersistentData().m_128356_(CHARGE,stored+delta);
                    block.m_6596_();
                }
                return delta;
            }
            var energy = storage();
            if (energy == null) return 0;
            if (amount >= 0) return generator() ? 0 : energy.receiveEnergy((int)Math.min(Integer.MAX_VALUE,amount),false);
            return -energy.extractEnergy((int)Math.min(energy.getEnergyStored(),-Math.max(amount,-Integer.MAX_VALUE)),false);
        }
    }

    public static void driveHatch(PressureChamberValveBlockEntity valve) {
        if (!isHatch(valve.m_58900_())) return;
        var saved = valve.getPersistentData();
        int consumed = 0;
        if (valve.m_58900_().m_61143_(PNCBlockStateProperties.FORMED)) {
            long stored = saved.m_128454_(CHARGE);
            int missing = Math.max(0,(int)((MAX_PRESSURE-valve.getPressure())*valve.getDefaultVolume()));
            int air = (int)Math.min(missing,Math.min(stored,GTValues.V[GTValues.MV])/EU_PER_AIR);
            if (air > 0) {
                valve.addAir(air);
                consumed = air*EU_PER_AIR;
                saved.m_128356_(CHARGE,stored-consumed);
                valve.m_6596_();
            }
        }
        saved.m_128405_(DRAW,consumed);
    }

    public static void sendDynamo(PneumaticDynamoBlockEntity source, BlockEntity neighbor, Direction inputSide) {
        if (neighbor == null || !(source instanceof InternalStorage access)) return;
        var storage = access.gregsingularity$internalStorage(source.getRotation());
        int packet = (int)GTValues.V[GTValues.LV];
        if (storage == null || storage.extractEnergy(packet,true) != packet) return;
        neighbor.getCapability(GTCapability.CAPABILITY_ENERGY_CONTAINER,inputSide).ifPresent(target -> {
            if (target.getInputVoltage() >= packet && target.acceptEnergyFromNetwork(inputSide,packet,1)==1) {
                storage.extractEnergy(packet,false);
                source.m_6596_();
            }
        });
    }

    static void writeDiagnostics(BlockEntity machine, CompoundTag data) {
        if (!(machine instanceof PressureChamberValveBlockEntity valve) || !isHatch(machine.m_58900_())) return;
        machine.getCapability(GTCapability.CAPABILITY_ENERGY_CONTAINER,null).ifPresent(port -> {
            var saved = machine.getPersistentData();
            boolean formed = machine.m_58900_().m_61143_(PNCBlockStateProperties.FORMED);
            String status = !formed ? "unformed" : valve.getPressure() >= MAX_PRESSURE-0.01f ? "at_pressure"
                : port.getEnergyStored() < EU_PER_AIR ? "unpowered" : "compressing";
            data.m_128356_(CHARGE,port.getEnergyStored());
            data.m_128356_("Voltage",port.getInputVoltage());
            data.m_128356_("Amperage",port.getInputAmperage());
            data.m_128405_(DRAW,saved.m_128451_(DRAW));
            data.m_128359_("Status",status);
        });
    }

    static boolean hasDiagnostics(CompoundTag data) { return data.m_128441_(CHARGE); }

    static Component[] diagnostics(CompoundTag data) {
        return new Component[] {
            Component.m_237110_("gregsingularity.pneumatic.buffer",data.m_128454_(CHARGE),HATCH_CAPACITY),
            Component.m_237110_("gregsingularity.pneumatic.input",data.m_128454_("Voltage"),data.m_128454_("Amperage"),data.m_128451_(DRAW)),
            Component.m_237115_("gregsingularity.pneumatic.status."+data.m_128461_("Status"))
        };
    }

    private static void inspect(PlayerInteractEvent.RightClickBlock event) {
        if (event.getLevel().m_5776_() || event.getHand()!=InteractionHand.MAIN_HAND
            || !event.getEntity().m_6144_() || !event.getItemStack().m_41619_()) return;
        var data = new CompoundTag();
        writeDiagnostics(event.getLevel().m_7702_(event.getPos()),data);
        if (!hasDiagnostics(data)) return;
        var parts = diagnostics(data);
        event.getEntity().m_5661_(Component.m_237110_("gregsingularity.pneumatic.summary",parts[0],parts[1],parts[2]),true);
    }
}
