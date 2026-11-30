package gtibd.addon;

import com.mojang.logging.LogUtils;
import earth.terrarium.adastra.api.planets.PlanetApi;
import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.menus.PlanetsMenu;
import earth.terrarium.adastra.common.utils.KeybindManager;
import earth.terrarium.adastra.common.utils.PlatformUtils;
import earth.terrarium.adastra.mixins.common.LivingEntityAccessor;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.TicketType;
import net.minecraft.world.level.ChunkPos;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.server.ServerStoppedEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraft.core.Direction;
import net.minecraft.world.level.block.MagmaBlock;
import net.minecraft.world.phys.AABB;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.util.Mth;
import net.minecraft.world.level.levelgen.Heightmap;
import net.minecraft.world.level.portal.PortalInfo;
import net.minecraft.world.phys.Vec3;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class TierOneLanding {
    private static final org.slf4j.Logger LOG = LogUtils.getLogger();
    private static final int MIN_DROP = 20, MAX_DROP = 55;
    private static final int[] SEARCH_DISTANCES = {36, 96};
    private static final TicketType<UUID> LANDING_TICKET = TicketType.m_9462_("gregsingularity_landing", UUID::compareTo);
    private static final Map<UUID, LandingJob> LANDINGS = new LinkedHashMap<>();
    private static final int DESCENT = -3;
    private static final int BRAKING = -4;
    private static final String APPROACH_SPEED = "GregSingularityTierOneApproachSpeed";
    private static final String BRAKE_RELEASE = "GregSingularityTierOneBrakeRelease";
    private static final String HOLD = "GregSingularityTierOneApproachHold";
    private static final String RETRY = "GregSingularityLandingRetry";
    private static final String APPROACH = "GregSingularityTierOneApproach";
    private static final String TOUCHDOWN = "GregSingularityTierOneTouchdown";

    private TierOneLanding() {}

    public static boolean land(ServerPlayer pilot, ServerLevel target, Vec3 hint) {
        return begin(pilot, target, hint, null, true, false);
    }

    static void landAtPad(ServerPlayer pilot, ServerLevel target, BlockPos pad) {
        begin(pilot, target, Vec3.m_82512_(pad), pad, false, false);
    }

    static void landNearBeacon(ServerPlayer pilot, ServerLevel target, BlockPos beacon) {
        begin(pilot, target, Vec3.m_82512_(beacon), null, false, true);
    }

    private static boolean begin(ServerPlayer pilot, ServerLevel target, Vec3 hint, BlockPos exactPad, boolean preferKnown, boolean beacon) {
        if (!(pilot.m_20202_() instanceof Rocket rocket) || !Spaceport.usesSpaceport(rocket)) return false;
        var dimension = target.m_46472_();
        var planet = PlanetApi.API.getPlanet(dimension);
        if (planet != null && planet.isSpace() && exactPad == null) return false;
        if (!rocket.hasLaunched() || isDescending(rocket)) return true;
        if (LANDINGS.containsKey(pilot.m_20148_())) return true;
        if (LANDINGS.size() >= 4) {
            FlightNavigation.notice(pilot, message("busy"), false);
            return true;
        }
        LANDINGS.put(pilot.m_20148_(), new LandingJob(pilot, rocket, target, hint, exactPad, preferKnown, beacon));
        FlightNavigation.notice(pilot, message("searching"), true);
        return true;
    }

    static void cancel(ServerPlayer pilot) {
        var job = LANDINGS.get(pilot.m_20148_());
        if (job == null || job.pilot != pilot) return;
        LANDINGS.remove(pilot.m_20148_());
        job.release();
        FlightNavigation.notice(pilot, message("cancelled"), false);
    }

    private record SearchPoint(BlockPos pos, boolean padOnly) {}

    private static final class LandingJob {
        final ServerPlayer pilot;
        final Rocket ship;
        final ServerLevel target;
        final BlockPos exact;
        final boolean beacon;
        final List<SearchPoint> anchors;
        int cursor;
        ChunkPos ticket;
        long requested;

        LandingJob(ServerPlayer pilot, Rocket ship, ServerLevel target, Vec3 hint, BlockPos exact, boolean preferKnown, boolean beacon) {
            this.pilot = pilot;
            this.ship = ship;
            this.target = target;
            this.exact = exact;
            this.beacon = beacon;
            var preferred = new LinkedHashSet<BlockPos>();
            if (exact != null) preferred.add(exact);
            else if (preferKnown) {
                var previous = Spaceport.knownPad(ship, target);
                if (previous != null) preferred.add(previous);
                preferred.addAll(FlightNavigation.personalPads(pilot, target.m_46472_(), ship.tier()));
            }
            var options = new LinkedHashSet<SearchPoint>();
            for (var pad : preferred) options.add(new SearchPoint(pad, true));
            if (exact == null) {
                if (!preferred.isEmpty()) options.add(new SearchPoint(preferred.iterator().next(), false));
                var point = BlockPos.m_274561_(hint.f_82479_, hint.f_82480_, hint.f_82481_);
                options.add(new SearchPoint(point, false));
                for (int distance : SEARCH_DISTANCES) {
                    if (beacon && distance > SEARCH_DISTANCES[0]) break;
                    options.add(new SearchPoint(point.m_7918_(distance, 0, 0), false));
                    options.add(new SearchPoint(point.m_7918_(-distance, 0, 0), false));
                    options.add(new SearchPoint(point.m_7918_(0, 0, distance), false));
                    options.add(new SearchPoint(point.m_7918_(0, 0, -distance), false));
                }
                if (!beacon) options.add(new SearchPoint(target.m_220360_(), false));
            }
            anchors = List.copyOf(options);
        }

        boolean advance(long now) {
            if (pilot.m_20202_() != ship || !pilot.m_6084_() || !ship.hasLaunched()
                    || isDescending(ship) || ship.m_9236_().m_5776_()) {
                release();
                return true;
            }
            if (cursor >= anchors.size()) {
                FlightNavigation.notice(pilot, exact == null ? message("no_site") : message("pad_unavailable"), false);
                LOG.warn("No unobstructed landing site in {} for {}", target.m_46472_().m_135782_(), pilot.m_7755_().getString());
                return true;
            }
            var point = anchors.get(cursor);
            BlockPos anchor = point.pos();
            if (ticket == null) {
                ticket = new ChunkPos(anchor);
                target.m_7726_().m_8387_(LANDING_TICKET, ticket, 1, pilot.m_20148_());
                requested = now;
                return false;
            }
            if (!ready(target, ticket)) {
                if (now - requested <= 250) return false;
                release();
                cursor++;
                return false;
            }
            if (beacon && cursor == 0 && !target.m_8055_(anchor).m_60713_(Spaceport.BEACON.get())) {
                release();
                FlightNavigation.notice(pilot, Component.m_237115_("gui.gregsingularity.navigation.beacon_missing"), false);
                return true;
            }
            Site site = padSite(target, ship, anchor);
            if (site == null && !point.padOnly())
                site = chooseLoadedSite(target, ship, anchor.m_123341_(), anchor.m_123343_());
            if (site == null) {
                release();
                cursor++;
                return false;
            }
            try {
                arrive(pilot, ship, target, site);
            } finally {
                release();
            }
            return true;
        }

        void release() {
            if (ticket == null) return;
            target.m_7726_().m_8438_(LANDING_TICKET, ticket, 1, pilot.m_20148_());
            ticket = null;
        }
    }

    private static boolean ready(ServerLevel level, ChunkPos anchor) {
        for (int dz = -1; dz <= 1; dz++) for (int dx = -1; dx <= 1; dx++) {
            if (level.m_7726_().m_7131_(anchor.f_45578_ + dx, anchor.f_45579_ + dz) == null) return false;
        }
        return true;
    }

    @SubscribeEvent
    public static void searchOnTick(TickEvent.ServerTickEvent event) {
        if (event.phase != TickEvent.Phase.END || LANDINGS.isEmpty()) return;
        for (var it = LANDINGS.values().iterator(); it.hasNext();) {
            var job = it.next();
            if (job.pilot.m_20194_() != event.getServer()) continue;
            try {
                if (job.advance(event.getServer().m_129921_())) it.remove();
            } catch (RuntimeException error) {
                job.release();
                it.remove();
                FlightNavigation.notice(job.pilot, message("transfer_failed"), false);
                LOG.error("Landing survey failed in {}", job.target.m_46472_().m_135782_(), error);
            }
        }
    }

    @SubscribeEvent
    public static void serverStopped(ServerStoppedEvent event) {
        LANDINGS.values().removeIf(job -> {
            if (job.target.m_7654_() != event.getServer()) return false;
            return true;
        });
    }

    private static boolean arrive(ServerPlayer pilot, Rocket rocket, ServerLevel target, Site site) {
        var origin = (ServerLevel) rocket.m_9236_();
        var dimension = target.m_46472_();
        var departure = new PortalInfo(rocket.m_20182_(), rocket.m_20184_(), rocket.m_146908_(), rocket.m_146909_());
        Vec3 ground = site.position();
        var start = new Vec3(ground.f_82479_, ground.f_82480_ + site.drop(), ground.f_82481_);
        float heading = site.heading();
        if (origin == target) {
            rocket.m_6034_(start.f_82479_, start.f_82480_, start.f_82481_);
            rocket.m_146922_(heading);
            rocket.m_146926_(0);
            prepareApproach(rocket, site);
            closeNavigation(pilot);
            LOG.info("Rocket descent in {} at {}. Passenger mounted: true", dimension.m_135782_(), site);
            return true;
        }
        pilot.m_8127_();
        if (!(PlatformUtils.teleportToDimension(rocket, target, new PortalInfo(start, Vec3.f_82478_, heading, 0))
                instanceof Rocket arriving)) {
            LOG.warn("Rocket: rocket transfer to {} was rejected", dimension.m_135782_());
            pilot.m_20329_(rocket);
            FlightNavigation.notice(pilot, message("transfer_failed"), false);
            return true;
        }
        prepareApproach(arriving, site);
        var pilotStart = new Vec3(start.f_82479_, start.f_82480_ + FieldworkSpace.airframe(rocket).seatHeight(),
            start.f_82481_);
        var transferred = PlatformUtils.teleportToDimension(pilot, target,
            new PortalInfo(pilotStart, Vec3.f_82478_, heading, 0));
        if (!(transferred instanceof ServerPlayer passenger) || passenger.m_9236_() != target) {
            var data = arriving.getPersistentData();
            data.m_128473_(APPROACH);
            data.m_128473_(TOUCHDOWN);
            data.m_128473_(HOLD);
            data.m_128473_(APPROACH_SPEED);
            LOG.warn("Rocket: passenger transfer to {} was rejected", dimension.m_135782_());
            if (PlatformUtils.teleportToDimension(arriving, origin, departure) instanceof Rocket restored) {
                restored.m_20088_().m_135381_(Rocket.LAUNCH_TICKS, -1);
                pilot.m_20329_(restored);
            }
            pilot.m_5661_(message("transfer_failed"), true);
            return true;
        }
        boolean boarded = passenger.m_7998_(arriving, true);
        if (boarded) closeNavigation(passenger);
        LOG.info("Rocket descent in {} at {}. Passenger mounted: {}", dimension.m_135782_(), site, boarded);
        return true;
    }

    private static void closeNavigation(ServerPlayer pilot) {
        if (pilot.f_36096_ instanceof PlanetsMenu) pilot.m_6915_();
    }

    private static void prepareApproach(Rocket rocket, Site site) {
        var data = rocket.getPersistentData();
        data.m_128379_(APPROACH, true);
        data.m_128347_(TOUCHDOWN, site.position().f_82480_);
        data.m_128405_(HOLD, 42);
        data.m_128473_(RETRY);
        data.m_128473_(BRAKE_RELEASE);
        data.m_128347_(APPROACH_SPEED, 0);
        rocket.m_20256_(Vec3.f_82478_);
        syncApproach(rocket, false);
    }

    private record Site(Vec3 position, float heading, int drop) {}

    private static Site chooseLoadedSite(ServerLevel level, Rocket ship, int x, int z) {
        // Inspect each loaded column once. Never request chunks just to look for launch pads.
        for (int dx = -20; dx <= 20; dx++) {
            for (int dz = -20; dz <= 20; dz++) {
                int px = x + dx, pz = z + dz;
                if (!level.m_7232_(px >> 4, pz >> 4)) continue;
                int y = ground(level, px, pz);
                var pos = new BlockPos(px, y - 1, pz);
                if (Spaceport.compatible(level, pos, ship.tier()) == null) continue;
                Site site = padSite(level, ship, pos);
                if (site != null) return site;
            }
        }
        var planet = PlanetApi.API.getPlanet(level.m_46472_());
        return planet != null && planet.isSpace() ? null : searchTerrain(level, ship, x, z, 21, 3);
    }

    private static Site searchTerrain(ServerLevel level, Rocket ship, int x, int z, int limit, int stride) {
        for (int radius = 0; radius <= limit; radius += stride) {
            for (int dx = -radius; dx <= radius; dx += stride) {
                for (int dz = -radius; dz <= radius; dz += stride) {
                    if (Math.max(Math.abs(dx), Math.abs(dz)) != radius) continue;
                    int px = x + dx, pz = z + dz;
                    if (!level.m_6857_().m_61937_(new BlockPos(px, level.m_141937_(), pz))) continue;
                    Site site = fieldSite(level, ship, px, pz);
                    if (site != null) return site;
                }
            }
        }
        return null;
    }

    private static Site padSite(ServerLevel level, Rocket ship, BlockPos pad) {
        if (Spaceport.compatible(level, pad, ship.tier()) == null) return null;
        double x = pad.m_123341_() + .5, y = pad.m_123342_() + Spaceport.DECK_Y, z = pad.m_123343_() + .5;
        var front = level.m_8055_(pad).m_61143_(Spaceport.FACING);
        return approach(level, ship, x, y, z, front.m_122435_());
    }

    private static Site fieldSite(ServerLevel level, Rocket ship, int x, int z) {
        int margin = (int) Math.ceil(ship.m_20205_() * .5) + 3;
        for (int cx = (x - margin) >> 4; cx <= (x + margin) >> 4; cx++)
            for (int cz = (z - margin) >> 4; cz <= (z + margin) >> 4; cz++)
                if (level.m_7726_().m_7131_(cx, cz) == null) return null;
        int center = ground(level, x, z);
        if (center <= level.m_141937_() || !solidGround(level, x, center, z)) return null;
        int top = center;
        int radius = (int) Math.ceil(ship.m_20205_() / 2f - .5f);
        for (int dx = -radius; dx <= radius; dx++) {
            for (int dz = -radius; dz <= radius; dz++) {
                top = Math.max(top, ground(level, x + dx, z + dz));
                if (top > center + 1) return null;
            }
        }
        var fit = SpaceportFittings.BY_TIER[ship.tier() - 1];
        Direction first = Direction.m_122364_(ship.m_146908_());
        for (int side = 0; side < 4; side++) {
            float heading = first.m_122435_();
            boolean supported = true;
            for (int foot = 0; foot < fit.feet(); foot++) {
                double angle = Math.toRadians(fit.azimuth() + foot * 360.0 / fit.feet() - heading);
                int px = Mth.m_14107_(x + .5 + Math.sin(angle) * (fit.contact() - .14));
                int pz = Mth.m_14107_(z + .5 + Math.cos(angle) * (fit.contact() - .14));
                int ground = ground(level, px, pz);
                if (ground < top - 1 || ground > top || !solidGround(level, px, ground, pz)) {
                    supported = false;
                    break;
                }
            }
            if (supported) return approach(level, ship, x + .5, top, z + .5, heading);
            first = first.m_122427_();
        }
        return null;
    }

    private static boolean solidGround(ServerLevel level, int x, int y, int z) {
        var floor = new BlockPos(x, y - 1, z);
        var block = level.m_8055_(floor);
        return y > level.m_141937_() && block.m_60783_(level, floor, Direction.UP)
            && !(block.m_60734_() instanceof MagmaBlock) && level.m_6425_(floor).m_76178_();
    }

    private static Site approach(ServerLevel level, Rocket ship, double x, double y, double z, float heading) {
        var planet = PlanetApi.API.getPlanet(level.m_46472_());
        boolean orbital = planet != null && planet.isSpace();
        int drop = Math.min(orbital ? 22 : MAX_DROP, (int) Math.floor(level.m_151558_() - y - ship.m_20206_() - 2));
        if (drop < (orbital ? 9 : MIN_DROP)) return null;
        double top = y + drop + ship.m_20206_(), half = ship.m_20205_() / 2d;
        var column = new AABB(x - half, y, z - half, x + half, top, z + half);
        if (!Spaceport.clearShaft(level, ship, x, y, z, top)
                || !level.m_6443_(Rocket.class, column, other -> other != ship).isEmpty()) return null;
        return new Site(new Vec3(x, y, z), heading, drop);
    }

    private static int ground(ServerLevel level, int x, int z) {
        return level.m_6325_(x >> 4, z >> 4).m_5885_(Heightmap.Types.MOTION_BLOCKING_NO_LEAVES, x & 15, z & 15) + 1;
    }

    private static Component message(String key) {
        return Component.m_237115_("message.gregsingularity.landing." + key);
    }

    static boolean isDescending(Rocket ship) {
        return ship.launchTicks() == DESCENT || ship.launchTicks() == BRAKING ||
            (!ship.m_9236_().m_5776_() && ship.getPersistentData().m_128471_(APPROACH));
    }

    public static boolean hasServerControlledDescent(Rocket ship) {
        return Spaceport.usesSpaceport(ship) && isDescending(ship);
    }

    static boolean isBraking(Rocket ship) {
        return ship.launchTicks() == BRAKING;
    }

    static boolean waitingForBrakeRelease(Rocket ship) {
        var data = ship.getPersistentData();
        if (!data.m_128471_(BRAKE_RELEASE)) return false;
        if (ship.m_6688_() instanceof ServerPlayer pilot && brakePressed(pilot)) return true;
        data.m_128473_(BRAKE_RELEASE);
        return false;
    }

    private static boolean brakePressed(ServerPlayer pilot) {
        return KeybindManager.jumpDown(pilot) || ((LivingEntityAccessor) pilot).isJumping();
    }

    // The vanilla rocket still runs its vehicle tick, tracking and fuel sync during descent.
    public static boolean tick(Rocket ship) {
        if (!hasServerControlledDescent(ship)) return false;
        var world = ship.m_9236_();
        if (world.m_5776_()) {
            ship.m_20256_(Vec3.f_82478_);
            if (isBraking(ship) || ship.f_19797_ % 3 == 0) ship.spawnRocketParticles();
            return true;
        }
        var data = ship.getPersistentData();
        if (!data.m_128471_(APPROACH)) return false;
        var passenger = ship.m_146895_();
        boolean braking = passenger instanceof ServerPlayer pilot && brakePressed(pilot);
        syncApproach(ship, braking);
        // The server moves the craft directly, without an impact or engine damage on the landing path.
        ship.f_19789_ = 0;
        for (var rider : ship.m_20197_()) rider.f_19789_ = 0;
        ship.m_20256_(Vec3.f_82478_);
        int hold = data.m_128451_(HOLD);
        if (hold > 0) {
            data.m_128405_(HOLD, hold - 1);
            return true;
        }
        double floor = data.m_128459_(TOUCHDOWN);
        double remaining = ship.m_20186_() - floor;
        if (remaining <= .12) {
            var level = (ServerLevel) world;
            if (!touchdownSupported(level, ship, floor) || !safeDescentStep(level, ship, floor))
                return divert(ship, level);
            ship.m_6034_(ship.m_20185_(), floor, ship.m_20189_());
            ship.m_6858_(true);
            ship.m_20088_().m_135381_(Rocket.HAS_LAUNCHED, false);
            ship.m_20088_().m_135381_(Rocket.LAUNCH_TICKS, -1);
            data.m_128473_(APPROACH);
            data.m_128473_(HOLD);
            data.m_128473_(APPROACH_SPEED);
            data.m_128473_(RETRY);
            data.m_128379_(BRAKE_RELEASE, braking);
            Spaceport.alignDocked(ship);
            if (passenger instanceof ServerPlayer pilot) {
                FlightNavigation.recordLanding(pilot, ship.m_20183_(), ship.tier());
                if (Spaceport.compatible(world, ship.m_20183_(), ship.tier()) == null)
                    pilot.m_5661_(message("field_landed"), true);
            }
            LOG.info("Rocket touchdown in {} at {}", world.m_46472_().m_135782_(), ship.m_20182_());
            return true;
        }
        double targetSpeed = Math.max(.08, Math.min(braking ? .25 : .82, remaining * .15));
        double currentSpeed = data.m_128459_(APPROACH_SPEED);
        double speed = currentSpeed + Mth.m_14008_(targetSpeed - currentSpeed, -.10, .06);
        double nextY = ship.m_20186_() - Math.min(remaining, speed);
        var level = (ServerLevel) world;
        if (!safeDescentStep(level, ship, nextY)) return divert(ship, level);
        data.m_128347_(APPROACH_SPEED, speed);
        ship.m_6034_(ship.m_20185_(), nextY, ship.m_20189_());
        return true;
    }

    private static boolean touchdownSupported(ServerLevel level, Rocket ship, double floor) {
        BlockPos pos = BlockPos.m_274561_(ship.m_20185_(), floor, ship.m_20189_());
        if (Math.abs(floor - pos.m_123342_() - Spaceport.DECK_Y) < .01)
            return Spaceport.compatible(level, pos, ship.tier()) != null;
        return solidGround(level, pos.m_123341_(), pos.m_123342_(), pos.m_123343_())
            || solidGround(level, pos.m_123341_(), pos.m_123342_() - 1, pos.m_123343_());
    }

    private static boolean safeDescentStep(ServerLevel level, Rocket ship, double nextY) {
        double x = ship.m_20185_(), z = ship.m_20189_();
        if (!Spaceport.clearShaft(level, ship, x, nextY, z, Math.max(nextY, ship.m_20186_()) + .03)) return false;
        double radius = ship.m_20205_() * .5;
        var occupied = new AABB(x - radius, nextY, z - radius, x + radius, ship.m_20186_() + ship.m_20206_(), z + radius);
        return level.m_6443_(Rocket.class, occupied, other -> other != ship).isEmpty();
    }

    private static boolean divert(Rocket ship, ServerLevel level) {
        var data = ship.getPersistentData();
        long now = level.m_46467_();
        if (now < data.m_128454_(RETRY)) return true;
        var near = ship.m_20183_();
        var alternate = chooseLoadedSite(level, ship, near.m_123341_(), near.m_123343_());
        if (alternate == null) {
            data.m_128356_(RETRY, now + 60);
            if (ship.m_6688_() instanceof ServerPlayer pilot) pilot.m_5661_(message("holding"), true);
            return true;
        }
        var position = alternate.position();
        ship.m_6034_(position.f_82479_, position.f_82480_ + alternate.drop(), position.f_82481_);
        ship.m_146922_(alternate.heading());
        prepareApproach(ship, alternate);
        if (ship.m_6688_() instanceof ServerPlayer pilot) pilot.m_5661_(message("diverted"), true);
        LOG.info("Diverted a blocked rocket approach in {} to {}", level.m_46472_().m_135782_(), position);
        return true;
    }

    private static void syncApproach(Rocket ship, boolean braking) {
        var state = ship.m_20088_();
        state.m_135381_(Rocket.HAS_LAUNCHED, true);
        state.m_135381_(Rocket.IS_LAUNCHING, false);
        state.m_135381_(Rocket.LAUNCH_TICKS, braking ? BRAKING : DESCENT);
    }
}
