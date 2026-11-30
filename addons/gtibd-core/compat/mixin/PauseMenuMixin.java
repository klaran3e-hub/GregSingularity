package gtibd.addon.compat.mixin;

import java.util.List;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.screens.PauseScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = PauseScreen.class, remap = false)
abstract class PauseMenuMixin extends Screen {
    @Shadow @Final private static Component f_262322_;
    @Shadow @Final private static Component f_262226_;

    protected PauseMenuMixin(Component title) {
        super(title);
    }

    @Inject(method = "m_7856_", at = @At("TAIL"))
    private void gregsingularity$removeFeedbackButtons(CallbackInfo ci) {
        for (var element : List.copyOf(m_6702_())) {
            if (!(element instanceof AbstractWidget widget)) continue;
            var message = widget.m_6035_().m_214077_();
            if (message.equals(f_262322_.m_214077_()) || message.equals(f_262226_.m_214077_())) {
                m_169411_(widget);
            }
        }
    }
}
