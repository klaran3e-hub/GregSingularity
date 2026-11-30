package gtibd.addon;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.logging.LogUtils;
import java.util.function.BooleanSupplier;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.GenericDirtMessageScreen;
import net.minecraft.client.gui.screens.LevelLoadingScreen;
import net.minecraft.client.gui.screens.ProgressScreen;
import net.minecraft.client.gui.screens.ReceivingLevelScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import net.minecraftforge.client.event.ClientPlayerNetworkEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import org.lwjgl.glfw.GLFW;
import org.lwjgl.system.Platform;

public final class WorldEntryEvents {
    private static final long POLL_INTERVAL_NS = 50_000_000L;
    private static final boolean WINDOWS = Platform.get() == Platform.WINDOWS;
    private static final WindowPump PUMP = new WindowPump();
    private static Runnable pending;
    private static Screen pendingScreen;
    private static boolean submitAfterFrame;
    private static boolean opening;
    private static boolean joining;

    private WorldEntryEvents() {}

    static void install() {
        MinecraftForge.EVENT_BUS.addListener(WorldEntryEvents::onClientTick);
        MinecraftForge.EVENT_BUS.addListener(WorldEntryEvents::onRenderTick);
        MinecraftForge.EVENT_BUS.addListener(WorldEntryEvents::onLogin);
        MinecraftForge.EVENT_BUS.addListener(WorldEntryEvents::onLogout);
    }

    public static boolean defer(Runnable open) {
        if (!WINDOWS || opening || !RenderSystem.isOnRenderThread()) return false;
        if (pending != null) return true;
        pending = open;
        submitAfterFrame = false;
        pendingScreen = new GenericDirtMessageScreen(Component.m_237115_("selectWorld.data_read"));
        Minecraft.m_91087_().m_91152_(pendingScreen);
        return true;
    }

    private static void onRenderTick(TickEvent.RenderTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        var game = Minecraft.m_91087_();
        if (pending != null && game.f_91080_ == pendingScreen) submitAfterFrame = true;
        if (joining && game.f_91073_ != null && !loadingScreen(game.f_91080_)) joining = false;
    }

    private static void onLogin(ClientPlayerNetworkEvent.LoggingIn event) {
        joining = true;
    }

    private static void onLogout(ClientPlayerNetworkEvent.LoggingOut event) {
        joining = false;
    }

    private static void onClientTick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END || pending == null || opening) return;
        if (Minecraft.m_91087_().f_91080_ != pendingScreen) {
            pending = null;
            pendingScreen = null;
            return;
        }
        if (!submitAfterFrame) return;
        Runnable open = pending;
        pending = null;
        pendingScreen = null;
        opening = true;
        try {
            LogUtils.getLogger().debug("Opening world on the client tick");
            PUMP.pollAndContinue();
            open.run();
        } finally {
            opening = false;
        }
    }

    public static void waitForDatapacks(Minecraft game, BooleanSupplier complete) {
        if (!opening) {
            game.m_18701_(complete);
            return;
        }
        PUMP.beginWait();
        game.m_18701_(() -> complete.getAsBoolean() || PUMP.pollAndContinue());
        if (PUMP.polls > 0) {
            LogUtils.getLogger().info("World datapack wait serviced the game window {} times, longest gap {} ms",
                PUMP.polls, (Math.max(PUMP.longestGap, System.nanoTime() - PUMP.lastPoll)) / 1_000_000);
        }
    }

    // Called by synchronous loaders between records, outside the GLFW input callback.
    public static void loadingCheckpoint() {
        if (!WINDOWS || !RenderSystem.isOnRenderThread()) return;
        var screen = Minecraft.m_91087_().f_91080_;
        if (opening || joining || loadingScreen(screen)) PUMP.pollAndContinue();
    }

    private static boolean loadingScreen(Screen screen) {
        return screen instanceof GenericDirtMessageScreen || screen instanceof ProgressScreen
            || screen instanceof LevelLoadingScreen || screen instanceof ReceivingLevelScreen;
    }

    private static final class WindowPump {
        private long lastPoll = System.nanoTime() - POLL_INTERVAL_NS;
        private long longestGap;
        private int polls;
        private boolean polling;

        private void beginWait() {
            lastPoll = System.nanoTime() - POLL_INTERVAL_NS;
            longestGap = 0;
            polls = 0;
        }

        private boolean pollAndContinue() {
            long now = System.nanoTime();
            long gap = now - lastPoll;
            if (!polling && gap >= POLL_INTERVAL_NS) {
                lastPoll = now;
                longestGap = Math.max(longestGap, gap);
                polls++;
                polling = true;
                try {
                    GLFW.glfwPollEvents();
                } finally {
                    polling = false;
                }
            }
            return false;
        }
    }
}
