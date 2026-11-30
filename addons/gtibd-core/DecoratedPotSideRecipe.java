package gtibd.addon;

import com.google.gson.JsonObject;
import com.google.gson.JsonSyntaxException;
import net.minecraft.core.RegistryAccess;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.inventory.CraftingContainer;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.crafting.DecoratedPotRecipe;
import net.minecraft.world.item.crafting.RecipeSerializer;
import net.minecraft.world.item.crafting.ShapedRecipe;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.entity.DecoratedPotBlockEntity.Decorations;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegisterEvent;

/** Decorates a plain fired pot in the vanilla top, left, right and bottom side order. */
@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, bus = Mod.EventBusSubscriber.Bus.MOD)
public final class DecoratedPotSideRecipe extends ShapedRecipe {
    private static final Serializer SERIALIZER = new Serializer();

    private DecoratedPotSideRecipe(ShapedRecipe recipe) {
        super(recipe.m_6423_(), recipe.m_6076_(), recipe.m_245232_(), 3, 3, recipe.m_7527_(),
            recipe.m_8043_(RegistryAccess.f_243945_), recipe.m_271738_());
        if (recipe.getRecipeWidth() != 3 || recipe.getRecipeHeight() != 3) {
            throw new JsonSyntaxException("The decorated pot recipe requires a 3x3 pattern: " + recipe.m_6423_());
        }
    }

    @SubscribeEvent
    public static void register(RegisterEvent event) {
        event.register(ForgeRegistries.Keys.RECIPE_SERIALIZERS,
            FieldworkSpace.id("decorated_pot_side"), () -> SERIALIZER);
    }

    @Override
    public boolean m_5818_(CraftingContainer grid, Level level) {
        if (grid.m_39347_() != 3 || grid.m_39346_() != 3) return false;
        var ingredients = m_7527_();
        for (int slot = 0; slot < 9; slot++) {
            if (!ingredients.get(slot).test(grid.m_8020_(slot))) return false;
        }
        return true;
    }

    @Override
    public ItemStack m_5874_(CraftingContainer grid, RegistryAccess access) {
        return DecoratedPotRecipe.m_284234_(new Decorations(
            grid.m_8020_(1).m_41720_(), grid.m_8020_(3).m_41720_(),
            grid.m_8020_(5).m_41720_(), grid.m_8020_(7).m_41720_()));
    }

    @Override
    public RecipeSerializer<?> m_7707_() {
        return SERIALIZER;
    }

    private static final class Serializer implements RecipeSerializer<DecoratedPotSideRecipe> {
        private final ShapedRecipe.Serializer shaped = new ShapedRecipe.Serializer();

        @Override
        public DecoratedPotSideRecipe m_6729_(ResourceLocation id, JsonObject json) {
            return new DecoratedPotSideRecipe(shaped.m_6729_(id, json));
        }

        @Override
        public DecoratedPotSideRecipe m_8005_(ResourceLocation id, FriendlyByteBuf packet) {
            return new DecoratedPotSideRecipe(shaped.m_8005_(id, packet));
        }

        @Override
        public void m_6178_(FriendlyByteBuf packet, DecoratedPotSideRecipe recipe) {
            shaped.m_6178_(packet, recipe);
        }
    }
}
