package gtibd.addon.compat.mixin.compat;

import gtibd.addon.compat.PneumaticPower;
import me.desht.pneumaticcraft.common.block.entity.PneumaticDynamoBlockEntity;
import net.minecraft.core.Direction;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraftforge.common.capabilities.Capability;
import net.minecraftforge.common.util.LazyOptional;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

@Pseudo
@Mixin(targets="me.desht.pneumaticcraft.common.block.entity.PneumaticDynamoBlockEntity",remap=false)
abstract class PneumaticDynamoEuMixin {
    @Redirect(method="tickServer",at=@At(value="INVOKE",target="Lnet/minecraft/world/level/block/entity/BlockEntity;getCapability(Lnet/minecraftforge/common/capabilities/Capability;Lnet/minecraft/core/Direction;)Lnet/minecraftforge/common/util/LazyOptional;"))
    private <T> LazyOptional<T> gregsingularity$pushEu(BlockEntity target, Capability<T> ignored, Direction side) {
        PneumaticPower.sendDynamo((PneumaticDynamoBlockEntity)(Object)this,target,side);
        return LazyOptional.empty();
    }
}
