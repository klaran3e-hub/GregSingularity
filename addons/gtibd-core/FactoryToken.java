package gtibd.addon;

import java.util.List;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

final class FactoryToken {
    private static final ResourceLocation ITEMS_TAB = new ResourceLocation("gtceu", "item");
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, "gtceu");
    private static final class TokenItem extends Item {
        TokenItem() { super(new Properties()); }

        @Override
        public void m_7373_(ItemStack stack, Level level, List<Component> lines, TooltipFlag flags) {
            lines.add(Component.m_237115_("tooltip.gregsingularity.factory_token"));
        }

        @Override
        public String getCreatorModId(ItemStack stack) {
            return "gtceu";
        }
    }

    private static final RegistryObject<Item> TOKEN =
        ITEMS.register("gregsingularity_factory_token", TokenItem::new);

    private FactoryToken() {}

    static void register(IEventBus bus) {
        ITEMS.register(bus);
        bus.addListener(FactoryToken::addToCreativeTab);
    }

    private static void addToCreativeTab(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey().m_135782_().equals(ITEMS_TAB)) event.accept(TOKEN);
    }
}
