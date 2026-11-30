package gtibd.addon;

import com.gregtechceu.gtceu.api.item.IGTTool;
import com.gregtechceu.gtceu.api.item.tool.GTToolType;
import com.gregtechceu.gtceu.api.item.tool.ToolHelper;
import dev.latvian.mods.kubejs.core.MinecraftServerKJS;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.tags.TagKey;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.DoublePlantBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.DoubleBlockHalf;
import net.minecraftforge.event.entity.player.ItemTooltipEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class SickleWork {
    private static final TagKey<Block> PLANTS = TagKey.m_203882_(Registries.f_256747_, FieldworkSpace.id("sickle_plants"));
    private static final ThreadLocal<Boolean> CUTTING = ThreadLocal.withInitial(() -> false);
    private SickleWork() {}

    private static boolean isSickle(ItemStack stack) {
        return stack.m_41720_() instanceof IGTTool tool && tool.getToolType() == GTToolType.SCYTHE;
    }

    public static boolean swing(ItemStack stack, BlockPos hit, Player player) {
        if (!isSickle(stack) || !(player instanceof ServerPlayer worker)) return false;
        var level = worker.m_284548_();
        var planted = level.m_8055_(hit);
        if (!planted.m_204336_(PLANTS)) return false;
        if (CUTTING.get()) return true;

        BlockPos centre = upperHalf(planted) ? hit.m_7918_(0, -1, 0) : hit;
        boolean sweep = !worker.m_20142_();
        boolean freeBreak = planted.m_60800_(level, hit) == 0;
        ((MinecraftServerKJS) level.m_7654_()).kjs$scheduleInTicks(1, ignored -> {
            if (!worker.m_6084_() || worker.m_284548_() != level || level.m_8055_(hit) == planted) return;
            if (freeBreak && !worker.m_7500_()) ToolHelper.damageItem(stack, worker, 1);
            if (!sweep) return;

            CUTTING.set(true);
            try {
                for (int x = -2; x <= 2; x++) {
                    for (int z = -2; z <= 2; z++) {
                        if (x == 0 && z == 0) continue;
                        if (worker.m_21205_() != stack || stack.m_41619_()) return;
                        BlockPos neighbour = centre.m_7918_(x, 0, z);
                        if (!level.m_46805_(neighbour)) continue;
                        BlockState plant = level.m_8055_(neighbour);
                        if (!plant.m_204336_(PLANTS) || upperHalf(plant)) continue;
                        boolean zeroHardness = plant.m_60800_(level, neighbour) == 0;
                        if (worker.f_8941_.m_9280_(neighbour) && zeroHardness && !worker.m_7500_()) {
                            ToolHelper.damageItem(stack, worker, 1);
                        }
                    }
                }
            } finally {
                CUTTING.remove();
            }
        });
        return true;
    }

    private static boolean upperHalf(BlockState state) {
        return state.m_61138_(DoublePlantBlock.f_52858_) && state.m_61143_(DoublePlantBlock.f_52858_) == DoubleBlockHalf.UPPER;
    }

    @SubscribeEvent public static void tooltip(ItemTooltipEvent event) {
        var stack = event.getItemStack();
        if (isSickle(stack)) event.getToolTip().add(Component.m_237115_("tooltip.gregsingularity.sickle"));
    }
}
