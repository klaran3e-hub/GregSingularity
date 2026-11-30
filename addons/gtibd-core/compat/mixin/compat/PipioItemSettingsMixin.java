package gtibd.addon.compat.mixin.compat;

import com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitData.ItemSidedData;
import gtibd.addon.compat.pipio.PipioExtractSettings;
import net.minecraft.nbt.CompoundTag;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitData$ItemSidedData", remap = false)
abstract class PipioItemSettingsMixin implements PipioExtractSettings {
    @Shadow public boolean isRoundRobin;
    @Unique private static final String GS_ROUTING = "GregSingularityRouting";
    @Unique private static final String GS_BATCH = "GregSingularityBatch";
    @Unique private int gsRoutingId = -1;
    @Unique private int gsBatchSize;

    @Override
    public Routing gsRouting() {
        return Routing.fromId(gsRoutingId, isRoundRobin ? Routing.ROUND_ROBIN : Routing.NEAREST);
    }

    @Override
    public void gsSetRouting(Routing routing) {
        gsRoutingId = routing.ordinal();
        isRoundRobin = routing == Routing.ROUND_ROBIN;
    }

    @Override
    public int gsBatch() {
        return gsBatchSize;
    }

    @Override
    public void gsSetBatch(int batch) {
        gsBatchSize = Math.max(0, Math.min(MAX_BATCH, batch));
    }

    @Inject(method = "hashCode", at = @At("RETURN"), cancellable = true)
    private void gregsingularity$includeSettings(CallbackInfoReturnable<Integer> callback) {
        callback.setReturnValue((callback.getReturnValueI() * 31 + gsRouting().ordinal()) * 31 + gsBatchSize);
    }

    // The world-save form also calls toGuiNbt before adding its rotating index.
    @Inject(method = "toGuiNbt", at = @At("RETURN"))
    private void gregsingularity$writeSettings(CallbackInfoReturnable<CompoundTag> callback) {
        CompoundTag tag = callback.getReturnValue();
        tag.m_128405_(GS_ROUTING, gsRouting().ordinal());
        tag.m_128405_(GS_BATCH, gsBatchSize);
    }

    @Inject(method = "fromNbt", at = @At("RETURN"))
    private static void gregsingularity$readSettings(CompoundTag tag, CallbackInfoReturnable<ItemSidedData> callback) {
        var settings = (PipioExtractSettings) callback.getReturnValue();
        if (tag.m_128425_(GS_ROUTING, 99)) {
            settings.gsSetRouting(Routing.fromId(tag.m_128451_(GS_ROUTING), settings.gsRouting()));
        }
        settings.gsSetBatch(tag.m_128451_(GS_BATCH));
    }
}
