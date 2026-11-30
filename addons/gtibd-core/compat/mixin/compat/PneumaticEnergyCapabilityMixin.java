package gtibd.addon.compat.mixin.compat;

import gtibd.addon.compat.PneumaticPower;
import net.minecraft.core.Direction;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraftforge.common.capabilities.Capability;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.common.util.LazyOptional;
import net.minecraftforge.energy.IEnergyStorage;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets="me.desht.pneumaticcraft.common.block.entity.AbstractPneumaticCraftBlockEntity",remap=false)
abstract class PneumaticEnergyCapabilityMixin implements PneumaticPower.InternalStorage {
    @Shadow protected abstract LazyOptional<IEnergyStorage> getEnergyCap(Direction side);

    @Override public IEnergyStorage gregsingularity$internalStorage(Direction side) {
        return getEnergyCap(side).orElse(null);
    }

    @Inject(method="getCapability",at=@At("HEAD"),cancellable=true)
    private <T> void gregsingularity$disableForgeEnergy(Capability<T> capability, Direction side, CallbackInfoReturnable<LazyOptional<T>> callback) {
        if (capability == ForgeCapabilities.ENERGY && PneumaticPower.electric((BlockEntity)(Object)this)) {
            callback.setReturnValue(LazyOptional.empty());
        }
    }
}
