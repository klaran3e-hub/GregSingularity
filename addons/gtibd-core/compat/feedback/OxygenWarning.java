package gtibd.addon.compat.feedback;

import earth.terrarium.adastra.api.systems.OxygenApi;
import earth.terrarium.adastra.common.items.armor.SpaceSuitItem;
import gtibd.addon.FieldworkSpace;
import gtibd.addon.SpaceEquipment;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

// Beeps in the suit while the worn cylinders are below a fifth of their capacity in airless places.
@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD, value = Dist.CLIENT)
public final class OxygenWarning {
    private static final int INTERVAL = 60;
    private static long lastAmount = -1;
    private static int sinceDrain = Integer.MAX_VALUE, untilBeep;

    private OxygenWarning() {}

    @SubscribeEvent
    public static void tick(TickEvent.ClientTickEvent event) {
        if (event.phase != TickEvent.Phase.END) return;
        var game = Minecraft.m_91087_();
        var player = game.f_91074_;
        if (player == null || game.m_91104_()) return;
        long amount = SpaceEquipment.oxygenAmount(player);
        // The client only sees the synced total, so a falling total means the suit is breathing from it.
        sinceDrain = amount < lastAmount ? 0 : Math.min(sinceDrain + 1, Integer.MAX_VALUE - 1);
        lastAmount = amount;
        if (untilBeep > 0) untilBeep--;
        boolean breathing = sinceDrain < 200 || amount == 0 && !OxygenApi.API.hasOxygen(player.m_9236_());
        if (!breathing || untilBeep > 0 || !SpaceSuitItem.hasFullSet(player)
                || amount * 5 >= SpaceEquipment.overlayCapacity()) return;
        untilBeep = INTERVAL;
        game.m_91106_().m_120367_(SimpleSoundInstance.m_119755_(Sounds.OXYGEN_LOW, 1, 1));
    }
}
