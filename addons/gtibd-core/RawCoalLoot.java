package gtibd.addon;

import com.mojang.serialization.Codec;
import com.mojang.serialization.codecs.RecordCodecBuilder;
import it.unimi.dsi.fastutil.objects.ObjectArrayList;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.TagKey;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.storage.loot.LootContext;
import net.minecraft.world.level.storage.loot.parameters.LootContextParams;
import net.minecraft.world.level.storage.loot.predicates.LootItemCondition;
import net.minecraftforge.common.loot.IGlobalLootModifier;
import net.minecraftforge.common.loot.LootModifier;
import net.minecraftforge.event.level.BlockEvent;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class RawCoalLoot extends LootModifier {
    private static final TagKey<Block> COAL = TagKey.m_203882_(Registries.f_256747_, new ResourceLocation("forge", "ores/coal"));
    private static final Codec<RawCoalLoot> CODEC = RecordCodecBuilder.create(instance ->
        codecStart(instance).apply(instance, RawCoalLoot::new));

    private RawCoalLoot(LootItemCondition[] conditions) { super(conditions); }

    static void register(IEventBus bus) {
        var codecs = DeferredRegister.create(ForgeRegistries.Keys.GLOBAL_LOOT_MODIFIER_SERIALIZERS, FieldworkSpace.MOD);
        codecs.register("raw_coal_ore", () -> CODEC);
        codecs.register(bus);
    }

    @Override public Codec<? extends IGlobalLootModifier> codec() { return CODEC; }

    @Override protected ObjectArrayList<ItemStack> doApply(ObjectArrayList<ItemStack> loot, LootContext context) {
        var state = context.m_78953_(LootContextParams.f_81461_);
        if (state != null && state.m_204336_(COAL) && !loot.isEmpty()) {
            loot.clear();
            loot.add(new ItemStack(state.m_60734_()));
        }
        return loot;
    }

    @SubscribeEvent public static void removeExperience(BlockEvent.BreakEvent event) {
        if (event.getState().m_204336_(COAL)) event.setExpToDrop(0);
    }
}
