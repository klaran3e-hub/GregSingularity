package gtibd.addon;

import com.gregtechceu.gtceu.api.item.tool.GTToolType;
import com.gregtechceu.gtceu.api.item.tool.ToolHelper;
import com.gregtechceu.gtceu.api.item.tool.aoe.AoESymmetrical;
import net.minecraft.world.item.ItemStack;

public final class MiningHammers {
    private static final AoESymmetrical PLANE = AoESymmetrical.of(1, 1, 0);

    private MiningHammers() {}

    public static AoESymmetrical area(AoESymmetrical original, ItemStack tool) {
        return ToolHelper.isTool(tool, GTToolType.MINING_HAMMER) ? PLANE : original;
    }

    public static boolean hasAreaBehavior(ItemStack tool) {
        return ToolHelper.isTool(tool, GTToolType.MINING_HAMMER) || ToolHelper.hasBehaviorsTag(tool);
    }
}
