package gtibd.addon.compat;

import com.gregtechceu.gtceu.api.block.IMachineBlock;
import com.gregtechceu.gtceu.api.block.MetaMachineBlock;
import com.gregtechceu.gtceu.api.data.RotationState;
import com.gregtechceu.gtceu.api.item.tool.GTToolType;
import com.gregtechceu.gtceu.api.item.tool.ToolHelper;
import com.gregtechceu.gtceu.api.machine.MetaMachine;
import com.gregtechceu.gtceu.api.machine.multiblock.MultiblockControllerMachine;
import com.gregtechceu.gtceu.api.pattern.MultiblockState;
import com.lowdragmc.lowdraglib.utils.BlockInfo;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.Rotation;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.shapes.CollisionContext;
import net.minecraft.server.level.ServerLevel;
import net.minecraftforge.common.util.BlockSnapshot;
import net.minecraftforge.event.ForgeEventFactory;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = "gtibd_core")
public final class MultiblockMallet {
    private static final int PREVIEW_TICKS = 20 * 120;
    private static final Map<UUID, Preview> PREVIEWS = new java.util.HashMap<>();

    private MultiblockMallet() {}

    @SubscribeEvent(priority = EventPriority.LOWEST)
    public static void onClick(PlayerInteractEvent.RightClickBlock event) {
        if (!(event.getLevel() instanceof ServerLevel level) || event.getHand() != InteractionHand.MAIN_HAND
                || event.getUseBlock() == net.minecraftforge.eventbus.api.Event.Result.DENY) return;
        var player = event.getEntity();
        var pos = event.getPos();
        if (!(MetaMachine.getMachine(level, pos) instanceof MultiblockControllerMachine controller)
                || controller.isFormed() || !controller.getDefinition().isRenderWorldPreview()) return;
        if (player.m_6144_() && event.getItemStack().m_41619_()) {
            PREVIEWS.put(player.m_20148_(), new Preview(level.m_46472_(), pos.m_7949_(),
                controller.getFrontFacing(), controller.getUpwardsFacing(), level.m_46467_() + PREVIEW_TICKS));
            return;
        }
        if (!ToolHelper.isTool(event.getItemStack(), GTToolType.SOFT_MALLET)) return;
        var preview = PREVIEWS.get(player.m_20148_());
        if (preview == null || !preview.matches(level, controller)) return;
        event.setCanceled(true);
        event.setCancellationResult(InteractionResult.SUCCESS);
        var lock = controller.getPatternLock();
        lock.lock();
        try {
            var result = assemble(level, controller, player);
            player.m_5661_(result, true);
            if (result == BUILT) {
                PREVIEWS.remove(player.m_20148_());
                ToolHelper.damageItem(event.getItemStack(), player, 1);
            }
        } finally {
            lock.unlock();
        }
    }

    @SubscribeEvent
    public static void onLogout(PlayerEvent.PlayerLoggedOutEvent event) {
        PREVIEWS.remove(event.getEntity().m_20148_());
    }

    private static final Component BUILT = message("built");
    private static final Component BLOCKED = message("blocked");
    private static final Component SHAPE_MISMATCH = message("mismatch");

    static Component assemble(ServerLevel level, MultiblockControllerMachine controller, Player player) {
        var shapes = controller.getDefinition().getMatchingShapes();
        if (shapes.isEmpty()) return SHAPE_MISMATCH;
        BlockInfo[][][] blocks = shapes.get(0).getBlocks();
        var center = findController(blocks, controller);
        if (center == null) return SHAPE_MISMATCH;
        var missing = new LinkedHashMap<BlockPos, BlockState>();
        var required = new LinkedHashMap<net.minecraft.world.item.Item, Integer>();
        var origin = controller.getPos();
        var front = controller.getFrontFacing();
        var up = controller.getUpwardsFacing();
        for (int x = 0; x < blocks.length; x++) {
            for (int y = 0; y < blocks[x].length; y++) {
                for (int z = 0; z < blocks[x][y].length; z++) {
                    var info = blocks[x][y][z];
                    if (info == null) continue;
                    var pos = origin.m_121955_(offset(new BlockPos(x, y, z).m_121996_(center), front, up));
                    if (!level.m_46805_(pos) || !level.m_7966_(player, pos)) return BLOCKED;
                    var state = info.getBlockState();
                    if (state.m_60795_() || pos.equals(origin) || !level.m_46859_(pos)) continue;
                    var stack = info.getItemStackForm();
                    if (stack.m_41619_()) return SHAPE_MISMATCH;
                    var rotated = rotateState(state, front);
                    if (!level.m_45752_(rotated, pos, CollisionContext.m_82750_(player))) return BLOCKED;
                    missing.put(pos, rotated);
                    required.merge(stack.m_41720_(), 1, Integer::sum);
                }
            }
        }
        if (missing.isEmpty()) return SHAPE_MISMATCH;
        var inventory = player.m_150109_();
        var debit = new LinkedHashMap<ItemStack, Integer>();
        if (!player.m_7500_()) {
            for (int slot = 0; slot < inventory.m_6643_(); slot++) {
                var stack = inventory.m_8020_(slot);
                if (stack.m_41619_() || stack.m_41782_() && stack.m_41783_().m_128441_("BlockEntityTag")) continue;
                int amount = Math.min(stack.m_41613_(), required.getOrDefault(stack.m_41720_(), 0));
                if (amount == 0) continue;
                required.computeIfPresent(stack.m_41720_(), (item, total) -> total == amount ? null : total - amount);
                debit.put(stack, amount);
            }
            if (!required.isEmpty()) {
                var first = required.entrySet().iterator().next();
                return Component.m_237110_("gregsingularity.mallet.missing", first.getValue(),
                    new ItemStack(first.getKey()).m_41786_(), required.size() - 1);
            }
        }

        var snapshots = new ArrayList<BlockSnapshot>();
        boolean success = false;
        try {
            for (var entry : missing.entrySet()) {
                var pos = entry.getKey();
                if (!level.m_46859_(pos)) return BLOCKED;
                snapshots.add(BlockSnapshot.create(level.m_46472_(), level, pos));
                if (!level.m_7731_(pos, entry.getValue(), 2)) return BLOCKED;
            }
            if (ForgeEventFactory.onMultiBlockPlace(player, snapshots, front)) return BLOCKED;
            var pattern = controller.getPattern();
            if (pattern == null || !pattern.checkPatternAt(new MultiblockState(level, origin), false)) return SHAPE_MISMATCH;
            debit.forEach(ItemStack::m_41774_);
            inventory.m_6596_();
            success = true;
            return BUILT;
        } finally {
            if (!success) {
                for (int index = snapshots.size() - 1; index >= 0; index--) snapshots.get(index).restore(true, true);
            }
        }
    }

    private static BlockPos findController(BlockInfo[][][] blocks, MultiblockControllerMachine controller) {
        for (int x = 0; x < blocks.length; x++) {
            for (int y = 0; y < blocks[x].length; y++) {
                for (int z = 0; z < blocks[x][y].length; z++) {
                    var info = blocks[x][y][z];
                    if (info != null && info.getBlockState().m_60734_() instanceof IMachineBlock machine
                            && machine.getDefinition() == controller.getDefinition()) return new BlockPos(x, y, z);
                }
            }
        }
        return null;
    }

    // The in-world GTCEu preview starts from the north-facing matching shape.
    private static BlockPos offset(BlockPos pos, Direction front, Direction up) {
        var aligned = pos.m_7954_(switch (front) {
            case SOUTH -> Rotation.CLOCKWISE_180;
            case EAST -> Rotation.COUNTERCLOCKWISE_90;
            case WEST -> Rotation.CLOCKWISE_90;
            default -> Rotation.NONE;
        });
        int x = aligned.m_123341_();
        int y = aligned.m_123342_();
        int z = aligned.m_123343_();
        int sign = front.m_122421_().m_122540_();
        return switch (front.m_122434_()) {
            case X -> switch (up) {
                case EAST -> new BlockPos(-x, -sign * z, -sign * y);
                case SOUTH -> new BlockPos(-x, -y, z);
                case WEST -> new BlockPos(-x, sign * z, sign * y);
                default -> new BlockPos(-x, y, -z);
            };
            case Y -> switch (up) {
                case EAST -> new BlockPos(y, -sign * z, -sign * x);
                case SOUTH -> new BlockPos(sign * x, -sign * z, y);
                case WEST -> new BlockPos(-y, -sign * z, sign * x);
                default -> new BlockPos(-sign * x, -sign * z, -y);
            };
            case Z -> switch (up) {
                case EAST -> new BlockPos(sign * y, -sign * x, z);
                case SOUTH -> new BlockPos(-x, -y, z);
                case WEST -> new BlockPos(-sign * y, sign * x, z);
                default -> aligned;
            };
        };
    }

    private static BlockState rotateState(BlockState state, Direction front) {
        if (!(state.m_60734_() instanceof MetaMachineBlock block)) return state;
        var rotation = block.getRotationState();
        if (rotation == RotationState.NONE) return state;
        var old = state.m_61143_(rotation.property);
        if (old.m_122434_() == Direction.Axis.Y) return state;
        var facing = switch (front) {
            case NORTH, UP, DOWN -> front;
            case SOUTH -> old.m_122424_();
            case EAST -> old.m_122427_();
            case WEST -> old.m_122428_();
        };
        return rotation.test(facing) ? state.m_61124_(rotation.property, facing) : state;
    }

    private static Component message(String key) {
        return Component.m_237115_("gregsingularity.mallet." + key);
    }

    private record Preview(ResourceKey<Level> dimension, BlockPos pos, Direction front, Direction up, long expires) {
        boolean matches(ServerLevel level, MultiblockControllerMachine controller) {
            return dimension.equals(level.m_46472_()) && pos.equals(controller.getPos())
                && front == controller.getFrontFacing() && up == controller.getUpwardsFacing() && level.m_46467_() < expires;
        }
    }
}
