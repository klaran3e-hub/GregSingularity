package gtibd.addon.compat.mixin.compat;

import com.veydiz.pipio.base.common.menu.ItemFilterMenu;
import com.veydiz.pipio.core.common.menu.ItemFilterSlot;
import gtibd.addon.compat.pipio.PipioFilterLayout;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.MenuType;
import net.minecraft.world.item.ItemStack;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

// PipIO lays filter slots out five per row. Twelve entries go in two rows of six instead.
@Mixin(value = ItemFilterMenu.class, remap = false)
abstract class PipioFilterMenuMixin {
    @Inject(method = "<init>(Lnet/minecraft/world/inventory/MenuType;ILnet/minecraft/world/entity/player/Inventory;Lnet/minecraft/world/item/ItemStack;)V",
        at = @At("RETURN"))
    private void gregsingularity$sixPerRow(MenuType<?> type, int containerId, Inventory inventory, ItemStack stack,
            CallbackInfo callback) {
        var filter = ((ItemFilterMenu) (Object) this).getFilter();
        var slots = ((AbstractContainerMenu) (Object) this).f_38839_;
        for (int i = 0; i < filter.size() && i < slots.size(); i++) {
            int entry = i;
            var slot = new ItemFilterSlot(() -> filter.getEntry(entry), item -> filter.setEntry(entry, item), i,
                PipioFilterLayout.x(i), PipioFilterLayout.y(i));
            slot.f_40219_ = slots.get(i).f_40219_;
            slots.set(i, slot);
        }
    }
}
