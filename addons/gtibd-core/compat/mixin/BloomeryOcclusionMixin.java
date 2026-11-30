package gtibd.addon.compat.mixin;

import gtibd.addon.BloomeryPartState;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.block.state.BlockState;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Mutable;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = BlockBehaviour.BlockStateBase.class, remap = false)
abstract class BloomeryOcclusionMixin {
    @Shadow @Final @Mutable private boolean f_60601_;
    @Shadow @Final @Mutable private BlockBehaviour.StatePredicate f_60604_;

    @Inject(method = "m_60611_()V", at = @At("HEAD"))
    private void gregsingularity$lightAssembledBloomery(CallbackInfo callback) {
        if (!f_60601_) return;
        BlockState state = (BlockState) (Object) this;
        if (state.m_61138_(BloomeryPartState.ASSEMBLED) && state.m_61143_(BloomeryPartState.ASSEMBLED)
                && state.m_61148_().keySet().stream().anyMatch(property -> property == BloomeryPartState.ASSEMBLED)) {
            f_60601_ = false;
            f_60604_ = (block, level, position) -> false;
        }
    }
}
