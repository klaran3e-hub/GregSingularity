package gtibd.addon;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonSyntaxException;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.core.NonNullList;
import net.minecraft.core.RegistryAccess;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.inventory.CraftingContainer;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.crafting.Ingredient;
import net.minecraft.world.item.crafting.RecipeSerializer;
import net.minecraft.world.item.crafting.ShapedRecipe;
import net.minecraft.world.item.crafting.ShapelessRecipe;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegisterEvent;

/**
 * Workbench recipes in which a knife, saw, hammer or other hand tool stays in the grid and wears down.
 * {@code gregsingularity:tool_shaped} and {@code gregsingularity:tool_shapeless} read the vanilla crafting
 * JSON plus a {@code tool_actions} list. Each action names an {@code ingredient} and one {@code type}:
 * {@code damage} (with {@code damage}, default 1) takes durability and breaks the tool at zero,
 * {@code keep} returns the item unchanged, {@code replace} returns {@code result} instead. A slot uses the
 * first matching action; other slots keep their usual container item, such as an empty bucket.
 */
@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, bus = Mod.EventBusSubscriber.Bus.MOD)
public final class ToolCraftingRecipes {
    public static final String NAMESPACE = "gregsingularity";
    private static final ShapedSerializer SHAPED = new ShapedSerializer();
    private static final ShapelessSerializer SHAPELESS = new ShapelessSerializer();

    private ToolCraftingRecipes() {}

    @SubscribeEvent
    public static void register(RegisterEvent event) {
        event.register(ForgeRegistries.Keys.RECIPE_SERIALIZERS, helper -> {
            helper.register(new ResourceLocation(NAMESPACE, "tool_shaped"), SHAPED);
            helper.register(new ResourceLocation(NAMESPACE, "tool_shapeless"), SHAPELESS);
        });
    }

    enum Kind { DAMAGE, KEEP, REPLACE }

    record Action(Kind kind, Ingredient ingredient, int damage, ItemStack replacement) {
        static Action fromJson(JsonObject json) {
            if (!json.has("ingredient")) throw new JsonSyntaxException("Tool action without an ingredient");
            var ingredient = Ingredient.m_43917_(json.get("ingredient"));
            var type = json.has("type") ? json.get("type").getAsString() : "damage";
            return switch (type) {
                case "damage" -> new Action(Kind.DAMAGE, ingredient,
                    json.has("damage") ? json.get("damage").getAsInt() : 1, ItemStack.f_41583_);
                case "keep" -> new Action(Kind.KEEP, ingredient, 0, ItemStack.f_41583_);
                case "replace" -> {
                    if (!json.has("result")) throw new JsonSyntaxException("Replace action without a result");
                    yield new Action(Kind.REPLACE, ingredient, 0, ShapedRecipe.m_151274_(json.getAsJsonObject("result")));
                }
                default -> throw new JsonSyntaxException("Unknown tool action " + type);
            };
        }

        static Action fromNetwork(FriendlyByteBuf buffer) {
            var kind = Kind.values()[buffer.m_130242_()];
            var ingredient = Ingredient.m_43940_(buffer);
            var damage = buffer.m_130242_();
            var replacement = buffer.m_130267_();
            return new Action(kind, ingredient, damage, replacement);
        }

        void toNetwork(FriendlyByteBuf buffer) {
            buffer.m_130130_(kind.ordinal());
            ingredient.m_43923_(buffer);
            buffer.m_130130_(damage);
            buffer.m_130055_(replacement);
        }

        ItemStack remainder(ItemStack used) {
            return switch (kind) {
                case KEEP -> used.m_255036_(1);
                case REPLACE -> replacement.m_41777_();
                case DAMAGE -> {
                    var tool = used.m_255036_(1);
                    if (!tool.m_41763_()) yield tool;
                    tool.m_41721_(tool.m_41773_() + damage);
                    yield tool.m_41773_() >= tool.m_41776_() ? ItemStack.f_41583_ : tool;
                }
            };
        }
    }

    static List<Action> actionsFromJson(JsonObject json) {
        var actions = new ArrayList<Action>();
        if (json.has("tool_actions")) {
            JsonArray list = json.getAsJsonArray("tool_actions");
            for (var element : list) actions.add(Action.fromJson(element.getAsJsonObject()));
        }
        return List.copyOf(actions);
    }

    static List<Action> actionsFromNetwork(FriendlyByteBuf buffer) {
        var actions = new ArrayList<Action>();
        for (int count = buffer.m_130242_(); count > 0; count--) actions.add(Action.fromNetwork(buffer));
        return List.copyOf(actions);
    }

    static void actionsToNetwork(FriendlyByteBuf buffer, List<Action> actions) {
        buffer.m_130130_(actions.size());
        actions.forEach(action -> action.toNetwork(buffer));
    }

    static NonNullList<ItemStack> remainders(CraftingContainer grid, NonNullList<ItemStack> defaults, List<Action> actions) {
        for (int slot = 0; slot < grid.m_6643_(); slot++) {
            var stack = grid.m_8020_(slot);
            if (stack.m_41619_()) continue;
            for (var action : actions) {
                if (action.ingredient().test(stack)) {
                    defaults.set(slot, action.remainder(stack));
                    break;
                }
            }
        }
        return defaults;
    }

    public static final class Shaped extends ShapedRecipe {
        private final List<Action> actions;

        Shaped(ShapedRecipe recipe, List<Action> actions) {
            super(recipe.m_6423_(), recipe.m_6076_(), recipe.m_245232_(), recipe.getRecipeWidth(), recipe.getRecipeHeight(),
                recipe.m_7527_(), recipe.m_8043_(RegistryAccess.f_243945_), recipe.m_271738_());
            this.actions = actions;
        }

        @Override
        public NonNullList<ItemStack> m_7457_(CraftingContainer grid) {
            return remainders(grid, super.m_7457_(grid), actions);
        }

        @Override
        public RecipeSerializer<?> m_7707_() {
            return SHAPED;
        }
    }

    public static final class Shapeless extends ShapelessRecipe {
        private final List<Action> actions;

        Shapeless(ShapelessRecipe recipe, List<Action> actions) {
            super(recipe.m_6423_(), recipe.m_6076_(), recipe.m_245232_(), recipe.m_8043_(RegistryAccess.f_243945_),
                recipe.m_7527_());
            this.actions = actions;
        }

        @Override
        public NonNullList<ItemStack> m_7457_(CraftingContainer grid) {
            return remainders(grid, super.m_7457_(grid), actions);
        }

        @Override
        public RecipeSerializer<?> m_7707_() {
            return SHAPELESS;
        }
    }

    private static final class ShapedSerializer implements RecipeSerializer<Shaped> {
        private final ShapedRecipe.Serializer base = new ShapedRecipe.Serializer();

        @Override
        public Shaped m_6729_(ResourceLocation id, JsonObject json) {
            return new Shaped(base.m_6729_(id, json), actionsFromJson(json));
        }

        @Override
        public Shaped m_8005_(ResourceLocation id, FriendlyByteBuf buffer) {
            var recipe = base.m_8005_(id, buffer);
            return new Shaped(recipe, actionsFromNetwork(buffer));
        }

        @Override
        public void m_6178_(FriendlyByteBuf buffer, Shaped recipe) {
            base.m_6178_(buffer, recipe);
            actionsToNetwork(buffer, recipe.actions);
        }
    }

    private static final class ShapelessSerializer implements RecipeSerializer<Shapeless> {
        private final ShapelessRecipe.Serializer base = new ShapelessRecipe.Serializer();

        @Override
        public Shapeless m_6729_(ResourceLocation id, JsonObject json) {
            return new Shapeless(base.m_6729_(id, json), actionsFromJson(json));
        }

        @Override
        public Shapeless m_8005_(ResourceLocation id, FriendlyByteBuf buffer) {
            var recipe = base.m_8005_(id, buffer);
            return new Shapeless(recipe, actionsFromNetwork(buffer));
        }

        @Override
        public void m_6178_(FriendlyByteBuf buffer, Shapeless recipe) {
            base.m_6178_(buffer, recipe);
            actionsToNetwork(buffer, recipe.actions);
        }
    }
}
