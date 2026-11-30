package gtibd.addon;

import com.gregtechceu.gtceu.api.GTValues;
import com.gregtechceu.gtceu.api.capability.IElectricItem;
import com.gregtechceu.gtceu.api.capability.IEnergyContainer;
import com.gregtechceu.gtceu.api.capability.forge.GTCapability;
import earth.terrarium.adastra.common.blockentities.base.sideconfig.ConfigurationType;
import earth.terrarium.adastra.common.blockentities.base.sideconfig.SideConfigurable;
import earth.terrarium.adastra.common.items.armor.JetSuitItem;
import earth.terrarium.adastra.common.utils.ModUtils;
import earth.terrarium.botarium.common.energy.base.BotariumEnergyBlock;
import earth.terrarium.botarium.common.energy.base.BotariumEnergyItem;
import earth.terrarium.botarium.common.energy.base.EnergyContainer;
import net.minecraft.core.Direction;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraftforge.common.capabilities.ICapabilityProvider;
import net.minecraftforge.common.util.LazyOptional;
import net.minecraftforge.event.AttachCapabilitiesEvent;

public final class AstraEnergy {
    private static final ResourceLocation EU_CAPABILITY = FieldworkSpace.id("space_eu");

    private AstraEnergy() {}

    // The machine's existing finite buffer is retained as EU, including its saved charge.
    public static void attachBlock(AttachCapabilitiesEvent<BlockEntity> event, ResourceLocation id, ICapabilityProvider forgeEnergy) {
        var block = event.getObject();
        if (!(block instanceof BotariumEnergyBlock<?> machine) || !nativeAstra(block)) {
            event.addCapability(id, forgeEnergy);
            return;
        }
        if (AstraIndustrial.retiredState(block.m_58900_())) return;
        var input = new MachineInput(block, machine);
        LazyOptional<IEnergyContainer> energy = LazyOptional.of(() -> input);
        event.addCapability(EU_CAPABILITY, new ICapabilityProvider() {
            @Override public <T> LazyOptional<T> getCapability(net.minecraftforge.common.capabilities.Capability<T> capability, Direction side) {
                if (capability == GTCapability.CAPABILITY_ENERGY_INFO_PROVIDER) return energy.cast();
                return GTCapability.CAPABILITY_ENERGY_CONTAINER.orEmpty(capability, energy);
            }
        });
        event.addListener(energy::invalidate);
    }

    public static void attachItem(AttachCapabilitiesEvent<ItemStack> event, ResourceLocation id, ICapabilityProvider forgeEnergy) {
        var stack = event.getObject();
        var item = stack.m_41720_();
        if (!(item instanceof BotariumEnergyItem<?> electric) || !(nativeAstra(item) || item instanceof TierOneLaunch.EvaChest)) {
            event.addCapability(id, forgeEnergy);
            return;
        }
        int tier = item instanceof JetSuitItem ? GTValues.LuV : GTValues.HV;
        LazyOptional<IElectricItem> energy = LazyOptional.of(() -> new SuitBattery(stack, electric, tier));
        event.addCapability(EU_CAPABILITY, new ICapabilityProvider() {
            @Override public <T> LazyOptional<T> getCapability(net.minecraftforge.common.capabilities.Capability<T> capability, Direction side) {
                return GTCapability.CAPABILITY_ELECTRIC_ITEM.orEmpty(capability, energy);
            }
        });
        event.addListener(energy::invalidate);
    }

    public static boolean nativeAstra(Object object) { return object.getClass().getName().startsWith("earth.terrarium.adastra."); }

    private static final class MachineInput implements IEnergyContainer {
        private final BlockEntity block;
        private final BotariumEnergyBlock<?> machine;
        private long inputTick = Long.MIN_VALUE;

        MachineInput(BlockEntity block, BotariumEnergyBlock<?> machine) { this.block = block; this.machine = machine; }

        @Override public long acceptEnergyFromNetwork(Direction side, long voltage, long amperage) {
            var level = block.m_58904_();
            if (level == null || level.m_5776_() || amperage < 1 || voltage < 1 || voltage > getInputVoltage()
                || !inputsEnergy(side) || level.m_46467_() == inputTick) return 0;
            var store = machine.getEnergyStorage();
            if (store.internalInsert(voltage, true) != voltage) return 0;
            store.internalInsert(voltage, false);
            inputTick = level.m_46467_();
            return 1;
        }

        @Override public boolean inputsEnergy(Direction side) {
            if (!machine.getEnergyStorage().allowsInsertion()) return false;
            if (side == null || !(block instanceof SideConfigurable settings)) return true;
            boolean dedicatedInput = false;
            for (var entry : settings.getSideConfig()) {
                if (entry.type() != ConfigurationType.ENERGY) continue;
                for (var configured : entry.sides().entrySet()) {
                    if (!configured.getValue().canPull()) continue;
                    if (ModUtils.relative(block, configured.getKey()) == side) return true;
                    dedicatedInput = true;
                }
            }
            return !dedicatedInput;
        }
        @Override public long getInputAmperage() { return 1; }
        @Override public long getInputVoltage() { return GTValues.V[GTValues.HV]; }
        @Override public long getEnergyStored() { return machine.getEnergyStorage().getStoredEnergy(); }
        @Override public long getEnergyCapacity() { return machine.getEnergyStorage().getMaxCapacity(); }

        @Override public long changeEnergy(long amount) {
            var store = machine.getEnergyStorage();
            if (amount >= 0) return inputsEnergy(null) ? store.internalInsert(amount, false) : 0;
            long requested = amount == Long.MIN_VALUE ? Long.MAX_VALUE : -amount;
            return -store.internalExtract(Math.min(getEnergyStored(), requested), false);
        }
    }

    private record SuitBattery(ItemStack stack, BotariumEnergyItem<?> batteries, int tier) implements IElectricItem {
        private EnergyContainer store() { return batteries.getEnergyStorage(stack); }

        @Override public boolean chargeable() { return true; }
        @Override public boolean canProvideChargeExternally() { return false; }
        @Override public long getTransferLimit() { return GTValues.V[tier]; }
        @Override public long getMaxCharge() { return store().getMaxCapacity(); }
        @Override public long getCharge() { return store().getStoredEnergy(); }
        @Override public int getTier() { return tier; }

        @Override public long charge(long amount, int chargerTier, boolean ignoreLimit, boolean simulate) {
            if (amount <= 0 || chargerTier < tier || stack.m_41613_() != 1) return 0;
            return store().internalInsert(ignoreLimit ? amount : Math.min(amount, getTransferLimit()), simulate);
        }

        @Override public long discharge(long amount, int consumerTier, boolean ignoreLimit, boolean externally, boolean simulate) {
            if (amount <= 0 || consumerTier < tier || externally || stack.m_41613_() != 1) return 0;
            return store().internalExtract(ignoreLimit ? amount : Math.min(amount, getTransferLimit()), simulate);
        }
    }
}
