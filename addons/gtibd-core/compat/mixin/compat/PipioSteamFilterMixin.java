package gtibd.addon.compat.mixin.compat;

import com.veydiz.pipio.api.conduit.ticker.CapabilityAwareConduitTicker;
import java.util.List;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.fluids.FluidStack;
import net.minecraftforge.registries.ForgeRegistries;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.veydiz.pipio.conduits.common.conduit.type.fluid.FluidConduitTicker", remap = false)
abstract class PipioSteamFilterMixin {
    private static final ResourceLocation GREGTECH_STEAM = new ResourceLocation("gtceu", "steam");

    @Inject(method = "doFluidTransfer", at = @At("HEAD"), cancellable = true)
    private void gregsingularity$rejectSteam(FluidStack fluid, CapabilityAwareConduitTicker<?, ?>.CapabilityConnection source,
            List<?> targets, CallbackInfoReturnable<Integer> callback) {
        if (GREGTECH_STEAM.equals(ForgeRegistries.FLUIDS.getKey(fluid.getFluid()))) {
            callback.setReturnValue(0);
        }
    }
}
