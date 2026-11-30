package gtibd.addon.compat.pipio;

import net.minecraft.resources.ResourceLocation;

/** Twelve-entry item filter: two rows of six slots on a screen drawn for that layout. */
public final class PipioFilterLayout {
    public static final int SLOTS = 12;
    public static final int COLUMNS = 6;
    public static final int LEFT = 26;
    public static final int TOP = 45;
    public static final int ROW_STEP = 20;
    public static final ResourceLocation BACKGROUND = new ResourceLocation("gtibd_core", "textures/gui/pipio_item_filter.png");

    private PipioFilterLayout() {}

    public static int x(int slot) {
        return LEFT + slot % COLUMNS * 18;
    }

    public static int y(int slot) {
        return TOP + slot / COLUMNS * ROW_STEP;
    }
}
