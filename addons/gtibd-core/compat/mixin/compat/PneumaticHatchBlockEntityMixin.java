package gtibd.addon.compat.mixin.compat;

import gtibd.addon.compat.PneumaticPower;
import net.minecraft.world.level.block.entity.BlockEntityType;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraftforge.fml.ModList;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(value=BlockEntityType.class,remap=false)
abstract class PneumaticHatchBlockEntityMixin {
    @Inject(method="m_155262_",at=@At("RETURN"),cancellable=true)
    private void gregsingularity$allowPressureHatch(BlockState state,CallbackInfoReturnable<Boolean> callback) {
        if (!callback.getReturnValue() && ModList.get().isLoaded("pneumaticcraft")
            && PneumaticPower.acceptsHatch((BlockEntityType<?>)(Object)this,state)) callback.setReturnValue(true);
    }
}
