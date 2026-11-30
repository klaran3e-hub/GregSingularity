package gtibd.addon;

import com.mojang.blaze3d.systems.RenderSystem;
import earth.terrarium.adastra.api.planets.Planet;
import earth.terrarium.adastra.client.screens.PlanetsScreen;
import earth.terrarium.adastra.common.constants.PlanetConstants;
import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import earth.terrarium.adastra.common.menus.PlanetsMenu;
import earth.terrarium.adastra.common.planets.AdAstraData;
import gtibd.addon.compat.feedback.Sounds;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.player.AbstractClientPlayer;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.ChunkPos;
import org.joml.Quaternionf;

public final class SolarNavigationScreen extends PlanetsScreen {
    public interface NativeSelection {
        Planet gsSelectedPlanet();
        ResourceLocation gsSelectedSystem();
        void gsSelect(Planet planet);
    }

    private static final int TILE = 64, FRAMES = 8, MAP_TOP = 54;
    private static final int INK = 0xffd9e4e6, MUTED = 0xff97acb9, GREEN = 0xff86d9bf, AMBER = 0xfff6bb73;
    private static final int EDGE = 0xff29414c, PANEL = 0xf0101a24;
    private static final double TILT = .46;
    private static final ResourceLocation STARS = texture("stars"), ORBITS = texture("orbits");

    private static final Body SUN = new Body("sun", 0, .259, 0, 0, null, null);
    private static final Body PROXIMA = new Body("proxima", 0, .235, 0, 0, null, null);
    private static final ResourceLocation TAU_CETI = new ResourceLocation("zero_shift", "tau_ceti");
    private static final ResourceLocation EPSILON_ERIDANI = new ResourceLocation("zero_shift", "epsilon_eridani");
    private static final List<SystemView> SYSTEMS = List.of(
        new SystemView(PlanetConstants.SOLAR_SYSTEM, "solar", SUN, 0xff756447),
        new SystemView(PlanetConstants.PROXIMA_CENTAURI, "proxima", PROXIMA, 0xff995f49),
        new SystemView(TAU_CETI, "tau_ceti", new Body("tau_ceti", 0, .245, 0, 0, null, null), 0xff799a93),
        new SystemView(EPSILON_ERIDANI, "epsilon_eridani",
            new Body("epsilon_eridani", 0, .254, 0, 0, null, null), 0xffa8754d));
    private static final List<BeltRock> BELT = buildBelt();
    private static final List<Body> BODIES = List.of(
        new Body("mercury", .18, .085, 2.83, .048, Planet.MERCURY, null),
        new Body("venus", .27, .115, 1.11, .035, Planet.VENUS, null),
        new Body("earth", .37, .14, -.55, .027, Level.f_46428_, null),
        new Body("moon", .147, .066, 2.2, .20, Planet.MOON, "earth"),
        new Body("mars", .46, .103, 3.55, .021, Planet.MARS, null),
        new Body("ceres", .52, .075, 1.46, .016, dimension("zero_shift:ceres"), null),
        new Body("jupiter", .57, .227, -.93, .013, null, null),
        new Body("europa", .175, .073, 2.89, .16, dimension("zero_shift:europa"), "jupiter"),
        new Body("saturn", .69, .269, 2.55, .011, null, null),
        new Body("titan", .192, .085, -.66, .12, dimension("zero_shift:titan"), "saturn"),
        new Body("uranus", .81, .144, 1.47, .009, null, null),
        new Body("neptune", .94, .142, -.23, .007, null, null),
        new Body("haumea", 1, .047, 4.01, .005, null, null),
        new Body("makemake", 1.06, .052, 2.22, .004, null, null),
        new Body("eris", 1.13, .05, .51, .003, null, null));
    private static final Body GLACIO = new Body("glacio", .58, .19, -.47, .034, Planet.GLACIO, null);

    private final List<Globe> targets = new ArrayList<>();
    private final List<Target> controls = new ArrayList<>();
    private final List<Bounds> occupied = new ArrayList<>();
    private long lastPaint = System.nanoTime();
    private double chartTime;
    private final PlanetsMenu menu;
    private final FlightNavigation.Planning planning;
    private final List<Body> additional;
    private ResourceLocation system = PlanetConstants.SOLAR_SYSTEM, nativeSystem;
    private Planet nativePlanet;
    private Body selected, focus;
    private Component routeNotice;
    private boolean waitingForSite;
    private int chartLeft, chartRight, chartBottom, mouseX, mouseY;
    private double turn, zoom = 1, panX, panY;
    private boolean orbit, searchOpen, slow;
    private String search = "";
    private int resultIndex, arrivalIndex, keyboardFocus = -1;
    private SearchFilter filter = SearchFilter.ALL;

    SolarNavigationScreen(PlanetsMenu menu, AbstractClientPlayer pilot, Component title, FlightNavigation.Planning planning) {
        super(menu, pilot.m_150109_(), title);
        this.menu = menu;
        this.planning = planning;
        this.additional = AdAstraData.planets().values().stream().filter(planet -> !planet.isSpace())
            .filter(planet -> !planet.dimension().equals(GLACIO.dimension) && BODIES.stream()
                .noneMatch(body -> planet.dimension().equals(body.dimension)))
            .sorted(Comparator.comparing(planet -> planet.dimension().m_135782_().toString()))
            .map(SolarNavigationScreen::additionalBody)
            .toList();
        var local = AdAstraData.planets().get(pilot.m_9236_().m_46472_());
        if (local != null) system = local.solarSystem();
    }

    private static Body additionalBody(Planet planet) {
        String key = planet.dimension().m_135782_().m_135815_();
        var entry = expedition(planet.dimension());
        if (entry != null)
            return new Body(key, entry.radius(), entry.size(), entry.phase(),
                .027 / Math.sqrt(entry.radius()), planet.dimension(), null);
        return new Body(key, .96, .085, Math.floorMod(planet.dimension().hashCode(), 32) * Math.PI / 16,
            .009, planet.dimension(), null, texture("minor"));
    }

    private static ExpeditionCatalog.Entry expedition(ResourceKey<Level> dimension) {
        if (dimension == null || !dimension.m_135782_().m_135827_().equals("zero_shift")) return null;
        String name = dimension.m_135782_().m_135815_();
        for (var entry : ExpeditionCatalog.WORLDS) if (entry.name().equals(name)) return entry;
        return null;
    }

    private NativeSelection nativeMap() {
        return (NativeSelection) (PlanetsScreen) this;
    }

    @Override
    public void m_88315_(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
        this.mouseX = mouseX;
        this.mouseY = mouseY;
        int width = graphics.m_280182_(), height = graphics.m_280206_();
        boolean compact = planning != null || width < 440;
        if (compact) graphics.m_280509_(0, 0, width, height, 0xff09101a);
        else super.m_88315_(graphics, mouseX, mouseY, partialTick);

        var stock = nativeMap();
        var fromList = stock.gsSelectedPlanet();
        var fromSystem = stock.gsSelectedSystem();
        if (planning == null && fromPlanetChanged(fromList, fromSystem)) {
            if (fromList != null) {
                Body body = bodyFor(fromList.dimension());
                if (body != null) select(body, false);
            } else if (fromSystem != null && !system.equals(fromSystem)) {
                showSystem(fromSystem);
            }
        }
        nativePlanet = fromList;
        nativeSystem = fromSystem;
        controls.clear();
        chartLeft = compact ? 7 : 219;
        chartRight = width - 7;
        chartBottom = height - (selected == null ? 18 : Math.min(134, Math.max(104, height / 3)));

        graphics.m_280509_(chartLeft - 2, 4, chartRight + 2, height - 4, 0xff070e16);
        graphics.m_280509_(chartLeft - 1, 5, chartRight + 1, height - 5, EDGE);
        graphics.m_280509_(chartLeft, 6, chartRight, height - 6, 0xff0a121e);
        drawToolbar(graphics);
        drawMap(graphics, chartLeft + 1, MAP_TOP, chartRight - 1, chartBottom);
        drawStatus(graphics, height);
        if (selected != null) drawCard(graphics, chartBottom + 1, height - 7);
        if (searchOpen) drawSearch(graphics);
    }

    private boolean fromPlanetChanged(Planet fromList, ResourceLocation fromSystem) {
        return fromList != nativePlanet || !java.util.Objects.equals(fromSystem, nativeSystem);
    }

    private void drawToolbar(GuiGraphics g) {
        String header = tr(planning == null ? "title" : "preflight").getString();
        lineText(g, header, chartLeft + 9, 12, INK, chartRight - chartLeft - 104);
        int right = chartRight - 6;
        button(g, right - 20, 8, 20, 16, "⌂", true, false, this::resetCamera);
        button(g, right - 41, 8, 19, 16, slow ? "▶" : "Ⅱ", true, slow, () -> slow = !slow);
        button(g, right - 94, 8, 51, 16, tr("search").getString(), true, searchOpen, this::toggleSearch);
        int start = chartLeft + 7;
        int cell = Math.min(108, Math.max(1, (right - start) / SYSTEMS.size()));
        for (var view : SYSTEMS) {
            button(g, start, 29, cell-3, 16, tr(view.label()).getString(), true, system.equals(view.key()),
                () -> showSystem(view.key()));
            g.m_280509_(start + 2, 43, start + cell - 5, 44, view.accent());
            start += cell;
        }
        if (focus != null && chartRight - start > 60)
            button(g, start, 29, Math.min(120, chartRight - start - 6), 16,
                "< " + name(focus), true, false, this::resetCamera);
    }

    private void drawMap(GuiGraphics g, int left, int top, int right, int bottom) {
        if (bottom <= top || right <= left) return;
        g.m_280588_(left, top, right, bottom);
        blit(g, STARS, left, top, right - left, bottom - top, 768, 432);
        double radius = Math.max(28, Math.min((right - left) * .435, (bottom - top) * .94));
        double scale = radius * zoom;
        double cx = (left + right) * .5 + panX, cy = (top + bottom) * .515 + panY;
        long now = System.nanoTime();
        chartTime += Math.min(.15, (now - lastPaint) / 1e9) * (slow ? .12 : 1);
        lastPaint = now;
        double time = chartTime;
        targets.clear();
        RenderSystem.enableBlend();
        RenderSystem.defaultBlendFunc();
        if (focus == null) {
            var view = SYSTEMS.stream().filter(candidate -> candidate.key().equals(system)).findFirst().orElse(null);
            if (view != null) targets.add(place(view.star(), cx, cy, 0, Math.max(radius, 60), 21));
            if (system.equals(PlanetConstants.SOLAR_SYSTEM)) {
                drawOrbits(g, cx, cy, scale, TILT);
                drawBelt(g, cx, cy, scale, time);
                for (Body body : BODIES) addGlobe(body, cx, cy, scale, radius, time, false);
            } else if (system.equals(PlanetConstants.PROXIMA_CENTAURI)) {
                drawOrbit(g, cx, cy, scale * GLACIO.orbit, TILT);
                addGlobe(GLACIO, cx, cy, scale, radius, time, false);
            }
            for (Body body : additional) {
                var planet = planet(body);
                if (planet == null || !system.equals(planet.solarSystem())) continue;
                drawOrbit(g, cx, cy, scale * body.orbit, TILT);
                addGlobe(body, cx, cy, scale, radius, time, false);
            }
        } else {
            drawOrbit(g, cx, cy, scale * .60, .62);
            targets.add(place(focus, cx - 8, cy, 0, radius * 3, 42));
            for (Body moon : BODIES) {
                if (focus.name.equals(moon.parent)) addGlobe(moon, cx, cy, scale * 3.6, radius * 1.65, time, true);
            }
        }
        targets.sort(Comparator.comparingDouble(Globe::depth));
        Globe destination = null, origin = null;
        var current = currentBody();
        for (Globe globe : targets) {
            if (globe.body().equals(selected)) destination = globe;
            if (globe.body().equals(current)) origin = globe;
        }
        if (destination != null && origin != null && destination != origin)
            segment(g, origin.x, origin.y, destination.x, destination.y, 0xb07fbdad);
        for (Globe globe : targets) {
            int tile = Math.floorMod((int)(time * .48 + globe.body.angle * 4), FRAMES);
            int d = globe.size;
            if (globe == destination) outline(g, globe.x, globe.y, d / 2 + 4, AMBER);
            if (globe == origin) outline(g, globe.x, globe.y, d / 2 + 7, GREEN);
            g.m_280411_(globe.body.sprite, globe.x - d / 2, globe.y - d / 2, d, d,
                tile * TILE, 0, TILE, TILE, TILE * FRAMES, TILE);
        }
        RenderSystem.disableBlend();
        drawLabels(g, left, top, right, bottom);
        g.m_280618_();
    }

    private static List<BeltRock> buildBelt() {
        var random = new java.util.Random(37819L);
        var rocks = new ArrayList<BeltRock>();
        for (int i = 0; i < 136; i++) {
            double radius = .495 + .081 * random.nextDouble();
            int shade = 79 + random.nextInt(67);
            int color = ((68 + random.nextInt(67)) << 24) | (shade + 13) << 16 | (shade + 6) << 8 | shade;
            rocks.add(new BeltRock(random.nextDouble() * 2 * Math.PI, radius, i % 17 == 0 ? 2 : 1, color));
        }
        return List.copyOf(rocks);
    }

    private void drawBelt(GuiGraphics g, double cx, double cy, double scale, double time) {
        for (var rock : BELT) {
            double angle = rock.angle() + turn + time * .032;
            int x = (int) Math.round(cx + Math.cos(angle) * scale * rock.radius());
            int y = (int) Math.round(cy + Math.sin(angle) * scale * rock.radius() * TILT);
            g.m_280509_(x, y, x + rock.size(), y + rock.size(), rock.color());
        }
    }

    private void drawOrbits(GuiGraphics g, double cx, double cy, double scale, double tilt) {
        double r = scale * 256 / 216;
        blit(g, ORBITS, (int)(cx - r), (int)(cy - r * tilt), (int)(2 * r), (int)(2 * r * tilt), 512, 512);
    }

    private void drawOrbit(GuiGraphics g, double cx, double cy, double radius, double tilt) {
        int scaled = (int)Math.ceil(radius * 1.035);
        blit(g, texture("single_orbit"), (int)cx - scaled, (int)(cy - scaled * tilt),
            scaled * 2, (int)(scaled * 2 * tilt), 256, 256);
    }

    private void addGlobe(Body body, double cx, double cy, double scale, double radius, double time, boolean detailed) {
        double phase = body.angle + turn + body.speed * time;
        double dx = Math.cos(phase) * body.orbit * scale, dy = Math.sin(phase) * body.orbit * scale * (detailed ? .62 : TILT);
        double depth = Math.sin(phase) * body.orbit;
        if (body.parent != null && !detailed) {
            Globe parent = targets.stream().filter(globe -> globe.body.name.equals(body.parent)).findFirst().orElse(null);
            if (parent == null) return;
            cx = parent.x + dx * .22;
            cy = parent.y + dy * .22;
            depth += parent.depth;
        }
        targets.add(place(body, cx + dx, cy + dy, depth, radius, body.dimension == null ? 10 : 11));
    }

    private void drawLabels(GuiGraphics g, int left, int top, int right, int bottom) {
        occupied.clear();
        for (Globe globe : targets) {
            int r = globe.size / 2;
            occupied.add(new Bounds(globe.x - r, globe.y - r, r * 2, r * 2));
        }
        var order = new ArrayList<>(targets);
        order.sort(Comparator.comparingInt(globe -> globe.body == selected ? 0 : globe.body.dimension != null ? 1 : 2));
        for (Globe globe : order) {
            if (globe.body.orbit >= 1 && globe.body.dimension == null && zoom < 1.15) continue;
            var planet = planet(globe.body);
            String label = name(globe.body);
            if (planet != null && !enabled(planet)) label = "· " + label;
            int w = font().m_92895_(label);
            int r = globe.size / 2 + 4;
            int[] xs = {globe.x + r, globe.x - w - r, globe.x - w / 2, globe.x - w / 2};
            int[] ys = {globe.y - 4, globe.y - 4, globe.y + r, globe.y - r - 9};
            for (int i = 0; i < xs.length; i++) {
                Bounds bounds = new Bounds(xs[i], ys[i], w, 8);
                if (bounds.x < left || bounds.y < top || bounds.x + w > right || bounds.y + 8 > bottom) continue;
                if (occupied.stream().anyMatch(bounds::overlaps)) continue;
                occupied.add(bounds);
                lineText(g, label, bounds.x, bounds.y, globe.body == selected ? AMBER
                    : planet != null && enabled(planet) ? GREEN : MUTED, w);
                break;
            }
        }
    }

    private void drawCard(GuiGraphics g, int top, int bottom) {
        int left = chartLeft + 1, right = chartRight - 1;
        int width = right - left, half = width / 2;
        g.m_280509_(left, top, right, bottom, PANEL);
        g.m_280509_(left, top, right, top + 1, EDGE);
        var surface = planet(selected);
        lineText(g, name(selected), left + (surface == null ? 8 : 30), top + 7, INK, width - (surface == null ? 92 : 200));
        if (surface == null) {
            boolean hasMoons = BODIES.stream().anyMatch(b -> selected.name.equals(b.parent));
            if (hasMoons) button(g, right - 85, top + 4, 77, 17, tr("moons").getString(), true, focus == selected, () -> {
                focus = selected;
                clearPan();
            });
            lineText(g, tr(hasMoons ? "choose_moon" : "survey_body").getString(), left + 8, top + 28, MUTED, width - 16);
            return;
        }
        boolean pinned = FlightNavigation.Client.favorite(surface.dimension());
        button(g, left + 7, top + 4, 18, 16, pinned ? "★" : "☆", true, pinned,
            () -> FlightNavigation.Client.toggleFavorite(surface.dimension()));
        var orbitPlanet = surface.orbit().map(AdAstraData.planets()::get).orElse(null);
        if (orbitPlanet == null) orbit = false;
        var target = orbit ? orbitPlanet : surface;
        button(g, right - 163, top + 4, 84, 16, tr("surface").getString(), true, !orbit, () -> setOrbit(false));
        button(g, right - 75, top + 4, 67, 16, tr("orbit").getString(), orbitPlanet != null, orbit, () -> setOrbit(true));
        boolean allowed = enabled(target);
        int y = top + 25;
        lineText(g, tr("requires_tier", Spaceport.roman(target.tier())).getString(), left + 8, y,
            allowed ? GREEN : AMBER, half - 13);
        var player = Minecraft.m_91087_().f_91074_;
        Component oxygen = tr(target.oxygen() ? "breathable" : "oxygen_kit");
        int oxygenColor = target.oxygen() ? MUTED : AMBER;
        if (!target.oxygen() && player != null) {
            var air = SpaceEquipment.air(player);
            if (!SpaceSuitItem.hasFullSet(player)) oxygen = tr("no_space_suit");
            else if (air.amount() == 0) oxygen = tr("no_stored_oxygen");
            else {
                oxygen = tr("stored_oxygen", air.amount(), air.capacity());
                oxygenColor = GREEN;
            }
        }
        lineText(g, oxygen.getString(), left + half, y, oxygenColor, half - 6);
        y += 12;
        String insulation = target.temperature() > PlanetConstants.MAX_LIVEABLE_TEMPERATURE
            ? "  " + tr("heat_suit").getString() : target.temperature() < PlanetConstants.MIN_LIVEABLE_TEMPERATURE
                ? "  " + tr("cold_suit").getString() : "";
        lineText(g, tr("temperature", target.temperature()).getString() + insulation, left + 8, y,
            insulation.isEmpty() ? MUTED : AMBER, half - 12);
        lineText(g, tr("gravity", String.format(Locale.ROOT, "%.2f", target.gravity())).getString(),
            left + half, y, MUTED, half - 6);
        if (!orbit && selected != null && selected.dimension != null && !selected.dimension.equals(Level.f_46428_)) {
            var expedition = expedition(selected.dimension);
            Component resource = expedition == null ? tr("resource_" + selected.name)
                : tr("climate_" + expedition.climate());
            if (!resource.getString().startsWith("gui.gregsingularity.navigation.")) {
                y += 12;
                if (expedition == null) resource = tr("mineral", resource);
                boolean pressure = expedition != null && expedition.climate().equals("pressure");
                int color = pressure && (player == null || !ExpeditionConditions.pressureSuit(player)) ? AMBER : MUTED;
                lineText(g, resource.getString(), left + 8, y, color, width - 16);
            }
        }
        var points = arrivals(target);
        var point = points.get(Math.floorMod(arrivalIndex, points.size()));
        int row = Math.max(y + 14, bottom - 39);
        button(g, left + 8, row, width - 16, 16, point.label, points.size() > 1, false,
            () -> arrivalIndex = (arrivalIndex + 1) % points.size());
        boolean canCommit = planning == null && !waitingForSite && allowed && point.selectable && menu.player().m_20202_() != null;
        button(g, right - 99, bottom - 19, 91, 16,
            tr(waitingForSite ? "cancel" : planning == null ? "fly" : "planning_only").getString(),
            waitingForSite || canCommit, canCommit, waitingForSite ? FlightNavigation::cancel : () -> depart(target, point));
        String status = allowed ? tr("route_ready").getString() :
            menu.disabledPlanets().contains(target.dimension().m_135782_()) ? tr("disabled").getString() :
                tr("locked_tier", Spaceport.roman(target.tier())).getString();
        if (allowed) {
            var last = FlightNavigation.Client.history().stream()
                .filter(site -> site.dimension().equals(target.dimension())).findFirst().orElse(null);
            if (last != null) status = tr("last_site", last.pos().m_123341_(), last.pos().m_123343_()).getString();
        }
        if (routeNotice != null) status = routeNotice.getString();
        lineText(g, status, left + 8, bottom - 15, allowed && routeNotice == null ? MUTED : AMBER, width - 113);
    }

    private List<Arrival> arrivals(Planet planet) {
        var points = new ArrayList<Arrival>();
        if (planet.isSpace()) {
            for (var station : menu.getOwnedAndTeamSpaceStations(planet.dimension())) {
                var space = station.getSecond();
                points.add(new Arrival("◆ " + space.name().getString(), space.position(), null, true));
            }
            for (var pad : FlightNavigation.Client.pads()) {
                if (!planet.dimension().equals(pad.dimension()) || pad.tier() != tier()) continue;
                String label = pad.name().isBlank() ? tr("orbital_dock").getString() : pad.name();
                points.add(new Arrival("◇ " + label + "  ›", null, pad, true));
            }
            if (points.isEmpty()) points.add(new Arrival(tr("no_station").getString(), null, null, false));
            return points;
        }
        for (var pad : FlightNavigation.Client.pads()) {
            if (!planet.dimension().equals(pad.dimension()) || (pad.tier() != 0 && pad.tier() != tier())) continue;
            BlockPos position = pad.pos();
            String coordinates = position.m_123341_() + ", " + position.m_123343_();
            String label = pad.name().isBlank()
                ? (pad.tier() == 0 ? tr("beacon").getString() + "  " + coordinates
                    : tr("known_pad", position.m_123341_(), position.m_123343_()).getString())
                : pad.name() + "  ·  " + coordinates;
            points.add(new Arrival((pad.tier() == 0 ? "◇ " : "◆ ") + label + "  ›", null, pad, true));
        }
        points.add(new Arrival(tr("terrain").getString() + (points.isEmpty() ? "" : "  ›"), null, null, true));
        return points;
    }

    private void depart(Planet target, Arrival point) {
        if (planning != null || waitingForSite || !enabled(target) || !point.selectable) return;
        uiSound(Sounds.UI_CONFIRM);
        if (point.station != null) landOnSpaceStation(target.dimension(), point.station);
        else if (point.pad != null) FlightNavigation.request(point.pad);
        else land(target.dimension());
    }

    @Override public boolean m_7043_() { return false; }

    @Override public void m_7379_() {
        if (waitingForSite) { FlightNavigation.cancel(); return; }
        if (planning == null) super.m_7379_();
        else Minecraft.m_91087_().m_91152_(null);
    }

    @Override public void land(ResourceKey<Level> dimension) {
        if (planning != null || waitingForSite) return;
        if (menu.player().m_20202_() instanceof earth.terrarium.adastra.common.entities.vehicles.Rocket ship
                && Spaceport.usesSpaceport(ship)) FlightNavigation.requestAutomatic(dimension);
        else super.land(dimension);
    }

    @Override public void landOnSpaceStation(ResourceKey<Level> dimension, ChunkPos station) {
        if (planning == null) super.landOnSpaceStation(dimension, station);
    }

    private void drawStatus(GuiGraphics g, int height) {
        if (planning == null && selected != null) return;
        String status;
        if (planning != null) {
            status = planning.ship() ? tr("fuel_status", Spaceport.roman(planning.tier()), planning.fuelName().getString(),
                planning.fuel(), planning.cost(), planning.oxygen()).getString()
                : tr("fuel_no_ship", Spaceport.roman(planning.tier())).getString();
            int y = selected == null ? height - 14 : 46;
            if (selected != null && planning.ship() && planning.fuel() < 2 * planning.cost())
                status += "  ·  " + tr("return_fuel").getString();
            lineText(g, status, chartLeft + 8, y, planning.fuel() >= planning.cost() && planning.cost() > 0 ? GREEN : MUTED,
                chartRight - chartLeft - 14);
        } else {
            status = tr("controls").getString();
            lineText(g, status, chartLeft + 8, height - 14, MUTED, chartRight - chartLeft - 14);
        }
    }

    private void drawSearch(GuiGraphics g) {
        int left = Math.max(chartLeft + 5, chartRight - 207), w = chartRight - left - 5;
        int y = 27;
        var found = searchResults();
        int visible = Math.min(8, Math.max(3, (g.m_280206_() - 85) / 17));
        g.m_280509_(left, y, left + w, y + 43 + 17 * Math.min(visible, found.size()), 0xff15232d);
        g.m_280509_(left + 3, y + 3, left + w - 3, y + 21, 0xff080f16);
        lineText(g, search.isEmpty() ? tr("search_prompt").getString() : "> " + search + "_", left + 8,
            y + 8, search.isEmpty() ? MUTED : INK, w - 16);
        button(g, left + 3, y + 22, w - 6, 14,
            tr(filter.label).getString() + "  ›", true, filter != SearchFilter.ALL, () -> {
                filter = SearchFilter.values()[(filter.ordinal() + 1) % SearchFilter.values().length];
                resultIndex = 0;
            });
        y += 39;
        if (found.isEmpty()) lineText(g, tr("no_matches").getString(), left + 8, y + 1, MUTED, w - 16);
        int first = Math.min(Math.max(0, resultIndex - visible + 1), found.size());
        for (int i = first; i < Math.min(first + visible, found.size()); i++) {
            Body body = found.get(i);
            button(g, left + 3, y, w - 6, 16, name(body), true, i == resultIndex, () -> searchSelect(body));
            y += 17;
        }
    }

    private List<Body> searchResults() {
        var found = new ArrayList<Body>();
        for (var body : BODIES) if (body.dimension != null) found.add(body);
        found.add(GLACIO);
        found.addAll(additional);
        String query = search.toLowerCase(Locale.ROOT).strip();
        return found.stream().filter(body -> switch (filter) {
            case ALL -> true;
            case AVAILABLE -> enabled(planet(body));
            case VISITED -> FlightNavigation.Client.history().stream().anyMatch(p -> p.dimension().equals(body.dimension));
            case SITES -> FlightNavigation.Client.pads().stream().anyMatch(p -> p.dimension().equals(body.dimension));
            case FAVORITES -> FlightNavigation.Client.favorite(body.dimension);
        }).filter(body -> body.name.contains(query) || name(body).toLowerCase(Locale.ROOT).contains(query)
            || FlightNavigation.Client.pads().stream().anyMatch(p -> p.dimension().equals(body.dimension)
            && p.name().toLowerCase(Locale.ROOT).contains(query))).toList();
    }

    private void searchSelect(Body body) {
        searchOpen = false;
        select(body, true);
    }

    @Override public boolean m_6375_(double x, double y, int button) {
        if (button != 0 || x < chartLeft) return planning == null && super.m_6375_(x, y, button);
        for (int i = controls.size() - 1; i >= 0; i--) {
            Target control = controls.get(i);
            if (control.bounds.contains(x, y)) {
                uiSound(Sounds.UI_CLICK);
                control.action.run();
                return true;
            }
        }
        if (searchOpen) {
            searchOpen = false;
            return true;
        }
        if (y >= MAP_TOP && y < chartBottom && x < chartRight) {
            Globe closest = null;
            double best = Double.POSITIVE_INFINITY;
            for (Globe globe : targets) {
                double distance = Math.hypot(globe.x - x, globe.y - y);
                if (distance > Math.max(8, globe.size * .5) || distance >= best) continue;
                closest = globe;
                best = distance;
            }
            if (closest != null) {
                uiSound(Sounds.UI_CLICK);
                select(closest.body, true);
                return true;
            }
        }
        return y >= MAP_TOP && y < chartBottom && x < chartRight;
    }

    @Override public boolean m_7979_(double x, double y, int button, double dx, double dy) {
        if ((button != 0 && button != 2) || x < chartLeft || y < MAP_TOP || y >= chartBottom || searchOpen)
            return planning == null && super.m_7979_(x, y, button, dx, dy);
        if (button == 2) turn += dx * .008;
        else {
            panX = Math.max(-450, Math.min(450, panX + dx));
            panY = Math.max(-280, Math.min(280, panY + dy));
        }
        return true;
    }

    @Override public boolean m_6050_(double x, double y, double wheel) {
        if (x < chartLeft || y < MAP_TOP || y >= chartBottom || searchOpen)
            return planning == null && super.m_6050_(x, y, wheel);
        double newZoom = Math.max(.68, Math.min(3.8, zoom * Math.pow(1.13, wheel)));
        double baseX = (chartLeft + chartRight) * .5, baseY = (MAP_TOP + chartBottom) * .515;
        panX = boundPan(x - baseX - (x - baseX - panX) * newZoom / zoom, 450);
        panY = boundPan(y - baseY - (y - baseY - panY) * newZoom / zoom, 280);
        zoom = newZoom;
        return true;
    }

    @Override public boolean m_7933_(int key, int scan, int modifiers) {
        if (key == 70 && (modifiers & 2) != 0) { toggleSearch(); return true; }
        if (searchOpen) {
            switch (key) {
                case 256 -> searchOpen = false;
                case 259 -> {
                    if (!search.isEmpty()) search = search.substring(0, search.offsetByCodePoints(search.length(), -1));
                    resultIndex = 0;
                }
                case 264 -> resultIndex = Math.min(resultIndex + 1, Math.max(0, searchResults().size() - 1));
                case 265 -> resultIndex = Math.max(0, resultIndex - 1);
                case 257, 335 -> {
                    var found = searchResults();
                    if (!found.isEmpty()) searchSelect(found.get(Math.min(resultIndex, found.size() - 1)));
                }
                default -> {}
            }
            return true;
        }
        if (key == 268) { resetCamera(); return true; }
        if (key == 258 && !controls.isEmpty()) {
            keyboardFocus = Math.floorMod(keyboardFocus + ((modifiers & 1) != 0 ? -1 : 1), controls.size());
            return true;
        }
        if ((key == 257 || key == 335) && keyboardFocus >= 0 && keyboardFocus < controls.size()) {
            uiSound(Sounds.UI_CLICK);
            controls.get(keyboardFocus).action.run();
            return true;
        }
        return super.m_7933_(key, scan, modifiers);
    }

    @Override public boolean m_5534_(char character, int modifiers) {
        if (!searchOpen) return super.m_5534_(character, modifiers);
        if (!Character.isISOControl(character) && search.length() < 48) {
            search += character;
            resultIndex = 0;
        }
        return true;
    }

    private void select(Body body, boolean syncNative) {
        if (selected != body) {
            if (!waitingForSite) routeNotice = null;
            selected = body;
            orbit = false;
            arrivalIndex = 0;
        }
        var planet = planet(body);
        if (planet != null && !system.equals(planet.solarSystem())) {
            system = planet.solarSystem();
            resetCamera();
        }
        if (body.parent != null) {
            focus = BODIES.stream().filter(candidate -> candidate.name.equals(body.parent)).findFirst().orElse(null);
            clearPan();
        } else if (planet == null && BODIES.stream().anyMatch(candidate -> body.name.equals(candidate.parent))) {
            focus = body;
            clearPan();
        }
        if (syncNative && planning == null && planet != null && enabled(planet)) {
            nativeMap().gsSelect(planet);
            nativePlanet = planet;
            nativeSystem = planet.solarSystem();
        }
    }

    void setRouteNotice(Component text, boolean waiting) {
        routeNotice = text;
        waitingForSite = waiting;
    }

    private void setOrbit(boolean orbit) {
        this.orbit = orbit;
        arrivalIndex = 0;
    }

    private void showSystem(ResourceLocation system) {
        this.system = system;
        selected = null;
        resetCamera();
    }

    private void resetCamera() {
        focus = null;
        turn = 0;
        clearPan();
    }

    private void clearPan() { zoom = 1; panX = 0; panY = 0; }
    private static double boundPan(double pan, double max) { return Math.max(-max, Math.min(max, pan)); }

    private void toggleSearch() {
        searchOpen = !searchOpen;
        if (searchOpen) { search = ""; resultIndex = 0; }
    }

    private Body currentBody() {
        var level = Minecraft.m_91087_().f_91073_;
        return level == null ? null : bodyFor(level.m_46472_());
    }

    private Body bodyFor(ResourceKey<Level> dimension) {
        if (dimension.equals(GLACIO.dimension) || dimension.equals(Planet.GLACIO_ORBIT)) return GLACIO;
        for (Body body : BODIES) if (corresponds(body, dimension)) return body;
        for (Body body : additional) if (corresponds(body, dimension)) return body;
        return null;
    }

    private static boolean corresponds(Body body, ResourceKey<Level> dimension) {
        var planet = planet(body);
        return dimension.equals(body.dimension) || (planet != null && planet.orbit().filter(dimension::equals).isPresent());
    }

    private static Planet planet(Body body) {
        return body == null || body.dimension == null ? null : AdAstraData.planets().get(body.dimension);
    }

    private int tier() { return planning == null ? menu.tier() : planning.tier(); }

    private boolean enabled(Planet planet) {
        return planet != null && planet.tier() <= tier() && !menu.disabledPlanets().contains(planet.dimension().m_135782_());
    }

    private String name(Body body) {
        var entry = expedition(body.dimension());
        if (entry != null) return tr("body." + entry.name()).getString();
        if (body != SUN && body != PROXIMA)
            for (var system : SYSTEMS) if (system.star() == body) return tr("body." + body.name()).getString();
        return additional.contains(body) ? menu.getPlanetName(body.dimension).getString()
            : Component.m_237115_("gui.gregsingularity.flight." + body.name).getString();
    }

    private net.minecraft.client.gui.Font font() { return Minecraft.m_91087_().f_91062_; }

    private static void uiSound(net.minecraft.sounds.SoundEvent sound) {
        Minecraft.m_91087_().m_91106_().m_120367_(SimpleSoundInstance.m_119755_(sound, 1, 1));
    }

    private void lineText(GuiGraphics g, String value, int x, int y, int color, int width) {
        if (width <= 3) return;
        var font = font();
        if (font.m_92895_(value) > width) value = font.m_92834_(value, width - 7) + "…";
        g.m_280056_(font, value, x, y, color, true);
    }

    private void button(GuiGraphics g, int x, int y, int w, int h, String text, boolean active, boolean chosen, Runnable action) {
        var bounds = new Bounds(x, y, w, h);
        boolean hover = active && (bounds.contains(mouseX, mouseY) || keyboardFocus == controls.size());
        g.m_280509_(x, y, x + w, y + h, chosen ? 0xff745331 : hover ? 0xff538276 : EDGE);
        g.m_280509_(x + 1, y + 1, x + w - 1, y + h - 1,
            chosen ? 0xff372c20 : hover ? 0xff253e44 : 0xff13222c);
        int width = font().m_92895_(text);
        lineText(g, text, x + Math.max(4, (w - width) / 2), y + (h - 8) / 2, !active ? MUTED
            : chosen ? AMBER : INK, w - 7);
        if (active) controls.add(new Target(bounds, action));
    }

    private static void outline(GuiGraphics g, int x, int y, int r, int color) {
        for (int sx : new int[]{-1, 1}) for (int sy : new int[]{-1, 1}) {
            int px = x + sx * r, py = y + sy * r;
            g.m_280509_(Math.min(px, px - sx * 5), py, Math.max(px, px - sx * 5) + 1, py + 1, color);
            g.m_280509_(px, Math.min(py, py - sy * 5), px + 1, Math.max(py, py - sy * 5) + 1, color);
        }
    }

    private static void segment(GuiGraphics g, int x1, int y1, int x2, int y2, int color) {
        var pose = g.m_280168_();
        pose.m_85836_();
        pose.m_252880_(x1, y1, 0);
        pose.m_252781_(new Quaternionf().rotationZ((float)Math.atan2(y2 - y1, x2 - x1)));
        g.m_280509_(0, 0, (int)Math.hypot(x2 - x1, y2 - y1), 1, color);
        pose.m_85849_();
    }

    private static Globe place(Body body, double x, double y, double depth, double radius, int minimum) {
        double perspective = 1 + depth * .14;
        return new Globe(body, (int)x, (int)y, Math.max(minimum, (int)(radius * body.size * perspective)), depth);
    }

    private static ResourceKey<Level> dimension(String key) {
        return ResourceKey.m_135785_(Registries.f_256858_, new ResourceLocation(key));
    }

    private static Component tr(String id, Object... values) {
        return Component.m_237110_("gui.gregsingularity.navigation." + id, values);
    }

    private static void blit(GuiGraphics g, ResourceLocation tex, int x, int y, int w, int h, int tw, int th) {
        g.m_280411_(tex, x, y, w, h, 0, 0, tw, th, tw, th);
    }

    static ResourceLocation departureSprite(ResourceKey<Level> world) {
        for (var planet : AdAstraData.planets().values())
            if (planet.orbit().filter(world::equals).isPresent()) {
                world = planet.dimension();
                break;
            }
        for (Body body : BODIES)
            if (world.equals(body.dimension)) return body.sprite;
        if (world.equals(GLACIO.dimension)) return GLACIO.sprite;
        var expedition = expedition(world);
        if (expedition != null) return texture(expedition.name());
        return AdAstraData.planets().containsKey(world) ? texture("minor") : null;
    }

    private static ResourceLocation texture(String file) {
        return new ResourceLocation("gregsingularity_flight", "textures/gui/solar/" + file + ".png");
    }

    private enum SearchFilter {
        ALL("filter_all"), AVAILABLE("filter_available"), VISITED("filter_visited"), SITES("filter_sites"),
        FAVORITES("filter_favorites");
        final String label;
        SearchFilter(String label) { this.label = label; }
    }

    private record Globe(Body body, int x, int y, int size, double depth) {}
    private record SystemView(ResourceLocation key, String label, Body star, int accent) {}
    private record BeltRock(double angle, double radius, int size, int color) {}
    private record Target(Bounds bounds, Runnable action) {}
    private record Arrival(String label, ChunkPos station, FlightNavigation.PadPoint pad, boolean selectable) {}
    private record Bounds(int x, int y, int w, int h) {
        boolean contains(double px, double py) { return px >= x && py >= y && px < x + w && py < y + h; }
        boolean overlaps(Bounds b) {
            return x < b.x + b.w + 2 && x + w + 2 > b.x && y < b.y + b.h + 2 && y + h + 2 > b.y;
        }
    }

    private record Body(String name, double orbit, double size, double angle, double speed,
                        ResourceKey<Level> dimension, String parent, ResourceLocation sprite) {
        Body(String name, double orbit, double size, double angle, double speed, ResourceKey<Level> dimension, String parent) {
            this(name, orbit, size, angle, speed, dimension, parent, texture(name));
        }
    }
}
