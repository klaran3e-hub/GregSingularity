package gtibd.addon;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.TagKey;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.CampfireBlock;
import net.minecraft.world.level.block.entity.CampfireBlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.registries.ForgeRegistries;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class CampfireFuel {
    private static final String BURN_UNTIL = "gregsingularity:campfire_burn_until";
    private static final String LOADED_FUEL = "gregsingularity:campfire_loaded_fuel";
    private static final int COAL_TICKS = 512 * 20;
    private static final TagKey<Item> COALS = tag("minecraft", "coals");
    private static final TagKey<Item> COAL_GEMS = tag("forge", "gems/coal");
    private static final TagKey<Item> LOGS = tag("minecraft", "logs");
    private static final TagKey<Item> PLANKS = tag("minecraft", "planks");
    private static final TagKey<Item> SLABS = tag("minecraft", "wooden_slabs");
    private static final TagKey<Item> STAIRS = tag("minecraft", "wooden_stairs");
    private static final TagKey<Item> WOODEN_RODS = tag("forge", "rods/wooden");

    private CampfireFuel() {}

    private static TagKey<Item> tag(String namespace, String path) {
        return TagKey.m_203882_(Registries.f_256913_, new ResourceLocation(namespace, path));
    }

    private static int fuelTicks(ItemStack held, ResourceLocation id) {
        if (held.m_204117_(COALS) || held.m_204117_(COAL_GEMS)) return COAL_TICKS;
        if (held.m_204117_(LOGS)) return 192 * 20;
        if (held.m_204117_(PLANKS)) return 32 * 20;
        if (held.m_204117_(STAIRS)) return 24 * 20;
        if (held.m_204117_(SLABS)) return 16 * 20;
        if (held.m_204117_(WOODEN_RODS) || id.equals(new ResourceLocation("minecraft", "stick"))) return 8 * 20;
        return 0;
    }

    public static boolean tick(Level level, BlockPos pos, BlockState state, CampfireBlockEntity fire) {
        var data = fire.getPersistentData();
        long now = level.m_46467_();
        if (!data.m_128441_(BURN_UNTIL)) {
            data.m_128356_(BURN_UNTIL, now + COAL_TICKS);
            fire.m_6596_();
        }
        if (data.m_128454_(BURN_UNTIL) > now) return true;
        CampfireBlock.m_152749_(null, level, pos, state);
        level.m_46597_(pos, state.m_61124_(CampfireBlock.f_51227_, false));
        return false;
    }

    static int seconds(CampfireBlockEntity fire, BlockState state, long time) {
        var data = fire.getPersistentData();
        long ticks = state.m_61143_(CampfireBlock.f_51227_)
            ? (data.m_128441_(BURN_UNTIL) ? data.m_128454_(BURN_UNTIL) - time : COAL_TICKS)
            : data.m_128451_(LOADED_FUEL);
        return (int) ((Math.max(0, ticks) + 19) / 20);
    }

    @SubscribeEvent public static void interact(PlayerInteractEvent.RightClickBlock event) {
        var level = event.getLevel();
        var pos = event.getPos();
        var state = level.m_8055_(pos);
        if (!(state.m_60734_() instanceof CampfireBlock) || state.m_61143_(CampfireBlock.f_51227_)) return;
        var held = event.getItemStack();
        if (held.m_41619_()) return;
        var id = ForgeRegistries.ITEMS.getKey(held.m_41720_());
        if (id == null) return;
        boolean drill = id.equals(new ResourceLocation("gtceu", "gregsingularity_fire_drill"));
        boolean vanillaIgniter = id.m_135827_().equals("minecraft")
            && (id.m_135815_().equals("fire_charge") || id.m_135815_().equals("flint_and_steel"));
        int fuel = fuelTicks(held, id);
        var player = event.getEntity();
        if (!drill && !vanillaIgniter && (fuel == 0 || player.m_20142_())) return;
        if (!(level.m_7702_(pos) instanceof CampfireBlockEntity fire)) return;

        boolean client = level.m_5776_();
        event.setCancellationResult(InteractionResult.m_19078_(client));
        event.setCanceled(true);
        if (client) return;

        var data = fire.getPersistentData();
        int loaded = data.m_128451_(LOADED_FUEL);
        String status;
        if (state.m_61143_(CampfireBlock.f_51229_)) {
            status = "waterlogged";
        } else if (vanillaIgniter) {
            status = "drill_required";
        } else if (drill && loaded > 0) {
            data.m_128356_(BURN_UNTIL, level.m_46467_() + loaded);
            data.m_128473_(LOADED_FUEL);
            fire.m_6596_();
            level.m_46597_(pos, state.m_61124_(CampfireBlock.f_51227_, true));
            if (!player.m_7500_()) held.m_41622_(1, player, p -> p.m_21190_(event.getHand()));
            level.m_5594_(null, pos, SoundEvents.f_11874_, SoundSource.BLOCKS, .9f, .9f);
            return;
        } else if (drill) {
            status = "fuel_required";
        } else if (loaded > 0) {
            status = "already_loaded";
        } else {
            data.m_128405_(LOADED_FUEL, fuel);
            data.m_128356_(BURN_UNTIL, 0);
            fire.m_6596_();
            if (!player.m_7500_()) held.m_41774_(1);
            status = "loaded";
        }
        player.m_5661_(Component.m_237115_("message.gregsingularity.campfire." + status), true);
    }
}
