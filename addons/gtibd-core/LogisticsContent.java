package gtibd.addon;

import java.util.ArrayList;
import java.util.Set;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.registries.ForgeRegistries;

final class LogisticsContent {
    private static final Set<String> PIPIO = Set.of(
        "fluid_conduit", "item_conduit", "pipio_wrench", "upgrade_base",
        "basic_item_filter", "basic_fluid_filter", "advanced_item_filter",
        "extraction_speed_upgrade_1", "extraction_speed_upgrade_2",
        "extraction_speed_upgrade_3", "extraction_speed_upgrade_4");

    private LogisticsContent() {}

    static boolean hidden(ItemStack stack) {
        var id = ForgeRegistries.ITEMS.getKey(stack.m_41720_());
        return id != null && id.m_135827_().equals("pipio") && !PIPIO.contains(id.m_135815_());
    }

    static void hideCreative(BuildCreativeModeTabContentsEvent event) {
        var hidden = new ArrayList<ItemStack>();
        for (var entry : event.getEntries()) {
            if (hidden(entry.getKey())) hidden.add(entry.getKey());
        }
        hidden.forEach(event.getEntries()::remove);
    }
}
