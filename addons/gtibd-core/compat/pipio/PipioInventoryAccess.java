package gtibd.addon.compat.pipio;

import java.util.Set;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.world.Container;
import net.minecraft.world.WorldlyContainer;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.ChestBlock;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.ChestBlockEntity;
import net.minecraft.world.level.block.state.properties.ChestType;
import net.minecraftforge.common.capabilities.ForgeCapabilities;
import net.minecraftforge.items.IItemHandler;
import net.minecraftforge.items.wrapper.InvWrapper;
import net.minecraftforge.items.wrapper.SidedInvWrapper;
import net.minecraftforge.registries.ForgeRegistries;

final class PipioInventoryAccess {
    private static final Set<String> STORAGE_MODS = Set.of("ironchest", "storagedrawers", "sophisticatedstorage");

    private PipioInventoryAccess() {}

    static IItemHandler find(Level level, BlockPos pos, Direction side) {
        if (!level.m_46805_(pos)) return null;
        BlockEntity block = level.m_7702_(pos);
        if (block == null || block.m_58901_()) return null;
        var sided = block.getCapability(ForgeCapabilities.ITEM_HANDLER, side).orElse(null);
        if (sided != null) return sided;

        var id = ForgeRegistries.BLOCK_ENTITY_TYPES.getKey(block.m_58903_());
        if (id == null) return null;
        String namespace = id.m_135827_();
        if (STORAGE_MODS.contains(namespace)) {
            // Use an unsided wrapper only for known storage blocks without sided handlers.
            for (Direction other : Direction.values()) {
                if (block.getCapability(ForgeCapabilities.ITEM_HANDLER, other).isPresent()) return null;
            }
            return block.getCapability(ForgeCapabilities.ITEM_HANDLER).orElse(null);
        }
        if (!namespace.equals("minecraft")) return null;
        if (block instanceof WorldlyContainer container) {
            return container.m_7071_(side).length == 0 ? null : new SidedInvWrapper(container, side);
        }
        if (block instanceof ChestBlockEntity chest && chest.m_58900_().m_60734_() instanceof ChestBlock chestBlock) {
            var container = ChestBlock.m_51511_(chestBlock, chest.m_58900_(), level, pos, true);
            return container == null ? null : new InvWrapper(container);
        }
        if (block instanceof Container container) return new InvWrapper(container);
        return null;
    }

    static BlockPos inventoryKey(Level level, BlockPos pos) {
        if (!(level.m_7702_(pos) instanceof ChestBlockEntity chest)) return pos;
        var state = chest.m_58900_();
        if (!(state.m_60734_() instanceof ChestBlock)
                || state.m_61143_(ChestBlock.f_51479_) == ChestType.SINGLE) return pos;
        var otherHalf = pos.m_121945_(ChestBlock.m_51584_(state));
        return pos.m_121878_() <= otherHalf.m_121878_() ? pos : otherHalf;
    }
}
