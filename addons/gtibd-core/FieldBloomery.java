package gtibd.addon;

import com.google.gson.JsonObject;
import com.gregtechceu.gtceu.api.capability.recipe.IO;
import com.gregtechceu.gtceu.api.gui.GuiTextures;
import com.gregtechceu.gtceu.api.gui.UITemplate;
import com.gregtechceu.gtceu.api.gui.widget.SlotWidget;
import com.gregtechceu.gtceu.api.machine.IMachineBlockEntity;
import com.gregtechceu.gtceu.api.machine.property.GTMachineModelProperties;
import com.gregtechceu.gtceu.api.registry.registrate.MultiblockMachineBuilder;
import com.gregtechceu.gtceu.api.machine.trait.NotifiableItemStackHandler;
import com.gregtechceu.gtceu.api.transfer.item.CustomItemStackHandler;
import com.gregtechceu.gtceu.common.machine.multiblock.primitive.PrimitiveFancyUIWorkableMachine;
import com.lowdragmc.lowdraglib.gui.modular.ModularUI;
import com.lowdragmc.lowdraglib.gui.texture.ResourceTexture;
import com.lowdragmc.lowdraglib.gui.widget.LabelWidget;
import com.lowdragmc.lowdraglib.gui.widget.ProgressWidget;
import com.gregtechceu.gtceu.api.machine.trait.RecipeLogic;
import gtibd.addon.compat.feedback.Sounds;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.RandomSource;
import com.tterrag.registrate.util.nullness.NonNullUnaryOperator;
import net.minecraft.world.level.block.state.BlockBehaviour;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.block.state.properties.BooleanProperty;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.registries.ForgeRegistries;

import java.util.HashSet;
import java.util.Set;

public final class FieldBloomery extends PrimitiveFancyUIWorkableMachine {
    public static final BooleanProperty ASSEMBLED = BloomeryPartState.ASSEMBLED;
    private Set<BlockPos> coveredParts = Set.of();
    private boolean updatingPartAppearance;

    public static JsonObject partBlockstate(String part) {
        var variants = new JsonObject();
        variants.add("assembled=false", model("kubejs:block/fieldwork/" + part));
        variants.add("assembled=true", model("kubejs:block/fieldwork/bloomery_hidden"));
        var state = new JsonObject();
        state.add("variants", variants);
        return state;
    }

    private static JsonObject model(String location) {
        var json = new JsonObject();
        json.addProperty("model", location);
        return json;
    }

    @Override
    public void onStructureFormed() {
        if (updatingPartAppearance) return;
        super.onStructureFormed();
        updatePartAppearance(Set.copyOf(getMultiblockState().getCache()));
    }

    @Override
    public void onStructureInvalid() {
        super.onStructureInvalid();
        updatePartAppearance(Set.of());
    }

    @Override
    public void onUnload() {
        super.onUnload();
        updatePartAppearance(Set.of());
    }

    private void updatePartAppearance(Set<BlockPos> formedParts) {
        if (coveredParts.equals(formedParts)) return;
        var formerParts = coveredParts;
        coveredParts = formedParts;
        // GregTech rechecks the pattern even when only a cosmetic block state changes.
        updatingPartAppearance = true;
        try {
            var removed = new HashSet<>(formerParts);
            removed.removeAll(formedParts);
            var added = new HashSet<>(formedParts);
            added.removeAll(formerParts);
            setPartAppearance(removed, false);
            setPartAppearance(added, true);
        } finally {
            updatingPartAppearance = false;
        }
    }

    private void setPartAppearance(Set<BlockPos> positions, boolean assembled) {
        var level = getLevel();
        if (level == null || level.f_46443_) return;
        for (var position : positions) {
            if (!level.m_46805_(position)) continue;
            var state = level.m_8055_(position);
            if (state.m_61138_(ASSEMBLED) && state.m_61143_(ASSEMBLED) != assembled) {
                level.m_7731_(position, state.m_61124_(ASSEMBLED, assembled), 2);
            }
        }
    }

    private static final Set<String> LOADED = Set.of(
            "gtceu:gregsingularity_copper_charge", "gtceu:gregsingularity_tin_charge", "gtceu:gregsingularity_iron_charge",
            "gtceu:gregsingularity_gold_charge", "gtceu:gregsingularity_bronze_charge", "gtceu:gregsingularity_roasted_alloy_feed");
    private static final Set<String> CASTINGS = Set.of(
            "minecraft:copper_ingot", "minecraft:gold_ingot", "gtceu:gregsingularity_iron_bloom",
            "gtceu:tin_ingot", "gtceu:bronze_ingot");
    private static final String[] INPUT = {"charge", "fuel", "mould"};
    private static final String[] OUTPUT = {"casting", "crucible", "roasted"};

    public FieldBloomery(IMachineBlockEntity holder) {
        super(holder);
    }

    public static MultiblockMachineBuilder configureModel(MultiblockMachineBuilder builder) {
        builder.modelProperty(GTMachineModelProperties.IS_FORMED, Boolean.FALSE);
        NonNullUnaryOperator<BlockBehaviour.Properties> glow = properties -> properties.m_60953_(state -> lit(state) ? 13 : 0);
        builder.blockProp(glow);
        return builder;
    }

    private static boolean lit(BlockState state) {
        return state.m_61138_(GTMachineModelProperties.IS_FORMED) && state.m_61143_(GTMachineModelProperties.IS_FORMED)
            && state.m_61138_(GTMachineModelProperties.RECIPE_LOGIC_STATUS)
            && state.m_61143_(GTMachineModelProperties.RECIPE_LOGIC_STATUS) == RecipeLogic.Status.WORKING;
    }

    // Client display tick: smoke from the stack, flames and sparks at the mouth, a campfire crackle.
    @Override
    public void animateTick(RandomSource random) {
        var level = getLevel();
        if (level == null || !lit(getBlockState())) return;
        BlockPos pos = getPos();
        Direction front = getFrontFacing();
        // The stack sits one block behind the controller, its top three blocks above the controller's base.
        BlockPos stack = pos.m_121945_(front.m_122424_());
        for (int i = 0; i < 2; i++) {
            level.m_6485_(ParticleTypes.f_123777_, true,
                stack.m_123341_() + .5 + (random.m_188500_() - .5) * .3, stack.m_123342_() + 4 + random.m_188500_() * .4,
                stack.m_123343_() + .5 + (random.m_188500_() - .5) * .3, 0, .06, 0);
        }
        double x = pos.m_123341_() + .5 + front.m_122429_() * .53, z = pos.m_123343_() + .5 + front.m_122431_() * .53;
        double side = (random.m_188500_() - .5) * .5;
        level.m_7106_(ParticleTypes.f_175834_, x + side * front.m_122431_(), pos.m_123342_() + .25 + random.m_188500_() * .3,
            z + side * front.m_122429_(), front.m_122429_() * .01, .01, front.m_122431_() * .01);
        if (random.m_188503_(4) == 0) level.m_7106_(ParticleTypes.f_123756_, x, pos.m_123342_() + .35, z, 0, 0, 0);
        if (random.m_188503_(3) == 0) level.m_7785_(x, pos.m_123342_() + .5, z, SoundEvents.f_11784_, SoundSource.BLOCKS,
            .6f + random.m_188501_() * .4f, .7f + random.m_188501_() * .5f, false);
    }

    // A finished casting drops into the basin in front of the mouth.
    @Override
    public void afterWorking() {
        super.afterWorking();
        var level = getLevel();
        if (level != null && !level.m_5776_())
            level.m_5594_(null, getPos().m_121945_(getFrontFacing()), Sounds.BLOOM_DONE, SoundSource.BLOCKS, 1, 1);
    }

    @Override
    protected NotifiableItemStackHandler createImportItemHandler(Object... args) {
        return createSlots(IO.IN);
    }

    @Override
    protected NotifiableItemStackHandler createExportItemHandler(Object... args) {
        return createSlots(IO.OUT);
    }

    private NotifiableItemStackHandler createSlots(IO direction) {
        return new NotifiableItemStackHandler(this, 3, direction, direction, size ->
                new CustomItemStackHandler(size) {
                    @Override
                    public boolean isItemValid(int slot, ItemStack stack) {
                        if (!super.isItemValid(slot, stack)) return false;
                        String id = String.valueOf(ForgeRegistries.ITEMS.getKey(stack.m_41720_()));
                        return direction == IO.IN ? switch (slot) {
                            case 0 -> LOADED.contains(id);
                            case 1 -> id.equals("minecraft:coal") || id.equals("minecraft:charcoal");
                            case 2 -> id.equals("gtceu:gregsingularity_ingot_mould") || id.equals("gtceu:gregsingularity_bronze_mould_frame");
                            default -> false;
                        } : switch (slot) {
                            case 0 -> CASTINGS.contains(id);
                            case 1 -> id.equals("gtceu:gregsingularity_fired_crucible");
                            case 2 -> id.equals("gtceu:gregsingularity_roasted_alloy_feed");
                            default -> false;
                        };
                    }
                });
    }

    @Override
    public ModularUI createUI(Player player) {
        var slotTexture = new ResourceTexture("kubejs:textures/gui/field_bloomery_slot.png");
        var ui = new ModularUI(176, 166, this, player)
                .background(new ResourceTexture("kubejs:textures/gui/field_bloomery.png"))
                .widget(new LabelWidget(9, 8, getBlockState().m_60734_().m_7705_()).setTextColor(0xFFE9C7A3))
                .widget(new ProgressWidget(getRecipeLogic()::getProgressPercent, 72, 33, 32, 23,
                        GuiTextures.PRIMITIVE_BLAST_FURNACE_PROGRESS_BAR))
                .widget(UITemplate.bindPlayerInventory(player.m_150109_(), slotTexture, 7, 84, true));

        for (int i = 0; i < 3; i++) {
            ui.widget(slot(importItems, i, 10 + i * 19, true, INPUT[i], slotTexture));
            ui.widget(slot(exportItems, i, 110 + i * 19, false, OUTPUT[i], slotTexture));
        }
        return ui;
    }

    private SlotWidget slot(NotifiableItemStackHandler items, int index, int x, boolean input,
                            String label, ResourceTexture texture) {
        return new SlotWidget(items.storage, index, x, 35, true, input)
                .setBackgroundTexture(texture)
                .setOnAddedTooltips((widget, lines) ->
                        lines.add(Component.m_237115_("gui.gregsingularity.bloomery." + label)));
    }
}
