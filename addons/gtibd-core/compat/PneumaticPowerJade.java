package gtibd.addon.compat;

import gtibd.addon.FieldworkSpace;
import me.desht.pneumaticcraft.common.block.PressureChamberValveBlock;
import me.desht.pneumaticcraft.common.block.entity.PressureChamberValveBlockEntity;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.fml.ModList;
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
public final class PneumaticPowerJade implements IWailaPlugin {
    @Override public void register(IWailaCommonRegistration registration) {
        if (ModList.get().isLoaded("pneumaticcraft"))
            registration.registerBlockDataProvider(Hatch.INSTANCE,PressureChamberValveBlockEntity.class);
    }

    @Override public void registerClient(IWailaClientRegistration registration) {
        if (ModList.get().isLoaded("pneumaticcraft"))
            registration.registerBlockComponent(Hatch.INSTANCE,PressureChamberValveBlock.class);
    }

    private enum Hatch implements IServerDataProvider<BlockAccessor>, IBlockComponentProvider {
        INSTANCE;

        private static final ResourceLocation ID = new ResourceLocation(FieldworkSpace.MOD,"pressure_chamber_power");

        @Override public ResourceLocation getUid() { return ID; }

        @Override public void appendServerData(CompoundTag data, BlockAccessor accessor) {
            PneumaticPower.writeDiagnostics(accessor.getBlockEntity(),data);
        }

        @Override public void appendTooltip(ITooltip tooltip, BlockAccessor accessor, IPluginConfig config) {
            var data = accessor.getServerData();
            if (!PneumaticPower.hasDiagnostics(data)) return;
            for (var line : PneumaticPower.diagnostics(data)) tooltip.add(line);
        }
    }
}
