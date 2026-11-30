package gtibd.addon.compat.mixin.compat;

import net.minecraft.client.Minecraft;
import org.lwjgl.glfw.GLFW;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Pseudo
@Mixin(targets = "dev.ftb.mods.ftbquests.client.gui.quests.QuestPanel", remap = false)
abstract class QuestMapPanningMixin {
    @Shadow protected double questX;
    @Shadow protected double questY;
    @Unique private double gregsingularity$lastQuestX = Double.NaN;
    @Unique private double gregsingularity$lastQuestY = Double.NaN;
    @Unique private boolean gregsingularity$panning;

    @Inject(method = "drawOffsetBackground", at = @At("HEAD"), cancellable = true)
    private void gregsingularity$skipConnectionLinesWhileDragging(CallbackInfo callback) {
        long window = Minecraft.m_91087_().m_91268_().m_85439_();
        boolean leftHeld = GLFW.glfwGetMouseButton(window, GLFW.GLFW_MOUSE_BUTTON_LEFT) == GLFW.GLFW_PRESS;
        boolean moved = !Double.isNaN(gregsingularity$lastQuestX)
                && (gregsingularity$lastQuestX != questX || gregsingularity$lastQuestY != questY);
        gregsingularity$lastQuestX = questX;
        gregsingularity$lastQuestY = questY;
        gregsingularity$panning = leftHeld && (gregsingularity$panning || moved);
        if (gregsingularity$panning) {
            callback.cancel();
        }
    }
}
