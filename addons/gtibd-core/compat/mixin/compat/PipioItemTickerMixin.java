package gtibd.addon.compat.mixin.compat;

import com.veydiz.pipio.api.conduit.ticker.ConduitTicker;
import com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitData;
import gtibd.addon.compat.pipio.PipioItemTransport;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitType", remap = false)
abstract class PipioItemTickerMixin {
    @Inject(method = "getTicker", at = @At("HEAD"), cancellable = true)
    private void gregsingularity$useItemTransport(CallbackInfoReturnable<ConduitTicker<ItemConduitData>> callback) {
        callback.setReturnValue(PipioItemTransport.INSTANCE);
    }
}
