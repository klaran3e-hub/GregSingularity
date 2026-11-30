package gtibd.addon.compat.mixin;

import gtibd.addon.WorldEntryEvents;
import java.util.function.BooleanSupplier;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.worldselection.WorldOpenFlows;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = WorldOpenFlows.class, remap = false)
abstract class WorldEntryMixin {
    @Inject(method = "m_233133_(Lnet/minecraft/client/gui/screens/Screen;Ljava/lang/String;)V",
        at = @At("HEAD"), cancellable = true)
    private void gregsingularity$openWorldOutsideInputCallback(Screen parent, String name, CallbackInfo callback) {
        if (WorldEntryEvents.defer(() -> ((WorldOpenFlows) (Object) this).m_233133_(parent, name))) callback.cancel();
    }

    @Redirect(method = "m_246486_", at = @At(value = "INVOKE",
        target = "Lnet/minecraft/client/Minecraft;m_18701_(Ljava/util/function/BooleanSupplier;)V"))
    private void gregsingularity$keepWindowResponsive(Minecraft game, BooleanSupplier complete) {
        WorldEntryEvents.waitForDatapacks(game, complete);
    }
}
