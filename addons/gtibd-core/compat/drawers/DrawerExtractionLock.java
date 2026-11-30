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
 * Sneak + right click with an empty hand on a filled drawer toggles Storage Drawers' item lock (the padlock icon).
 * A locked drawer keeps its item, accepts deliveries and gives items to players, but pipes, conduits and ME
 * storage buses cannot pull from it.
 */
public final class DrawerExtractionLock {
    private DrawerExtractionLock() {}

    public static boolean blocksExtraction(IDrawer drawer) {
        return drawer.getAttributes().isItemLocked(LockAttribute.LOCK_POPULATED);
    }

    /** Returns null when the click is not a lock toggle, so Storage Drawers handles it as before. */
    public static InteractionResult toggle(InteractContext context) {
        var player = context.player;
        if (context.slot < 0 || !player.m_6144_() || !player.m_21120_(InteractionHand.MAIN_HAND).m_41619_()) return null;
        if (!(context.level.m_7702_(context.pos) instanceof BlockEntityDrawers drawers)) return null;
        if (drawers.getGroup().getDrawer(context.slot).isEmpty()) return null;
        if (context.level.f_46443_) return InteractionResult.SUCCESS;
        if (!(drawers.getDrawerAttributes() instanceof IDrawerAttributesModifiable attributes)) return null;
        boolean locked = !attributes.isItemLocked(LockAttribute.LOCK_POPULATED);
        attributes.setItemLocked(LockAttribute.LOCK_POPULATED, locked);
        player.m_5661_(Component.m_237115_(locked
            ? "message.gregsingularity.drawer_locked" : "message.gregsingularity.drawer_unlocked"), true);
        context.level.m_5594_(null, context.pos, SoundEvent.m_262824_(new ResourceLocation("minecraft",
            locked ? "block.iron_trapdoor.close" : "block.iron_trapdoor.open")),
            SoundSource.BLOCKS, 0.5f, locked ? 0.9f : 1.1f);
        return InteractionResult.SUCCESS;
    }
}
