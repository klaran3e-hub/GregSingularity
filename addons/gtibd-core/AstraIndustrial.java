package gtibd.addon;

import java.util.Map;
import java.util.stream.Stream;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.event.BuildCreativeModeTabContentsEvent;
import net.minecraftforge.registries.ForgeRegistries;

public final class AstraIndustrial {
    private static final Map<String, String> REPLACEMENTS = Map.ofEntries(
        Map.entry("steel_plate", "gtceu:steel_plate"),
        Map.entry("steel_ingot", "gtceu:steel_ingot"),
        Map.entry("steel_nugget", "gtceu:steel_nugget"),
        Map.entry("steel_rod", "gtceu:steel_rod"),
        Map.entry("steel_block", "gtceu:steel_block"),
        Map.entry("iron_plate", "gtceu:iron_plate"),
        Map.entry("iron_rod", "gtceu:iron_rod"),
        Map.entry("steel_cable", "gtceu:copper_single_cable"),
        Map.entry("desh_cable", "gtceu:gold_single_cable"),
        Map.entry("desh_fluid_pipe", "gtceu:stainless_steel_normal_fluid_pipe"),
        Map.entry("ostrum_fluid_pipe", "gtceu:titanium_normal_fluid_pipe"),
        Map.entry("cable_duct", "gtceu:gold_single_cable"),
        Map.entry("fluid_pipe_duct", "gtceu:stainless_steel_normal_fluid_pipe"),
        Map.entry("gas_tank", "gtceu:steel_fluid_cell"),
        Map.entry("large_gas_tank", "gtceu:stainless_steel_drum"),
        Map.entry("wrench", "#forge:tools/wrenches"),
        Map.entry("coal_generator", "gtceu:hv_steam_turbine"),
        Map.entry("compressor", "gtceu:hv_compressor"),
        Map.entry("cryo_freezer", "gtceu:vacuum_freezer"),
        Map.entry("energizer", "gtceu:hv_charger_4x"),
        Map.entry("etrionic_blast_furnace", "gtceu:electric_blast_furnace"),
        Map.entry("fuel_refinery", "gtceu:hv_distillery"),
        Map.entry("oxygen_loader", "gtceu:hv_canner"),
        Map.entry("solar_panel", "gtceu:hv_solar_panel"),
        Map.entry("water_pump", "gtceu:infinite_water_cover")
    );

    private static final Map<String, String> RETIRED_SUITS = Map.ofEntries(
        Map.entry("space_helmet", "ad_astra:gregsingularity_eva_helmet"),
        Map.entry("space_suit", "ad_astra:gregsingularity_eva_chest"),
        Map.entry("space_pants", "ad_astra:gregsingularity_eva_leggings"),
        Map.entry("space_boots", "ad_astra:gregsingularity_eva_boots"),
        Map.entry("netherite_space_helmet", "ad_astra:gregsingularity_refractory_helmet"),
        Map.entry("netherite_space_suit", "ad_astra:gregsingularity_refractory_chestplate"),
        Map.entry("netherite_space_pants", "ad_astra:gregsingularity_refractory_leggings"),
        Map.entry("netherite_space_boots", "ad_astra:gregsingularity_refractory_boots"),
        Map.entry("jet_suit_helmet", "ad_astra:gregsingularity_pressure_helmet"),
        Map.entry("jet_suit", "ad_astra:gregsingularity_pressure_chestplate"),
        Map.entry("jet_suit_pants", "ad_astra:gregsingularity_pressure_leggings"),
        Map.entry("jet_suit_boots", "ad_astra:gregsingularity_pressure_boots")
    );

    private AstraIndustrial() {}

    public static String[] retiredPaths() {
        return Stream.concat(REPLACEMENTS.keySet().stream(), RETIRED_SUITS.keySet().stream())
            .sorted().toArray(String[]::new);
    }

    public static String replacement(String path) {
        return RETIRED_SUITS.getOrDefault(path, REPLACEMENTS.get(path));
    }

    public static CompoundTag upgradeSuitTag(CompoundTag tag) {
        String id = tag.m_128461_("id");
        if (!id.startsWith("ad_astra:")) return tag;
        String replacement = RETIRED_SUITS.get(id.substring("ad_astra:".length()));
        if (replacement == null) return tag;
        CompoundTag copy = tag.m_6426_();
        copy.m_128359_("id", replacement);
        return copy;
    }

    static boolean retiredItem(ItemStack stack) {
        var id = ForgeRegistries.ITEMS.getKey(stack.m_41720_());
        return id != null && id.m_135827_().equals("ad_astra") && replacement(id.m_135815_()) != null;
    }

    static void hideCreative(BuildCreativeModeTabContentsEvent event) {
        var entries = event.getEntries();
        var hidden = new java.util.ArrayList<ItemStack>();
        for (var entry : entries) if (retiredItem(entry.getKey())) hidden.add(entry.getKey());
        hidden.forEach(entries::remove);
    }

    public static boolean retiredState(BlockState state) {
        if (state == null) return false;
        var id = ForgeRegistries.BLOCKS.getKey(state.m_60734_());
        return id != null && id.m_135827_().equals("ad_astra") && REPLACEMENTS.containsKey(id.m_135815_());
    }
}
