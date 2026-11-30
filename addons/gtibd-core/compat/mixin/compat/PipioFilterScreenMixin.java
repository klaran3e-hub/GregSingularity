package gtibd.addon.compat.mixin.compat;

import com.veydiz.pipio.base.common.menu.ItemFilterMenu;
import com.veydiz.pipio.core.common.capability.ItemFilterCapability;
import gtibd.addon.compat.pipio.PipioFilterLayout;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.Redirect;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// The stock screen only knows backgrounds for 5, 10 and 36 entries and throws for any other size.
@Mixin(targets = "com.veydiz.pipio.conduits.client.gui.ItemFilterScreen", remap = false)
abstract class PipioFilterScreenMixin {
    @Shadow private ResourceLocation BG_TEXTURE;

    @Redirect(method = "<init>", at = @At(value = "INVOKE",
        target = "Lcom/veydiz/pipio/core/common/capability/ItemFilterCapability;size()I"))
    private int gregsingularity$knownSize(ItemFilterCapability filter) {
        return filter.size() == PipioFilterLayout.SLOTS ? 10 : filter.size();
    }

    @Inject(method = "<init>", at = @At("RETURN"))
    private void gregsingularity$twelveSlotBackground(ItemFilterMenu menu, Inventory inventory, Component title,
            CallbackInfo callback) {
        if (menu.getFilter().size() == PipioFilterLayout.SLOTS) BG_TEXTURE = PipioFilterLayout.BACKGROUND;
    }
}
