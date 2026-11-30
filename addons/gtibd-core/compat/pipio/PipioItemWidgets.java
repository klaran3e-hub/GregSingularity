package gtibd.addon.compat.pipio;

import com.veydiz.pipio.api.conduit.screen.ConduitScreenExtension.UpdateExtendedData;
import com.veydiz.pipio.api.misc.Vector2i;
import com.veydiz.pipio.conduits.common.conduit.type.item.ItemConduitData;
import java.util.List;
import java.util.Locale;
import java.util.function.Consumer;
import java.util.function.IntSupplier;
import java.util.function.Supplier;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.AbstractWidget;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.components.Tooltip;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;

public final class PipioItemWidgets {
    private static final String KEY = "gui.gregsingularity.pipio.";

    private PipioItemWidgets() {}

    public static List<AbstractWidget> create(Supplier<ItemConduitData> data, UpdateExtendedData<ItemConduitData> update,
            Supplier<Direction> direction, Vector2i origin) {
        Supplier<PipioExtractSettings> settings = () -> (PipioExtractSettings) data.get().compute(direction.get());
        Consumer<Consumer<PipioExtractSettings>> change = edit -> {
            Direction side = direction.get();
            update.update(value -> {
                edit.accept((PipioExtractSettings) value.compute(side));
                return value;
            });
        };

        int x = origin.x() + 109;
        int y = origin.y() + 40;
        var routing = new LiveButton(x, origin.y() + 19, 18, () -> settings.get().gsRouting().ordinal(),
            () -> Component.m_237115_(routeKey(settings.get()) + ".short"),
            () -> Component.m_237110_(KEY + "routing", Component.m_237115_(routeKey(settings.get()))),
            button -> change.accept(value -> value.gsSetRouting(value.gsRouting().next())));
        var amount = new LiveButton(x + 16, y, 24, () -> settings.get().gsBatch(),
            () -> settings.get().gsBatch() == 0 ? Component.m_237113_("–")
                : Component.m_237113_(Integer.toString(settings.get().gsBatch())),
            () -> settings.get().gsBatch() == 0 ? Component.m_237115_(KEY + "batch.auto")
                : Component.m_237110_(KEY + "batch.value", settings.get().gsBatch()),
            button -> change.accept(value -> value.gsSetBatch(0)));
        return List.of(routing, step(x, y, -1, change), amount, step(x + 40, y, 1, change));
    }

    private static Button step(int x, int y, int offset, Consumer<Consumer<PipioExtractSettings>> change) {
        return Button.m_253074_(Component.m_237113_(offset > 0 ? "+" : "−"), button ->
            change.accept(value -> {
                int batch = value.gsBatch();
                int increment = Screen.m_96638_() && batch > 0 ? offset * 8 : offset;
                if (batch > 0 || offset > 0) value.gsSetBatch(Math.max(1, batch + increment));
            }))
            .m_252987_(x, y, 16, 17)
            .m_257505_(Tooltip.m_257550_(Component.m_237115_(KEY + (offset > 0 ? "batch.more" : "batch.less"))))
            .m_253136_();
    }

    private static String routeKey(PipioExtractSettings settings) {
        return KEY + "route." + settings.gsRouting().name().toLowerCase(Locale.ROOT);
    }

    private static final class LiveButton extends Button {
        private final IntSupplier value;
        private final Supplier<Component> label;
        private final Supplier<Component> help;
        private int displayed = Integer.MIN_VALUE;

        LiveButton(int x, int y, int width, IntSupplier value, Supplier<Component> label, Supplier<Component> help,
                OnPress action) {
            super(x, y, width, 17, label.get(), action, f_252438_);
            this.value = value;
            this.label = label;
            this.help = help;
        }

        @Override
        protected void m_87963_(GuiGraphics graphics, int mouseX, int mouseY, float partialTick) {
            int current = value.getAsInt();
            if (current != displayed) {
                displayed = current;
                m_93666_(label.get());
                m_257544_(Tooltip.m_257550_(help.get()));
            }
            super.m_87963_(graphics, mouseX, mouseY, partialTick);
        }
    }
}
