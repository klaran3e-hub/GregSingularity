package gtibd.addon.compat.mixin.compat;

import net.minecraft.resources.ResourceLocation;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.ModifyArgs;
import org.spongepowered.asm.mixin.injection.invoke.arg.Args;

@Pseudo
@Mixin(targets = "com.moojifiji.gtxfa.bees.GTXFABee", remap = false)
abstract class ForestryMutationParentsMixin {
    @ModifyArgs(method = "<clinit>", at = @At(value = "INVOKE",
        target = "Lcom/moojifiji/gtxfa/bees/GTXFABee$BeeData$Builder;parents("
            + "Lnet/minecraft/resources/ResourceLocation;Lnet/minecraft/resources/ResourceLocation;F)"
            + "Lcom/moojifiji/gtxfa/bees/GTXFABee$BeeData$Builder;"), require = 0)
    private static void gregsingularity$restoreResourceBeeParents(Args args) {
        ResourceLocation parent = args.get(0);
        if (!parent.equals(args.get(1))) return;
        // Forestry rejects matching parents. Use the pairs taught by the factory quests.
        switch (parent.toString()) {
            case "gtxfa:coal" -> args.set(1, new ResourceLocation("gtxfa", "iron"));
            case "gtxfa:water" -> args.set(1, new ResourceLocation("forestry", "bee_marshy"));
        }
    }
}
