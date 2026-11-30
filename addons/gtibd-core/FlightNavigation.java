package gtibd.addon;

import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import earth.terrarium.adastra.common.menus.PlanetsMenu;
import earth.terrarium.adastra.common.planets.AdAstraData;
import earth.terrarium.adastra.common.tags.ModFluidTags;
import earth.terrarium.adastra.common.utils.ModUtils;
import earth.terrarium.botarium.common.fluid.base.FluidHolder;
import earth.terrarium.botarium.common.fluid.FluidConstants;
import it.unimi.dsi.fastutil.objects.Object2BooleanOpenHashMap;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkDirection;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.PacketDistributor;

public final class FlightNavigation {
    private static final Map<net.minecraft.server.packs.resources.ResourceManager, List<PadPoint>> SHARED_SITES =
        new java.util.WeakHashMap<>();
    private static final String WAYPOINTS = "GregSingularitySpaceports";
    private static final int PAD_LIMIT = 24;
    private static final String PROTOCOL = "2";
    private static final net.minecraftforge.network.simple.SimpleChannel CHANNEL = NetworkRegistry.newSimpleChannel(
        new ResourceLocation("gtibd_core", "flight_navigation"), () -> PROTOCOL,
        PROTOCOL::equals, PROTOCOL::equals);

    private FlightNavigation() {}

    static void register() {
        CHANNEL.messageBuilder(Snapshot.class, 0, NetworkDirection.PLAY_TO_CLIENT)
            .encoder(FlightNavigation::writeSnapshot).decoder(FlightNavigation::readSnapshot)
            .consumerMainThread((message, context) -> {
                DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> Client.accept(message));
                context.get().setPacketHandled(true);
            }).add();
        CHANNEL.messageBuilder(RouteNotice.class, 2, NetworkDirection.PLAY_TO_CLIENT)
            .encoder((message, buffer) -> { buffer.m_130083_(message.text()); buffer.writeBoolean(message.pending()); })
            .decoder(buffer -> new RouteNotice(buffer.m_130238_(), buffer.readBoolean()))
            .consumerMainThread((message, context) -> {
                DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> () -> Client.notice(message));
                context.get().setPacketHandled(true);
            }).add();
        CHANNEL.messageBuilder(RouteCancel.class, 3, NetworkDirection.PLAY_TO_SERVER)
            .encoder((message, buffer) -> {}).decoder(buffer -> new RouteCancel())
            .consumerMainThread((message, context) -> {
                var sender = context.get().getSender();
                if (sender != null) TierOneLanding.cancel(sender);
                context.get().setPacketHandled(true);
            }).add();
        CHANNEL.messageBuilder(RouteRequest.class, 1, NetworkDirection.PLAY_TO_SERVER)
            .encoder((request, buffer) -> writePad(buffer, request.pad()))
            .decoder(buffer -> new RouteRequest(readPad(buffer)))
            .consumerMainThread((request, context) -> {
                var sender = context.get().getSender();
                if (sender != null) choosePad(sender, request.pad());
                context.get().setPacketHandled(true);
            }).add();
    }

    static boolean openPlanning(ServerPlayer pilot, BlockPos padPos, int tier, Rocket ship) {
        if (pilot.m_20202_() instanceof Rocket) return false;
        remember(pilot, padPos, tier);
        var fuel = ship == null ? FluidHolder.empty() : ship.fluidContainer().getFirstFluid();
        int cost = fuel.is(ModFluidTags.EFFICIENT_FUEL) ? 1000 : 3000;
        Component fuelName = fuel.isEmpty() ? tr("fuel_empty") : fuel.getFluid().getFluidType().getDescription();
        var plan = new Planning(tier, fuelName, (int) FluidConstants.toMillibuckets(fuel.getFluidAmount()),
            cost, (int) SpaceSuitItem.getOxygenAmount(pilot), ship != null);
        var disabled = java.util.Arrays.stream(earth.terrarium.adastra.common.config.AdAstraConfig.disabledPlanets.split(","))
            .map(String::strip).map(ResourceLocation::m_135820_).filter(java.util.Objects::nonNull).collect(Collectors.toSet());
        CHANNEL.send(PacketDistributor.PLAYER.with(() -> pilot), new Snapshot(plan, known(pilot, ship), history(pilot), disabled));
        return true;
    }

    public static void flightOpen(ServerPlayer pilot) {
        if (pilot.m_20202_() instanceof Rocket ship && Spaceport.usesSpaceport(ship))
            CHANNEL.send(PacketDistributor.PLAYER.with(() -> pilot), new Snapshot(null, known(pilot, ship), history(pilot), Set.of()));
    }

    static void remember(ServerPlayer pilot, BlockPos pos, int tier) {
        remember(pilot, pos, tier, null);
    }

    static void remember(ServerPlayer pilot, BlockPos pos, int tier, String display) {
        var data = pilot.getPersistentData();
        var persisted = data.m_128469_(Player.PERSISTED_NBT_TAG);
        var nodes = persisted.m_128437_(WAYPOINTS, 10);
        String dimension = pilot.m_9236_().m_46472_().m_135782_().toString();
        for (int i = 0; i < nodes.size(); i++) {
            var entry = nodes.m_128728_(i);
            if (!dimension.equals(entry.m_128461_("World")) || entry.m_128454_("Pos") != pos.m_121878_()) continue;
            if (display == null) display = entry.m_128461_("Name");
            nodes.remove(i);
            break;
        }
        var entry = new CompoundTag();
        entry.m_128359_("World", dimension);
        entry.m_128356_("Pos", pos.m_121878_());
        entry.m_128405_("Tier", tier);
        if (display != null && !display.isBlank()) entry.m_128359_("Name", shortName(display));
        nodes.add(0, entry);
        while (nodes.size() > PAD_LIMIT) nodes.remove(nodes.size() - 1);
        persisted.m_128365_(WAYPOINTS, nodes);
        data.m_128365_(Player.PERSISTED_NBT_TAG, persisted);
    }

    static void recordLanding(ServerPlayer pilot, BlockPos pos, int tier) {
        var data = pilot.getPersistentData();
        var persisted = data.m_128469_(Player.PERSISTED_NBT_TAG);
        var rows = persisted.m_128437_("GregSingularityLandings", 10);
        var entry = new CompoundTag();
        entry.m_128359_("World", pilot.m_9236_().m_46472_().m_135782_().toString());
        entry.m_128356_("Pos", pos.m_121878_());
        entry.m_128405_("Tier", tier);
        rows.add(0, entry);
        while (rows.size() > 12) rows.remove(rows.size() - 1);
        persisted.m_128365_("GregSingularityLandings", rows);
        data.m_128365_(Player.PERSISTED_NBT_TAG, persisted);
    }

    private static List<PadPoint> history(ServerPlayer pilot) {
        return readEntries(pilot.getPersistentData().m_128469_(Player.PERSISTED_NBT_TAG)
            .m_128437_("GregSingularityLandings", 10));
    }

    private static String shortName(String name) {
        return name.substring(0, name.offsetByCodePoints(0, Math.min(40, name.codePointCount(0, name.length()))));
    }

    private static List<PadPoint> readEntries(ListTag nodes) {
        List<PadPoint> points = new ArrayList<>();
        for (int i = 0; i < Math.min(nodes.size(), PAD_LIMIT); i++) {
            var entry = nodes.m_128728_(i);
            var id = ResourceLocation.m_135820_(entry.m_128461_("World"));
            int tier = entry.m_128451_("Tier");
            if (id != null && tier >= 0 && tier <= 7)
                points.add(new PadPoint(ResourceKey.m_135785_(Registries.f_256858_, id),
                    BlockPos.m_122022_(entry.m_128454_("Pos")), tier, shortName(entry.m_128461_("Name"))));
        }
        return points;
    }

    private static List<PadPoint> sharedSites(net.minecraft.server.packs.resources.ResourceManager resources) {
        var resource = resources.m_213713_(FieldworkSpace.id("expedition/navigation_sites.json"));
        if (resource.isEmpty()) return List.of();
        var points = new ArrayList<PadPoint>();
        try (var reader = resource.get().m_215508_()) {
            var rows = com.google.gson.JsonParser.parseReader(reader).getAsJsonArray();
            for (int i = 0; i < Math.min(rows.size(), PAD_LIMIT); i++) {
                var site = rows.get(i).getAsJsonObject();
                var id = ResourceLocation.m_135820_(site.get("dimension").getAsString());
                int tier = site.get("tier").getAsInt();
                if (id == null || tier < 0 || tier > 7) continue;
                var world = ResourceKey.m_135785_(Registries.f_256858_, id);
                var pos = new BlockPos(site.get("x").getAsInt(), site.get("y").getAsInt(), site.get("z").getAsInt());
                String name = site.has("name") ? shortName(site.get("name").getAsString()) : "";
                points.add(new PadPoint(world, pos, tier, name));
            }
        } catch (java.io.IOException | RuntimeException error) {
            com.mojang.logging.LogUtils.getLogger().warn("Could not read shared expedition sites", error);
        }
        return List.copyOf(points);
    }

    static List<BlockPos> personalPads(ServerPlayer pilot, ResourceKey<Level> dimension, int tier) {
        var data = pilot.getPersistentData().m_128469_(Player.PERSISTED_NBT_TAG);
        return readEntries(data.m_128437_(WAYPOINTS, 10)).stream()
            .filter(point -> point.dimension().equals(dimension) && point.tier() == tier)
            .map(PadPoint::pos).limit(3).toList();
    }

    private static List<PadPoint> known(ServerPlayer pilot, Rocket ship) {
        var points = readEntries(pilot.getPersistentData().m_128469_(Player.PERSISTED_NBT_TAG).m_128437_(WAYPOINTS, 10));
        if (pilot.m_20194_() != null) {
            var resources = pilot.m_20194_().m_177941_();
            for (var point : SHARED_SITES.computeIfAbsent(resources, FlightNavigation::sharedSites)) {
                int index = 0;
                while (index < points.size() && !point.sameSite(points.get(index))) index++;
                if (index == points.size()) {
                    if (points.size() < PAD_LIMIT) points.add(point);
                } else if (points.get(index).name().isBlank()) {
                    points.set(index, point);
                }
            }
        }
        if (ship != null && pilot.m_20194_() != null) {
            for (ServerLevel world : pilot.m_20194_().m_129785_()) {
                if (points.size() >= PAD_LIMIT) break;
                var pad = Spaceport.knownPad(ship, world);
                if (pad == null) continue;
                var point = new PadPoint(world.m_46472_(), pad, ship.tier(), "");
                if (points.stream().noneMatch(point::sameSite)) points.add(point);
            }
        }
        return List.copyOf(points);
    }

    private static void choosePad(ServerPlayer pilot, PadPoint requested) {
        if (!(pilot.f_36096_ instanceof PlanetsMenu menu) || !(pilot.m_20202_() instanceof Rocket ship)
            || !Spaceport.usesSpaceport(ship) || !ship.hasLaunched() || TierOneLanding.isDescending(ship)
            || ship.m_146895_() != pilot || pilot.m_20194_() == null) return;
        var planet = AdAstraData.planets().get(requested.dimension());
        if (planet == null || planet.tier() > ship.tier()
            || menu.disabledPlanets().contains(requested.dimension().m_135782_()) || !ModUtils.canTeleportToPlanet(pilot, planet)) return;
        var target = pilot.m_20194_().m_129880_(requested.dimension());
        if (target == null) return;
        if (planet.isSpace() && requested.tier() <= 0) return;
        if (requested.tier() == -1) {
            TierOneLanding.land(pilot, target, net.minecraft.world.phys.Vec3.m_82512_(menu.getLandingPos(requested.dimension(), true)));
            return;
        }
        if (requested.tier() != 0 && requested.tier() != ship.tier()) return;
        if (known(pilot, ship).stream().noneMatch(requested::sameSite)) return;
        if (requested.tier() == 0) TierOneLanding.landNearBeacon(pilot, target, requested.pos());
        else TierOneLanding.landAtPad(pilot, target, requested.pos());
    }

    private static void writeSnapshot(Snapshot snapshot, FriendlyByteBuf buffer) {
        var plan = snapshot.planning();
        buffer.writeBoolean(plan != null);
        if (plan != null) {
            buffer.m_130130_(plan.tier());
            buffer.m_130083_(plan.fuelName());
            buffer.m_130130_(plan.fuel());
            buffer.m_130130_(plan.cost());
            buffer.m_130130_(plan.oxygen());
            buffer.writeBoolean(plan.ship());
        }
        buffer.m_130130_(snapshot.pads().size());
        for (var point : snapshot.pads()) writePad(buffer, point);
        buffer.m_130130_(snapshot.history().size());
        for (var point : snapshot.history()) writePad(buffer, point);
        buffer.m_130130_(snapshot.disabled().size());
        for (var id : snapshot.disabled()) buffer.m_130085_(id);
    }

    private static Snapshot readSnapshot(FriendlyByteBuf buffer) {
        var plan = buffer.readBoolean() ? new Planning(buffer.m_130242_(), buffer.m_130238_(), buffer.m_130242_(),
            buffer.m_130242_(), buffer.m_130242_(), buffer.readBoolean()) : null;
        int size = buffer.m_130242_();
        if (size < 0 || size > PAD_LIMIT) throw new IllegalArgumentException("Invalid spaceport waypoint count");
        var points = new ArrayList<PadPoint>(size);
        for (int i = 0; i < size; i++) points.add(readPad(buffer));
        int count = buffer.m_130242_();
        if (count < 0 || count > 12) throw new IllegalArgumentException("Invalid flight history count");
        var history = new ArrayList<PadPoint>(count);
        for (int i = 0; i < count; i++) history.add(readPad(buffer));
        int blocked = buffer.m_130242_();
        if (blocked < 0 || blocked > 1024) throw new IllegalArgumentException("Invalid disabled planet count");
        var disabled = new java.util.HashSet<ResourceLocation>();
        for (int i = 0; i < blocked; i++) disabled.add(buffer.m_130281_());
        return new Snapshot(plan, List.copyOf(points), List.copyOf(history), Set.copyOf(disabled));
    }

    private static void writePad(FriendlyByteBuf buffer, PadPoint point) {
        buffer.m_130085_(point.dimension().m_135782_());
        buffer.m_130064_(point.pos());
        buffer.m_130130_(point.tier());
        buffer.m_130072_(point.name(), 80);
    }

    private static PadPoint readPad(FriendlyByteBuf buffer) {
        return new PadPoint(ResourceKey.m_135785_(Registries.f_256858_, buffer.m_130281_()), buffer.m_130135_(), buffer.m_130242_(), buffer.m_130136_(80));
    }

    static void request(PadPoint point) {
        CHANNEL.sendToServer(new RouteRequest(point));
    }

    static void cancel() { CHANNEL.sendToServer(new RouteCancel()); }

    static void requestAutomatic(ResourceKey<Level> destination) {
        request(new PadPoint(destination, BlockPos.f_121853_, -1, ""));
    }

    static void notice(ServerPlayer pilot, Component text, boolean pending) {
        CHANNEL.send(PacketDistributor.PLAYER.with(() -> pilot), new RouteNotice(text, pending));
        pilot.m_5661_(text, true);
    }

    private static Component tr(String key) {
        return Component.m_237115_("gui.gregsingularity.navigation." + key);
    }

    record Planning(int tier, Component fuelName, int fuel, int cost, int oxygen, boolean ship) {}
    record PadPoint(ResourceKey<Level> dimension, BlockPos pos, int tier, String name) {
        boolean sameSite(PadPoint other) {
            return dimension.equals(other.dimension) && pos.equals(other.pos) && tier == other.tier;
        }
    }
    private record Snapshot(Planning planning, List<PadPoint> pads, List<PadPoint> history, Set<ResourceLocation> disabled) {}
    private record RouteRequest(PadPoint pad) {}
    private record RouteCancel() {}
    private record RouteNotice(Component text, boolean pending) {}

    static final class Client {
        private static List<PadPoint> pads = List.of(), history = List.of();
        private static final java.util.LinkedHashSet<ResourceLocation> FAVORITES = new java.util.LinkedHashSet<>();
        private static boolean loaded;

        static List<PadPoint> pads() { return pads; }
        static List<PadPoint> history() { return history; }

        static boolean favorite(ResourceKey<Level> dimension) {
            loadFavorites();
            return FAVORITES.contains(dimension.m_135782_());
        }

        static void toggleFavorite(ResourceKey<Level> dimension) {
            loadFavorites();
            var id = dimension.m_135782_();
            if (!FAVORITES.remove(id)) {
                if (FAVORITES.size() >= 32) FAVORITES.remove(FAVORITES.iterator().next());
                FAVORITES.add(id);
            }
            try {
                java.nio.file.Files.write(favoriteFile(), FAVORITES.stream().map(Object::toString).toList());
            } catch (java.io.IOException error) {
                com.mojang.logging.LogUtils.getLogger().warn("Could not save flight favorites", error);
            }
        }

        private static void loadFavorites() {
            if (loaded) return;
            loaded = true;
            var file = favoriteFile();
            if (!java.nio.file.Files.isRegularFile(file)) return;
            try (var lines = java.nio.file.Files.lines(file)) {
                lines.limit(32).map(ResourceLocation::m_135820_).filter(java.util.Objects::nonNull).forEach(FAVORITES::add);
            } catch (java.io.IOException error) {
                com.mojang.logging.LogUtils.getLogger().warn("Could not load flight favorites", error);
            }
        }

        private static java.nio.file.Path favoriteFile() {
            return net.minecraft.client.Minecraft.m_91087_().f_91069_.toPath().resolve("config/gregsingularity-flight-favorites.txt");
        }

        static void notice(RouteNotice notice) {
            var mc = net.minecraft.client.Minecraft.m_91087_();
            if (mc.f_91080_ instanceof SolarNavigationScreen screen) screen.setRouteNotice(notice.text(), notice.pending());
        }

        static void accept(Snapshot snapshot) {
            var mc = net.minecraft.client.Minecraft.m_91087_();
            if (mc.f_91074_ == null) return;
            pads = snapshot.pads();
            history = snapshot.history();
            if (snapshot.planning() == null) return;
            var player = mc.f_91074_;
            var menu = new PlanetsMenu(0, player.m_150109_(), snapshot.disabled(), Map.of(),
                new Object2BooleanOpenHashMap<>(), Set.of());
            mc.m_91152_(new SolarNavigationScreen(menu, player, tr("preflight"), snapshot.planning()));
        }
    }
}
