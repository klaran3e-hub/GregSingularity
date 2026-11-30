package gtibd.addon.compat.pipio;

import com.veydiz.pipio.api.conduit.ColoredRedstoneProvider;
import com.veydiz.pipio.api.conduit.ConduitGraph;
import com.veydiz.pipio.api.conduit.ConduitType;
import com.veydiz.pipio.api.conduit.ticker.IOAwareConduitTicker;
import com.veydiz.pipio.api.filter.ItemStackFilter;
import com.veydiz.pipio.api.filter.ResourceFilter;
import com.veydiz.pipio.api.misc.ColorControl;
import com.veydiz.pipio.conduits.common.capability.ExtractionSpeedUpgrade;
import com.veydiz.pipio.conduits.common.conduit.block.ConduitBlockEntity;
import com.veydiz.pipio.conduits.common.conduit.connection.StaticConnectionStates;
import com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitData;
import com.veydiz.pipio.conduits.common.config.ConduitConfig;
import gtibd.addon.compat.pipio.PipioExtractSettings.Routing;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.Containers;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraftforge.items.IItemHandler;
import net.minecraftforge.items.ItemHandlerHelper;

public final class PipioItemTransport implements IOAwareConduitTicker<ItemConduitData> {
    public static final PipioItemTransport INSTANCE = new PipioItemTransport();
    private static final Comparator<Endpoint> PRIORITY_ORDER = Comparator.comparingInt(Endpoint::priority).reversed();
    private static final Comparator<Endpoint> STABLE_ORDER = PRIORITY_ORDER
        .thenComparingLong(endpoint -> endpoint.connection().pos().m_121878_())
        .thenComparingInt(endpoint -> endpoint.connection().dir().ordinal());

    private PipioItemTransport() {}

    @Override
    public int getTickRate() {
        return 20;
    }

    @Override
    public boolean canConnectTo(Level level, BlockPos pos, Direction direction) {
        return PipioInventoryAccess.find(level, pos.m_121945_(direction), direction.m_122424_()) != null;
    }

    @Override
    public void tickColoredGraph(ServerLevel level, ConduitType<ItemConduitData> type,
            List<Connection<ItemConduitData>> insertion, List<Connection<ItemConduitData>> extraction,
            ColorControl color, ConduitGraph<ItemConduitData> graph, ColoredRedstoneProvider redstone) {
        var targets = new ArrayList<Endpoint>(insertion.size());
        for (var port : insertion) {
            var handler = inventory(level, port);
            if (handler != null) targets.add(new Endpoint(port, handler,
                PipioInventoryAccess.inventoryKey(level, port.move()), port.data().compute(port.dir()).getPriority()));
        }
        if (targets.isEmpty()) return;
        targets.sort(STABLE_ORDER);
        for (var source : extraction) {
            var handler = inventory(level, source);
            if (handler != null) transfer(level, type, source, handler, targets);
        }
    }

    private static IItemHandler inventory(Level level, Connection<ItemConduitData> port) {
        return PipioInventoryAccess.find(level, port.move(), port.dir().m_122424_());
    }

    private void transfer(ServerLevel level, ConduitType<ItemConduitData> type, Connection<ItemConduitData> source,
            IItemHandler handler, List<Endpoint> available) {
        var side = source.data().compute(source.dir());
        var settings = (PipioExtractSettings) side;
        int rate = rate(source);
        int remaining = settings.gsBatch() == 0 ? rate : Math.min(rate, settings.gsBatch());
        if (remaining <= 0) return;
        var routing = settings.gsRouting();
        ArrayList<Endpoint> order = null;
        int slots = handler.getSlots();
        for (int slot = 0; slot < slots && remaining > 0; slot++) {
            ItemStack candidate = handler.extractItem(slot, remaining, true);
            if (candidate.m_41619_() || !matches(source.extractFilter(), candidate)) continue;
            if (order == null) {
                order = new ArrayList<>(available);
                if (!side.isSelfFeed) {
                    var inventory = PipioInventoryAccess.inventoryKey(level, source.move());
                    order.removeIf(target -> target.handler() == handler || target.inventory().equals(inventory));
                }
                orderTargets(level, type, source, routing, side.rotatingIndex, available, order);
                if (order.isEmpty()) return;
            }
            int offered = Math.min(remaining, Math.min(candidate.m_41613_(), candidate.m_41741_()));
            for (var target : order) {
                if (offered == 0) break;
                if (!matches(target.connection().insertFilter(), candidate)) continue;
                int moved = move(level, source.move(), handler, slot, target.handler(), candidate.m_255036_(offered));
                offered -= moved;
                remaining -= moved;
                if (moved > 0 && routing == Routing.ROUND_ROBIN) {
                    side.rotatingIndex = (available.indexOf(target) + 1) % available.size();
                }
            }
        }
    }

    private void orderTargets(ServerLevel level, ConduitType<ItemConduitData> type, Connection<ItemConduitData> source,
            Routing routing, int cursor, List<Endpoint> available, List<Endpoint> targets) {
        if (targets.size() <= 1) return;
        switch (routing) {
            case NEAREST, FARTHEST -> {
                var distances = distances(level, type, source.pos(), targets);
                targets.removeIf(target -> !distances.containsKey(target.connection().pos()));
                Comparator<Endpoint> byDistance = Comparator.comparingInt(target -> distances.get(target.connection().pos()));
                targets.sort(PRIORITY_ORDER.thenComparing(routing == Routing.FARTHEST ? byDistance.reversed() : byDistance));
            }
            case ROUND_ROBIN -> {
                var start = available.get(Math.floorMod(cursor, available.size()));
                // Skip ineligible endpoints while retaining the position of the cursor in the stable ordering.
                int split = 0;
                while (split < targets.size() && STABLE_ORDER.compare(targets.get(split), start) < 0) split++;
                Collections.rotate(targets, -split);
                targets.sort(PRIORITY_ORDER);
            }
            case RANDOM -> {
                for (int i = targets.size() - 1; i > 0; i--) {
                    Collections.swap(targets, i, level.m_213780_().m_188503_(i + 1));
                }
                targets.sort(PRIORITY_ORDER);
            }
        }
    }

    private Map<BlockPos, Integer> distances(ServerLevel level, ConduitType<ItemConduitData> type,
            BlockPos source, List<Endpoint> targets) {
        var result = new HashMap<BlockPos, Integer>();
        var wanted = new HashSet<BlockPos>();
        for (var target : targets) wanted.add(target.connection().pos());

        // GraphLib stores directed edges. PipIO marks a physical cable link at both ends.
        var pending = new ArrayDeque<BlockPos>();
        pending.add(source);
        result.put(source, 0);
        wanted.remove(source);
        while (!pending.isEmpty() && !wanted.isEmpty()) {
            var pos = pending.remove();
            if (!(level.m_7702_(pos) instanceof ConduitBlockEntity block)) continue;
            int nextDistance = result.get(pos) + 1;
            for (Direction side : Direction.values()) {
                if (block.getBundle().getConnectionState(side, type) != StaticConnectionStates.CONNECTED) continue;
                var neighbour = pos.m_121945_(side);
                if (result.containsKey(neighbour) || !level.m_46805_(neighbour)
                        || !(level.m_7702_(neighbour) instanceof ConduitBlockEntity adjacent)
                        || !adjacent.hasType(type)
                        || adjacent.getBundle().getConnectionState(side.m_122424_(), type) != StaticConnectionStates.CONNECTED) continue;
                result.put(neighbour, nextDistance);
                wanted.remove(neighbour);
                pending.add(neighbour);
            }
        }
        return result;
    }

    private static boolean matches(ResourceFilter filter, ItemStack stack) {
        return !(filter instanceof ItemStackFilter itemFilter) || itemFilter.test(stack);
    }

    private static int rate(Connection<ItemConduitData> source) {
        int multiplier = source.upgrade() instanceof ExtractionSpeedUpgrade upgrade
            ? ConduitConfig.getMultiplier(upgrade.tier()) : 1;
        return (int) Math.min(Integer.MAX_VALUE, (long) ConduitConfig.ITEM_BASE_RATE.get() * multiplier);
    }

    private static int move(ServerLevel level, BlockPos sourcePos, IItemHandler source, int slot,
            IItemHandler destination, ItemStack offer) {
        ItemStack simulated = ItemHandlerHelper.insertItemStacked(destination, offer, true);
        int accepted = offer.m_41613_() - simulated.m_41613_();
        if (accepted <= 0) return 0;

        ItemStack extracted = source.extractItem(slot, accepted, false);
        if (extracted.m_41619_()) return 0;
        boolean sameItem = ItemStack.m_150942_(extracted, offer);
        int extractedCount = extracted.m_41613_();
        ItemStack remainder = sameItem ? ItemHandlerHelper.insertItemStacked(destination, extracted, false) : extracted;
        int moved = extractedCount - remainder.m_41613_();
        if (!remainder.m_41619_()) {
            // Reinsert when an inventory changes its answer between simulation and insertion.
            remainder = source.insertItem(slot, remainder, false);
            remainder = ItemHandlerHelper.insertItemStacked(source, remainder, false);
            if (!remainder.m_41619_()) {
                Containers.m_18992_(level, sourcePos.m_123341_() + 0.5, sourcePos.m_123342_() + 0.5,
                    sourcePos.m_123343_() + 0.5, remainder);
            }
        }
        return moved;
    }

    private record Endpoint(Connection<ItemConduitData> connection, IItemHandler handler, BlockPos inventory, int priority) {}
}
