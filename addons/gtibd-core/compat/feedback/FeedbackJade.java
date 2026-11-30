package gtibd.addon.compat.feedback;

import com.gregtechceu.gtceu.api.block.MetaMachineBlock;
import com.gregtechceu.gtceu.api.blockentity.MetaMachineBlockEntity;
import com.gregtechceu.gtceu.api.machine.IMachineBlockEntity;
import com.gregtechceu.gtceu.api.machine.property.GTMachineModelProperties;
import com.gregtechceu.gtceu.api.machine.trait.RecipeLogic;
import gtibd.addon.FieldBloomery;
import gtibd.addon.FieldworkSpace;
import gtibd.addon.Spaceport;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.Block;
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
public final class FeedbackJade implements IWailaPlugin {
    @Override public void register(IWailaCommonRegistration registration) {
        registration.registerBlockDataProvider(Bloomery.INSTANCE, MetaMachineBlockEntity.class);
    }

    @Override public void registerClient(IWailaClientRegistration registration) {
        registration.registerBlockComponent(Bloomery.INSTANCE, MetaMachineBlock.class);
        // Pad cells are several private block classes; the provider filters them itself.
        registration.registerBlockComponent(LaunchPad.INSTANCE, Block.class);
    }

    private enum Bloomery implements IServerDataProvider<BlockAccessor>, IBlockComponentProvider {
        INSTANCE;

        private static final ResourceLocation ID = new ResourceLocation(FieldworkSpace.MOD, "field_bloomery");
        private static final String PROGRESS = "gregsingularity_bloomery_progress";

        @Override public ResourceLocation getUid() { return ID; }

        private static FieldBloomery bloomery(BlockAccessor accessor) {
            return accessor.getBlockEntity() instanceof IMachineBlockEntity holder
                && holder.getMetaMachine() instanceof FieldBloomery bloomery ? bloomery : null;
        }

        @Override public void appendServerData(CompoundTag data, BlockAccessor accessor) {
            var bloomery = bloomery(accessor);
            if (bloomery != null) data.m_128405_(PROGRESS, (int) (bloomery.getRecipeLogic().getProgressPercent() * 100));
        }

        @Override public void appendTooltip(ITooltip tooltip, BlockAccessor accessor, IPluginConfig config) {
            if (bloomery(accessor) == null) return;
            var state = accessor.getBlockState();
            String key = "tooltip.gregsingularity.bloomery.";
            if (!state.m_61143_(GTMachineModelProperties.IS_FORMED)) {
                tooltip.add(Component.m_237115_(key + "unassembled"));
            } else if (state.m_61143_(GTMachineModelProperties.RECIPE_LOGIC_STATUS) == RecipeLogic.Status.WORKING) {
                tooltip.add(Component.m_237110_(key + "lit", accessor.getServerData().m_128451_(PROGRESS)));
            } else {
                tooltip.add(Component.m_237115_(key + "cold"));
            }
        }
    }

    private enum LaunchPad implements IBlockComponentProvider {
        INSTANCE;

        private static final ResourceLocation ID = new ResourceLocation(FieldworkSpace.MOD, "launch_pad");

        @Override public ResourceLocation getUid() { return ID; }

        @Override public void appendTooltip(ITooltip tooltip, BlockAccessor accessor, IPluginConfig config) {
            for (var line : Spaceport.padTooltip(accessor.getLevel(), accessor.getPosition())) tooltip.add(line);
        }
    }
}
