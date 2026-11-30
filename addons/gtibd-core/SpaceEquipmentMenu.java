package gtibd.addon;

import net.minecraft.world.entity.player.Inventory;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.inventory.AbstractContainerMenu;
import net.minecraft.world.inventory.Slot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.enchantment.EnchantmentHelper;
import net.minecraftforge.items.SlotItemHandler;

final class SpaceEquipmentMenu extends AbstractContainerMenu {
    static final int WIDTH = 176;
    static final int HEIGHT = 166;
    static final int ARMOR_X = 64;
    static final int TANK_Y = 44;
    static final int[] CYLINDER_X = {99, 141};
    static final int INVENTORY_X = 8;
    static final int INVENTORY_Y = 84;
    static final int HOTBAR_Y = 142;
    private static final int SUIT_SIZE = SpaceEquipment.SUIT_SLOTS.length;
    private static final int GEAR_SIZE = SUIT_SIZE + CYLINDER_X.length;
    private final Player owner;

    SpaceEquipmentMenu(int id, Inventory inventory) {
        super(SpaceEquipment.MENU.get(), id);
        owner = inventory.f_35978_;
        var bottles = SpaceEquipment.bottles(owner);
        for (int i = 0; i < SUIT_SIZE; i++) {
            m_38897_(new SlotItemHandler(bottles.suit, i, ARMOR_X, armorY(i)) {
                @Override public boolean m_8010_(Player player) {
                    var stack = m_7993_();
                    return stack.m_41619_() || player.m_7500_() || !EnchantmentHelper.m_44920_(stack);
                }

                @Override public int m_6641_() { return 1; }
            });
        }
        for (int i = 0; i < CYLINDER_X.length; i++)
            m_38897_(new SlotItemHandler(bottles, i, CYLINDER_X[i], TANK_Y));
        for (int row = 0; row < 3; row++)
            for (int column = 0; column < 9; column++)
                m_38897_(new Slot(inventory, 9 + row * 9 + column, INVENTORY_X + column * 18, INVENTORY_Y + row * 18));
        for (int column = 0; column < 9; column++)
            m_38897_(new Slot(inventory, column, INVENTORY_X + column * 18, HOTBAR_Y));
    }

    static int armorY(int index) { return 10 + index * 18; }

    ItemStack cylinder(int slot) { return f_38839_.get(SUIT_SIZE + slot).m_7993_(); }

    @Override public boolean m_6875_(Player player) { return player == owner && player.m_6084_(); }

    @Override public ItemStack m_7648_(Player player, int slotIndex) {
        if (slotIndex < 0 || slotIndex >= f_38839_.size()) return ItemStack.f_41583_;
        var from = f_38839_.get(slotIndex);
        if (!from.m_6657_() || !from.m_8010_(player)) return ItemStack.f_41583_;
        var stack = from.m_7993_();
        var snapshot = stack.m_41777_();
        int inventoryEnd = f_38839_.size();
        int hotbarStart = inventoryEnd - 9;
        boolean moved;
        if (slotIndex < GEAR_SIZE) {
            moved = m_38903_(stack, GEAR_SIZE, inventoryEnd, true);
        } else {
            moved = m_38903_(stack, 0, GEAR_SIZE, false);
            if (!moved) moved = slotIndex < hotbarStart
                ? m_38903_(stack, hotbarStart, inventoryEnd, false)
                : m_38903_(stack, GEAR_SIZE, hotbarStart, false);
        }
        if (!moved) return ItemStack.f_41583_;
        if (stack.m_41619_()) from.m_269060_(ItemStack.f_41583_);
        else from.m_6654_();
        from.m_142406_(player, stack);
        return snapshot;
    }
}
