package gtibd.addon.compat.mixin.compat;

import gtibd.addon.compat.PneumaticPower;
import me.desht.pneumaticcraft.common.block.entity.PressureChamberValveBlockEntity;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets="me.desht.pneumaticcraft.common.block.entity.PressureChamberValveBlockEntity",remap=false)
abstract class PneumaticPressureHatchMixin {
    @Inject(method="tickServer",at=@At("TAIL"))
    private void gregsingularity$compressWithEu(CallbackInfo callback) {
        PneumaticPower.driveHatch((PressureChamberValveBlockEntity)(Object)this);
    }
}
