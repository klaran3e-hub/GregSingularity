package gtibd.addon.compat.mixin.compat;

import com.veydiz.pipio.api.conduit.screen.ConduitScreenExtension.UpdateExtendedData;
import com.veydiz.pipio.api.misc.Vector2i;
import com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitData;
import gtibd.addon.compat.pipio.PipioItemWidgets;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Supplier;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.Direction;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Pseudo;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Pseudo
@Mixin(targets = "com.veydiz.pipio.conduits.client.gui.conduit.ItemConduitScreenExtension", remap = false)
abstract class PipioItemScreenMixin {
    @Inject(method = "createWidgets", at = @At("RETURN"), cancellable = true)
    private void gregsingularity$addItemRouting(Screen screen, Supplier<ItemConduitData> data,
            UpdateExtendedData<ItemConduitData> update, Supplier<Direction> direction, Vector2i origin,
            CallbackInfoReturnable<List<AbstractWidget>> callback) {
        var widgets = new ArrayList<>(callback.getReturnValue());
        widgets.remove(2); // The stock Round Robin toggle is replaced by the four-mode selector.
        widgets.addAll(PipioItemWidgets.create(data, update, direction, origin));
        callback.setReturnValue(widgets);
    }
}
