package gtibd.addon;

import com.mojang.blaze3d.platform.Window;
import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.VertexSorting;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.LoadingOverlay;
import net.minecraft.client.gui.screens.Overlay;
import org.joml.Matrix4f;

public final class LoadingOverlayLayout {
    private LoadingOverlayLayout() {}

    public static void render(Overlay overlay, GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
        if (!(overlay instanceof LoadingOverlay)) {
            overlay.m_88315_(graphics, mouseX, mouseY, partialTick);
            return;
        }

        Minecraft client = Minecraft.m_91087_();
        Window window = client.m_91268_();
        double previousScale = window.m_85449_();
        int loadingScale = window.m_85385_(client.f_91066_.m_231928_().m_231551_(), client.m_91390_());
        Matrix4f previousProjection = new Matrix4f(RenderSystem.getProjectionMatrix());
        VertexSorting sorting = RenderSystem.getVertexSorting();

        // The title layout can leave a different projection active when resources are reloaded.
        // Use the same window scale for the loading screen's geometry and its projection.
        graphics.m_280262_();
        window.m_85378_(loadingScale);
        Matrix4f loadingProjection = new Matrix4f(previousProjection)
            .m00(2.0F / Math.max(1, window.m_85445_()))
            .m11(-2.0F / Math.max(1, window.m_85446_()));
        RenderSystem.setProjectionMatrix(loadingProjection, sorting);
        try {
            double mouseScale = previousScale / loadingScale;
            overlay.m_88315_(graphics, (int) (mouseX * mouseScale), (int) (mouseY * mouseScale), partialTick);
            graphics.m_280262_();
        } finally {
            RenderSystem.setProjectionMatrix(previousProjection, sorting);
            if (window.m_85449_() == loadingScale) {
                window.m_85378_(previousScale);
            }
        }
    }
}
