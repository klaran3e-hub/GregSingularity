package gtibd.addon.compat.mixin.compat;

import gtibd.addon.WorldEntryEvents;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets = "dev.latvian.mods.kubejs.script.data.GeneratedResourcePack", remap = false)
abstract class GeneratedPackLoadingMixin {
    @Inject(method = "m_8031_", at = @At(value = "INVOKE", target = "Ljava/util/Iterator;next()Ljava/lang/Object;"))
    private void gregsingularity$pollWhileListingGeneratedResources(CallbackInfo callback) {
        WorldEntryEvents.loadingCheckpoint();
    }
}
