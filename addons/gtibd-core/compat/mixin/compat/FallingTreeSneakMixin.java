package gtibd.addon.compat.mixin.compat;

import net.minecraft.world.entity.player.Player;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

@Pseudo
@Mixin(targets = "fr.rakambda.fallingtree.forge.common.wrapper.PlayerWrapper", remap = false)
abstract class FallingTreeSneakMixin {
    @Redirect(method = "isCrouching", at = @At(value = "INVOKE",
            target = "Lnet/minecraft/world/entity/player/Player;m_6047_()Z"))
    private boolean gregsingularity$useSneakInput(Player player) {
        return player.m_6144_();
    }
}
