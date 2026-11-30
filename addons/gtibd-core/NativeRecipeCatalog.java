package gtibd.addon;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.gregtechceu.gtceu.api.data.chemical.material.ItemMaterialData;
import com.gregtechceu.gtceu.api.recipe.GTRecipe;
import com.gregtechceu.gtceu.api.recipe.GTRecipeType;
import dev.latvian.mods.kubejs.bindings.event.ServerEvents;
import dev.latvian.mods.kubejs.generator.DataJsonGenerator;
import dev.latvian.mods.kubejs.script.ScriptType;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.zip.GZIPInputStream;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.crafting.Recipe;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.IForgeRegistry;

final class NativeRecipeCatalog {
    private static final String RESOURCE = "/gtibd-recipes.json.gz";
    private static final JsonObject DATA = load();
    private static final List<Definition> RECIPES = prepareRecipes(DATA.getAsJsonObject("add"));
    private static final List<ResourceLocation> REMOVALS = prepareRemovals();
    private static final ResourceLocation END_STONE = new ResourceLocation("minecraft", "end_stone");
    private static final JsonElement DISABLED = JsonParser.parseString(
        "{\"type\":\"minecraft:crafting_shapeless\",\"conditions\":[{\"type\":\"forge:false\"}]}");

    private NativeRecipeCatalog() {}

    static void generate(DataJsonGenerator generator) {
        var types = new HashMap<ResourceLocation, Boolean>();
        var items = new HashMap<ResourceLocation, Boolean>();
        var fluids = new HashMap<ResourceLocation, Boolean>();
        for (var recipe : RECIPES) {
            if (types.computeIfAbsent(recipe.type(), NativeRecipeCatalog::supportsRecipeType)
                    && allPresent(recipe.items(), ForgeRegistries.ITEMS, items)
                    && allPresent(recipe.fluids(), ForgeRegistries.FLUIDS, fluids)) {
                generator.json(recipe.path(), recipe.json());
            }
        }
        // A failing Forge condition masks the lower-priority stock recipe with this ID.
        for (var path : REMOVALS) generator.json(path, DISABLED);
    }

    private static boolean supportsRecipeType(ResourceLocation type) {
        return ForgeRegistries.RECIPE_SERIALIZERS.containsKey(type)
            || ForgeRegistries.RECIPE_TYPES.getValue(type) instanceof GTRecipeType;
    }

    private static boolean allPresent(List<ResourceLocation> references, IForgeRegistry<?> registry,
            Map<ResourceLocation, Boolean> available) {
        for (var id : references) {
            if (!available.computeIfAbsent(id, registry::containsKey)) return false;
        }
        return true;
    }

    static void configureReload() {
        var suppressed = new HashSet<Item>();
        for (var value : DATA.getAsJsonArray("suppress_recycling")) {
            var id = new ResourceLocation(value.getAsString());
            if (!id.equals(END_STONE) && ForgeRegistries.ITEMS.containsKey(id)) {
                suppressed.add(ForgeRegistries.ITEMS.getValue(id));
            }
        }
        // GTCEu needs a recipe listener to rebuild its proxy recipes and recycling on data reload.
        ServerEvents.RECIPES.listenJava(ScriptType.SERVER, null, event -> {
            ItemMaterialData.clearMaterialInfo(ForgeRegistries.ITEMS.getValue(END_STONE));
            suppressed.forEach(ItemMaterialData::clearMaterialInfo);
            ItemMaterialData.UNRESOLVED_ITEM_MATERIAL_INFO.keySet()
                .removeIf(stack -> suppressed.contains(stack.m_41720_()));
            return null;
        });
    }

    static void configureMachineDisplay(Map<ResourceLocation, Recipe<?>> recipes) {
        // GTCEu normally calculates space for these condition indicators when building a script recipe.
        for (var definition : RECIPES) {
            if (recipes.get(definition.id()) instanceof GTRecipe recipe && !recipe.conditions.isEmpty()) {
                recipe.recipeType.setMinRecipeConditions(recipe.conditions.size());
            }
        }
    }

    private record Definition(ResourceLocation id, ResourceLocation path, ResourceLocation type, JsonObject json,
                              List<ResourceLocation> items, List<ResourceLocation> fluids) {}

    private static List<Definition> prepareRecipes(JsonObject recipes) {
        var result = new ArrayList<Definition>(recipes.size());
        for (var entry : recipes.entrySet()) {
            var id = new ResourceLocation(entry.getKey());
            var json = entry.getValue().getAsJsonObject();
            var items = new HashSet<ResourceLocation>();
            var fluids = new HashSet<ResourceLocation>();
            collectReferences(json, items, fluids);
            var type = new ResourceLocation(json.get("type").getAsString());
            result.add(new Definition(id, recipePath(id), type, json, List.copyOf(items), List.copyOf(fluids)));
        }
        return List.copyOf(result);
    }

    private static List<ResourceLocation> prepareRemovals() {
        var result = new ArrayList<ResourceLocation>();
        for (var id : DATA.getAsJsonArray("remove")) {
            result.add(recipePath(new ResourceLocation(id.getAsString())));
        }
        return List.copyOf(result);
    }

    private static void collectReferences(JsonElement value, HashSet<ResourceLocation> items,
            HashSet<ResourceLocation> fluids) {
        if (value.isJsonArray()) {
            for (var element : value.getAsJsonArray()) {
                collectReferences(element, items, fluids);
            }
        } else if (value.isJsonObject()) {
            for (var field : value.getAsJsonObject().entrySet()) {
                var element = field.getValue();
                switch (field.getKey()) {
                    case "item", "result" -> addReference(items, element);
                    case "fluid" -> addReference(fluids, element);
                }
                collectReferences(element, items, fluids);
            }
        }
    }

    private static void addReference(HashSet<ResourceLocation> references, JsonElement element) {
        if (!element.isJsonPrimitive() || !element.getAsJsonPrimitive().isString()) return;
        var value = element.getAsString();
        if (!value.contains(":")) return;
        var id = ResourceLocation.m_135820_(value);
        if (id != null) references.add(id);
    }

    private static ResourceLocation recipePath(ResourceLocation recipe) {
        return new ResourceLocation(recipe.m_135827_(), "recipes/" + recipe.m_135815_());
    }

    private static void merge(JsonObject catalog, String resource) throws IOException {
        try (var stream = NativeRecipeCatalog.class.getResourceAsStream(resource)) {
            if (stream == null) throw new FileNotFoundException(resource);
            var patch = JsonParser.parseReader(new InputStreamReader(stream, StandardCharsets.UTF_8)).getAsJsonObject();
            var recipes = catalog.getAsJsonObject("add");
            var removals = catalog.getAsJsonArray("remove");
            for (var id : patch.getAsJsonArray("remove")) {
                recipes.remove(id.getAsString());
                removals.add(id);
            }
            for (var entry : patch.getAsJsonObject("add").entrySet()) {
                recipes.add(entry.getKey(), entry.getValue());
                removals.remove(new com.google.gson.JsonPrimitive(entry.getKey()));
            }
            // Items whose recipes the patch rebuilt must not recycle into GTCEu's stock bill of materials.
            if (patch.has("suppress_recycling")) {
                var suppressed = catalog.getAsJsonArray("suppress_recycling");
                for (var id : patch.getAsJsonArray("suppress_recycling")) {
                    if (!suppressed.contains(id)) suppressed.add(id);
                }
            }
        }
    }

    private static JsonObject load() {
        try (var stream = NativeRecipeCatalog.class.getResourceAsStream(RESOURCE)) {
            if (stream == null) throw new FileNotFoundException(RESOURCE);
            try (var reader = new InputStreamReader(new GZIPInputStream(stream), StandardCharsets.UTF_8)) {
                JsonObject catalog = JsonParser.parseReader(reader).getAsJsonObject();
                merge(catalog, "/gs-logistics-recipes.json");
                merge(catalog, "/gs-automation-recipes.json");
                return catalog;
            }
        } catch (IOException e) {
            throw new IllegalStateException("Failed to read GregSingularity Core recipes", e);
        }
    }
}
