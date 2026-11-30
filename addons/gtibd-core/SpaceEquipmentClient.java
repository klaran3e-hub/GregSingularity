package gtibd.addon;

import com.mojang.logging.LogUtils;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.Tooltip;
import net.minecraft.client.gui.screens.MenuScreens;
import net.minecraft.client.gui.screens.inventory.AbstractContainerScreen;
import net.minecraft.client.gui.screens.inventory.CreativeModeInventoryScreen;
import net.minecraft.client.gui.screens.inventory.InventoryScreen;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.client.event.ClientPlayerNetworkEvent;
import net.minecraftforge.client.event.ScreenEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.ModList;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.event.lifecycle.FMLClientSetupEvent;
import net.minecraftforge.registries.ForgeRegistries;
import org.slf4j.Logger;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, value = Dist.CLIENT)
public final class SpaceEquipmentClient {
    private static final int PANEL = 0xFFC6C6C6;
    private static final int LIGHT = 0xFFF0F0F0;
    private static final int EDGE = 0xFF585858;
    private static final int OUTLINE = 0xFF171717;
    private static final int TAB_WIDTH = 24;
    private static final int TAB_HEIGHT = 24;
    private static final int CRAFT_X = 5;
    private static final int SPACE_X = 32;
    private static final int QUESTS_X = 59;
    private static final Logger LOGGER = LogUtils.getLogger();

    private SpaceEquipmentClient() {}

    @Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, value = Dist.CLIENT, bus = Mod.EventBusSubscriber.Bus.MOD)
    public static final class Setup {
        @SubscribeEvent public static void init(FMLClientSetupEvent event) {
            event.enqueueWork(() -> MenuScreens.m_96206_(SpaceEquipment.MENU.get(), EquipmentScreen::new));
        }
    }

    @SubscribeEvent public static void addTab(ScreenEvent.Init.Post event) {
        var screen = event.getScreen();
        boolean quests = ModList.get().isLoaded("ftbquests");
        if (screen instanceof InventoryScreen inventory) {
            int left = inventory.getGuiLeft();
            int y = Math.max(0, inventory.getGuiTop() - TAB_HEIGHT + 1);
            event.addListener(new InventoryTab(left + CRAFT_X, y, Tab.CRAFTING, true, button -> {}));
            event.addListener(new InventoryTab(left + SPACE_X, y, Tab.SPACE, false, button -> SpaceEquipment.requestOpen()));
            if (quests) event.addListener(new InventoryTab(left + QUESTS_X, y, Tab.QUESTS, false, SpaceEquipmentClient::openQuestBook));
        } else if (quests && screen instanceof CreativeModeInventoryScreen creative) {
            int left = creative.getGuiLeft();
            int top = creative.getGuiTop();
            event.addListener(new InventoryTab(Math.max(0, left - TAB_WIDTH - 4), top + 19,
                Tab.QUESTS, false, SpaceEquipmentClient::openQuestBook));
        }
    }

    @SubscribeEvent public static void logout(ClientPlayerNetworkEvent.LoggingOut event) { SpaceEquipment.clearClientAir(); }

    static void syncSuit(int entityId, List<ItemStack> pieces) {
        var client = Minecraft.m_91087_();
        if (client.f_91073_ == null || !(client.f_91073_.m_6815_(entityId) instanceof Player player)) return;
        var suit = SpaceEquipment.bottles(player).suit;
        for (int i = 0; i < suit.getSlots(); i++) suit.setStackInSlot(i, pieces.get(i));
    }

    private static void openQuestBook(Button button) {
        // Use the same entry point as FTB Quests' key binding when the mod is installed.
        try {
            Class.forName("dev.ftb.mods.ftbquests.client.FTBQuestsClient").getMethod("openGui").invoke(null);
        } catch (ReflectiveOperationException | LinkageError error) {
            LOGGER.warn("Unable to open the FTB Quests journal", error);
        }
    }

    private enum Tab {
        CRAFTING("inventory", "inventory", "minecraft", "crafting_table", false),
        SPACE("tab", "tab_tip", "ad_astra", "gregsingularity_cryo_helmet", true),
        QUESTS("quests", "quests", "minecraft", "written_book", true);

        private final String label;
        private final String tip;
        private final ResourceLocation iconId;
        private final ResourceLocation sprite;
        private ItemStack icon;

        Tab(String label, String tip, String namespace, String item, boolean drawSprite) {
            this.label = label;
            this.tip = tip;
            this.iconId = new ResourceLocation(namespace, item);
            this.sprite = drawSprite ? new ResourceLocation(namespace, "textures/item/" + item + ".png") : null;
        }

        ItemStack icon() {
            if (icon == null) icon = SpaceEquipmentClient.icon(iconId);
            return icon;
        }
    }

    private static final class InventoryTab extends Button {
        private final Tab tab;
        private final boolean selected;

        InventoryTab(int x, int y, Tab tab, boolean selected, OnPress action) {
            super(x, y, TAB_WIDTH, TAB_HEIGHT, SpaceEquipment.tr(tab.label), action, f_252438_);
            this.tab = tab;
            this.selected = selected;
            if (!selected) m_257544_(Tooltip.m_257550_(SpaceEquipment.tr(tab.tip)));
        }

        @Override protected void m_87963_(GuiGraphics graphics, int mx, int my, float partial) {
            drawTab(graphics, m_252754_(), m_252907_(), tab, selected, m_93696_());
        }
    }

    private static void drawTab(GuiGraphics graphics, int x, int y, Tab tab, boolean selected, boolean hover) {
        graphics.m_280509_(x + 1, y, x + TAB_WIDTH - 1, y + TAB_HEIGHT, OUTLINE);
        graphics.m_280509_(x, y + 1, x + TAB_WIDTH, y + TAB_HEIGHT - (selected ? 0 : 1), OUTLINE);
        graphics.m_280509_(x + 1, y + 1, x + TAB_WIDTH - 1, y + TAB_HEIGHT - (selected ? 0 : 2), LIGHT);
        graphics.m_280509_(x + 2, y + 2, x + TAB_WIDTH - 1, y + TAB_HEIGHT - (selected ? 0 : 2), EDGE);
        graphics.m_280509_(x + 2, y + 2, x + TAB_WIDTH - 2, y + TAB_HEIGHT - (selected ? 0 : 3),
            selected ? PANEL : hover ? 0xFFC2C2C2 : 0xFFABABAB);
        if (tab.sprite != null) {
            graphics.m_280163_(tab.sprite, x + 4, y + 4, 0, 0, 16, 16, 16, 16);
        } else {
            graphics.m_280480_(tab.icon(), x + 4, y + 4);
        }
    }

    private static ItemStack icon(ResourceLocation id) {
        var item = ForgeRegistries.ITEMS.getValue(id);
        return new ItemStack(item == null ? SpaceEquipment.STEEL.get() : item);
    }

    private static final class EquipmentScreen extends AbstractContainerScreen<SpaceEquipmentMenu> {
        private static final int SLOT = 0xFF8B8B8B;
        private static final int WELL = 0xFF1F2528;
        private static final int WELL_TOP = 0xFF2B3337;
        private static final int LABEL = 0xFF383838;
        private static final int AIR = 0xFF4CBF65;
        private static final int LOW = 0xFFD99D2B;
        private static final String[] ARMOR = {"helmet", "chest", "legs", "boots"};
        private static final List<ResourceLocation> ARMOR_GUIDES = List.of("helmet", "chestplate", "leggings", "boots").stream()
            .map(type -> new ResourceLocation("minecraft", "textures/item/empty_armor_slot_" + type + ".png")).toList();

        EquipmentScreen(SpaceEquipmentMenu menu, Inventory inventory, Component title) {
            super(menu, inventory, title);
            f_97726_ = SpaceEquipmentMenu.WIDTH;
            f_97727_ = SpaceEquipmentMenu.HEIGHT;
        }

        @Override protected void m_7856_() {
            super.m_7856_();
            m_142416_(new InventoryTab(f_97735_ + CRAFT_X, tabY(), Tab.CRAFTING, false, button -> {
                var mc = Minecraft.m_91087_();
                var player = mc.f_91074_;
                if (player == null) return;
                player.m_6915_();
                mc.m_91152_(new InventoryScreen(player));
            }));
        }

        private int tabY() { return Math.max(0, f_97736_ - TAB_HEIGHT + 1); }

        @Override public void m_88315_(GuiGraphics graphics, int mx, int my, float partial) {
            m_280273_(graphics);
            super.m_88315_(graphics, mx, my, partial);
            m_280072_(graphics, mx, my);
            for (int i = 0; i < ARMOR.length; i++)
                if (!f_97732_.f_38839_.get(i).m_6657_() && inside(mx, my, SpaceEquipmentMenu.ARMOR_X, SpaceEquipmentMenu.armorY(i)))
                    graphics.m_280666_(f_96547_, List.of(SpaceEquipment.tr(ARMOR[i])), mx, my);
            for (int i = 0; i < SpaceEquipmentMenu.CYLINDER_X.length; i++)
                if (f_97732_.cylinder(i).m_41619_() && inside(mx, my, SpaceEquipmentMenu.CYLINDER_X[i], SpaceEquipmentMenu.TANK_Y))
                    graphics.m_280666_(f_96547_, List.of(SpaceEquipment.tr(i == 0 ? "primary_cylinder" : "reserve_cylinder")), mx, my);
        }

        private boolean inside(int mx, int my, int x, int y) {
            return mx >= f_97735_ + x && mx < f_97735_ + x + 16 && my >= f_97736_ + y && my < f_97736_ + y + 16;
        }

        @Override protected void m_7286_(GuiGraphics graphics, float partial, int mx, int my) {
            box(graphics, 0, 1, f_97726_, f_97727_ - 1, OUTLINE);
            box(graphics, 1, 0, f_97726_ - 1, f_97727_, OUTLINE);
            box(graphics, 1, 1, f_97726_ - 1, f_97727_ - 1, EDGE);
            box(graphics, 1, 1, f_97726_ - 2, f_97727_ - 2, LIGHT);
            box(graphics, 3, 3, f_97726_ - 3, f_97727_ - 3, PANEL);
            drawTab(graphics, f_97735_ + SPACE_X, tabY(), Tab.SPACE, true, false);

            inset(graphics, 7, 9, 58, 80, WELL);
            box(graphics, 8, 10, 57, 40, WELL_TOP);
            box(graphics, 9, 72, 56, 73, 0xFF303C42);
            var player = Minecraft.m_91087_().f_91074_;
            if (player != null) {
                graphics.m_280588_(f_97735_ + 8, f_97736_ + 10, f_97735_ + 57, f_97736_ + 79);
                int center = f_97735_ + 33, feet = f_97736_ + 75;
                InventoryScreen.m_274545_(graphics, center, feet, 30, center - mx, f_97736_ + 41 - my, player);
                graphics.m_280618_();
            }
            for (int i = 0; i < ARMOR.length; i++) {
                int x = SpaceEquipmentMenu.ARMOR_X, y = SpaceEquipmentMenu.armorY(i);
                slot(graphics, x, y);
                if (!f_97732_.f_38839_.get(i).m_6657_())
                    graphics.m_280163_(ARMOR_GUIDES.get(i), f_97735_ + x, f_97736_ + y, 0, 0, 16, 16, 16, 16);
            }
            oxygenPanel(graphics);
            for (int column = 0; column < 9; column++) {
                int x = SpaceEquipmentMenu.INVENTORY_X + column * 18;
                for (int row = 0; row < 3; row++) slot(graphics, x, SpaceEquipmentMenu.INVENTORY_Y + row * 18);
                slot(graphics, x, SpaceEquipmentMenu.HOTBAR_Y);
            }
        }

        private void oxygenPanel(GuiGraphics graphics) {
            inset(graphics, 90, 9, 168, 25, WELL);
            var primary = f_97732_.cylinder(0);
            var reserve = f_97732_.cylinder(1);
            int amount = SpaceEquipment.amount(primary) + SpaceEquipment.amount(reserve);
            int capacity = SpaceEquipment.capacity(primary) + SpaceEquipment.capacity(reserve);
            int flow = amount <= 0 ? 0xFF828282 : amount * 5 <= capacity ? LOW : AIR;
            // Each branch lights independently when its cylinder has oxygen.
            box(graphics, 127, 25, 130, 35, EDGE);
            box(graphics, 106, 34, 150, 37, EDGE);
            box(graphics, 128, 25, 129, 35, flow);
            for (int i = 0; i < SpaceEquipmentMenu.CYLINDER_X.length; i++) {
                int x = SpaceEquipmentMenu.CYLINDER_X[i], y = SpaceEquipmentMenu.TANK_Y;
                var cylinder = f_97732_.cylinder(i);
                int air = SpaceEquipment.amount(cylinder), max = SpaceEquipment.capacity(cylinder);
                int color = air <= 0 ? 0xFF777777 : air * 5 <= max ? LOW : AIR;
                box(graphics, x + 7, 34, x + 10, y - 1, EDGE);
                box(graphics, Math.min(x + 8, 128), 35, Math.max(x + 9, 129), 36, color);
                box(graphics, x + 8, 35, x + 9, y - 1, color);
                slot(graphics, x, y);
                if (cylinder.m_41619_()) {
                    box(graphics, x + 6, y + 2, x + 10, y + 5, 0xFF696969);
                    box(graphics, x + 4, y + 5, x + 12, y + 14, 0xFF696969);
                    box(graphics, x + 5, y + 6, x + 11, y + 13, 0xFF797979);
                    box(graphics, x + 6, y + 6, x + 7, y + 13, 0xFFA5A5A5);
                }
                inset(graphics, x - 2, 63, x + 18, 67, WELL);
                int filled = max == 0 ? 0 : air * 18 / max;
                if (filled > 0) box(graphics, x - 1, 64, x - 1 + filled, 66, color);
            }
        }

        @Override protected void m_280003_(GuiGraphics graphics, int mx, int my) {
            center(graphics, SpaceEquipment.tr("oxygen"), 129, 13, 0xFFEBEBEB);
            var primary = f_97732_.cylinder(0);
            var reserve = f_97732_.cylinder(1);
            int amount = SpaceEquipment.amount(primary) + SpaceEquipment.amount(reserve);
            int capacity = SpaceEquipment.capacity(primary) + SpaceEquipment.capacity(reserve);
            center(graphics, SpaceEquipment.tr("total", amount, capacity), 129, 71, LABEL);
        }

        private void center(GuiGraphics graphics, Component label, int x, int y, int color) {
            graphics.m_280614_(f_96547_, label, x - f_96547_.m_92852_(label) / 2, y, color, false);
        }

        private void slot(GuiGraphics graphics, int x, int y) { inset(graphics, x - 1, y - 1, x + 17, y + 17, SLOT); }

        private void inset(GuiGraphics graphics, int x, int y, int endX, int endY, int fill) {
            box(graphics, x, y, endX, endY, LIGHT);
            box(graphics, x, y, endX - 1, endY - 1, EDGE);
            box(graphics, x + 1, y + 1, endX - 1, endY - 1, fill);
        }

        private void box(GuiGraphics graphics, int x, int y, int endX, int endY, int color) {
            graphics.m_280509_(f_97735_ + x, f_97736_ + y, f_97735_ + endX, f_97736_ + endY, color);
        }
    }
}
