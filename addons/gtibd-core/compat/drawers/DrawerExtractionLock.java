package gtibd.addon.compat.drawers;

import com.jaquadro.minecraft.storagedrawers.api.storage.IDrawer;
import com.jaquadro.minecraft.storagedrawers.api.storage.IDrawerAttributesModifiable;
import com.jaquadro.minecraft.storagedrawers.api.storage.attribute.LockAttribute;
import com.jaquadro.minecraft.storagedrawers.block.FaceSlotBlock.InteractContext;
import com.jaquadro.minecraft.storagedrawers.block.tile.BlockEntityDrawers;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;

/**
 * Sneak + right click with an empty hand on a filled drawer slot locks that slot. A locked slot keeps its
 * item, accepts deliveries and gives items to players, but pipes, conduits and ME storage buses cannot pull
 * from it. Compacting drawers share one storage between their slots, so they lock as a whole through Storage
 * Drawers' own item lock.
 */
public final class DrawerExtractionLock {
    private DrawerExtractionLock() {}

    public static boolean blocksExtraction(IDrawer drawer) {
        if (drawer instanceof DrawerLockState slot) return slot.gsLocked();
        return drawer.getAttributes().isItemLocked(LockAttribute.LOCK_POPULATED);
    }

    /** Returns null when the click is not a lock toggle, so Storage Drawers handles it as before. */
    public static InteractionResult toggle(InteractContext context) {
        var player = context.player;
        if (context.slot < 0 || !player.m_6144_() || !player.m_21120_(InteractionHand.MAIN_HAND).m_41619_()) return null;
        if (!(context.level.m_7702_(context.pos) instanceof BlockEntityDrawers drawers)) return null;
        IDrawer drawer = drawers.getGroup().getDrawer(context.slot);
        if (drawer.isEmpty()) return null;
        if (context.level.f_46443_) return InteractionResult.SUCCESS;
        boolean locked;
        if (drawer instanceof DrawerLockState slot) {
            locked = !slot.gsLocked();
            slot.gsSetLocked(locked);
            drawers.m_6596_();
            context.level.m_7260_(context.pos, context.state, context.state, 3);
        } else if (drawers.getDrawerAttributes() instanceof IDrawerAttributesModifiable attributes) {
            locked = !attributes.isItemLocked(LockAttribute.LOCK_POPULATED);
            attributes.setItemLocked(LockAttribute.LOCK_POPULATED, locked);
        } else {
            return null;
        }
        player.m_5661_(Component.m_237115_(locked
            ? "message.gregsingularity.drawer_locked" : "message.gregsingularity.drawer_unlocked"), true);
        context.level.m_5594_(null, context.pos, SoundEvent.m_262824_(new ResourceLocation("minecraft",
            locked ? "block.iron_trapdoor.close" : "block.iron_trapdoor.open")),
            SoundSource.BLOCKS, 0.5f, locked ? 0.9f : 1.1f);
        return InteractionResult.SUCCESS;
    }
}
