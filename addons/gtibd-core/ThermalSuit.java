package gtibd.addon;

import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import earth.terrarium.adastra.common.items.armor.materials.SpaceSuitMaterial;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.level.Level;
import net.minecraftforge.client.extensions.common.IClientItemExtensions;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;

import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;

final class ThermalSuit {
    private static final DeferredRegister<Item> ITEMS = DeferredRegister.create(ForgeRegistries.ITEMS, "ad_astra");
    private static final String TEXT = "message.gregsingularity.thermal_suit.";

    enum Form {
        EVA(2000), HEAT(3000), CRYO(4000), REFRACTORY(4000), PRESSURE(4000);

        final String id = name().toLowerCase(Locale.ROOT);
        final int chestOxygen;

        Form(int chestOxygen) { this.chestOxygen = chestOxygen; }

        String texture(String pass) {
            return "gtibd_core:textures/models/armor/" + ("overlay".equals(pass) ? "thermal_clear" : id) + ".png";
        }
    }

    interface Wearable { Form form(); }

    private ThermalSuit() {}

    static void register(IEventBus bus) {
        for (Form form : Form.values()) {
            for (ArmorItem.Type type : ArmorItem.Type.values()) {
                if (form == Form.EVA && type == ArmorItem.Type.CHESTPLATE) continue;
                var name = "gregsingularity_" + form.id + "_" + type.name().toLowerCase(Locale.ROOT);
                ITEMS.register(name, () -> type == ArmorItem.Type.CHESTPLATE
                    ? new Chest(form) : new Piece(form, type));
            }
        }
        ITEMS.register(bus);
        bus.addListener(ThermalSuit::fillTab);
    }

    private static void fillTab(BuildCreativeModeTabContentsEvent event) {
        if (event.getTabKey().m_135782_().toString().equals("ad_astra:main"))
            ITEMS.getEntries().forEach(event::accept);
    }

    static final class Chest extends TierOneLaunch.EvaChest implements Wearable {
        private final Form form;

        Chest(Form form) {
            super(new SpaceSuitMaterial(), form.chestOxygen);
            this.form = form;
        }

        @Override public Form form() { return form; }

        @Override public void initializeClient(Consumer<IClientItemExtensions> consumer) {
            consumer.accept(ThermalSuitClient.EXTENSIONS);
        }

        @Override public String getArmorTexture(ItemStack stack, Entity entity, EquipmentSlot slot, String pass) {
            return form.texture(pass);
        }

        @Override public void m_7373_(ItemStack stack, Level level, List<Component> tip, TooltipFlag flag) {
            super.m_7373_(stack, level, tip, flag);
            tip.add(Component.m_237115_(TEXT + form.id));
        }
    }

    private static final class Piece extends SpaceSuitItem implements Wearable {
        private final Form form;

        Piece(Form form, ArmorItem.Type type) {
            super(new SpaceSuitMaterial(), type, form == Form.CRYO ? 1000 : 750, new Item.Properties());
            this.form = form;
        }

        @Override public Form form() { return form; }

        @Override public void initializeClient(Consumer<IClientItemExtensions> consumer) {
            consumer.accept(ThermalSuitClient.EXTENSIONS);
        }

        @Override public String getArmorTexture(ItemStack stack, Entity entity, EquipmentSlot slot, String pass) {
            return form.texture(pass);
        }

        @Override public void m_7373_(ItemStack stack, Level level, List<Component> tip, TooltipFlag flag) {
            super.m_7373_(stack, level, tip, flag);
            tip.add(Component.m_237115_(TEXT + form.id));
        }
    }
}
