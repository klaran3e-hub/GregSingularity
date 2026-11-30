package gtibd.addon;

import java.util.Locale;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.CampfireBlock;
import net.minecraft.world.level.block.entity.CampfireBlockEntity;
import snownee.jade.api.BlockAccessor;
import snownee.jade.api.IBlockComponentProvider;
import snownee.jade.api.IServerDataProvider;
import snownee.jade.api.ITooltip;
import snownee.jade.api.IWailaClientRegistration;
import snownee.jade.api.IWailaCommonRegistration;
import snownee.jade.api.IWailaPlugin;
import snownee.jade.api.WailaPlugin;
import snownee.jade.api.config.IPluginConfig;

@WailaPlugin(FieldworkSpace.MOD)
public final class CampfireJade implements IWailaPlugin {
    @Override public void register(IWailaCommonRegistration registration) {
        registration.registerBlockDataProvider(Timer.INSTANCE, CampfireBlockEntity.class);
    }

    @Override public void registerClient(IWailaClientRegistration registration) {
        registration.registerBlockComponent(Timer.INSTANCE, CampfireBlock.class);
    }

    private enum Timer implements IServerDataProvider<BlockAccessor>, IBlockComponentProvider {
        INSTANCE;

        private static final ResourceLocation ID = FieldworkSpace.id("campfire_fuel");
        private static final String SECONDS = "gregsingularity_campfire_seconds";

        @Override public ResourceLocation getUid() { return ID; }

        @Override public void appendServerData(CompoundTag data, BlockAccessor accessor) {
            if (accessor.getBlockEntity() instanceof CampfireBlockEntity fire) {
                data.m_128405_(SECONDS, CampfireFuel.seconds(fire, accessor.getBlockState(), accessor.getLevel().m_46467_()));
            }
        }

        @Override public void appendTooltip(ITooltip tooltip, BlockAccessor accessor, IPluginConfig config) {
            var data = accessor.getServerData();
            if (!data.m_128441_(SECONDS)) return;
            int seconds = data.m_128451_(SECONDS);
            String time = String.format(Locale.ROOT, "%d:%02d", seconds / 60, seconds % 60);
            String state = accessor.getBlockState().m_61143_(CampfireBlock.f_51227_)
                ? "burning" : seconds > 0 ? "ready" : "out";
            tooltip.add(Component.m_237110_("tooltip.gregsingularity.campfire." + state, time));
        }
    }
}
