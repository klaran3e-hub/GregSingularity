package gtibd.addon.compat.mixin.compat;

import com.jaquadro.minecraft.storagedrawers.block.tile.tiledata.StandardDrawerGroup;
import gtibd.addon.compat.drawers.DrawerLockState;
import net.minecraft.nbt.CompoundTag;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

// The lock is saved with the slot's own data, so it persists and reaches clients with the drawer contents.
@Mixin(value = StandardDrawerGroup.DrawerData.class, remap = false)
abstract class DrawerSlotLockMixin implements DrawerLockState {
    @Unique private boolean gsLocked;

    @Override
    public boolean gsLocked() {
        return gsLocked;
    }

    @Override
    public void gsSetLocked(boolean locked) {
        gsLocked = locked;
    }

    @Inject(method = "<init>(Lcom/jaquadro/minecraft/storagedrawers/block/tile/tiledata/StandardDrawerGroup$DrawerData;)V",
        at = @At("RETURN"))
    private void gregsingularity$copyLock(StandardDrawerGroup.DrawerData data, CallbackInfo callback) {
        gsLocked = ((DrawerLockState) data).gsLocked();
    }

    @Inject(method = "serializeNBT", at = @At("RETURN"))
    private void gregsingularity$writeLock(CallbackInfoReturnable<CompoundTag> callback) {
        if (gsLocked) callback.getReturnValue().m_128379_(TAG, true);
    }

    @Inject(method = "deserializeNBT", at = @At("RETURN"))
    private void gregsingularity$readLock(CompoundTag tag, CallbackInfo callback) {
        gsLocked = tag.m_128471_(TAG);
    }
}
