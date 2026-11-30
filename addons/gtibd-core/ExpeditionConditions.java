package gtibd.addon;

import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import net.minecraft.core.registries.Registries;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.LivingEntity;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

@Mod.EventBusSubscriber(modid = FieldworkSpace.MOD)
public final class ExpeditionConditions {
    private static final ResourceLocation ATLAS = new ResourceLocation("zero_shift", "atlas");
    private static final ResourceKey<net.minecraft.world.damagesource.DamageType> PRESSURE =
        ResourceKey.m_135785_(Registries.f_268580_, FieldworkSpace.id("atmospheric_pressure"));

    private ExpeditionConditions() {}

    static boolean pressureSuit(LivingEntity player) {
        for (var slot : SpaceEquipment.SUIT_SLOTS) {
            if (!(SpaceEquipment.suitStack(player, slot).m_41720_() instanceof ThermalSuit.Wearable piece)
                    || piece.form() != ThermalSuit.Form.PRESSURE) return false;
        }
        return true;
    }

    @SubscribeEvent public static void pressure(TickEvent.PlayerTickEvent event) {
        if (event.phase != TickEvent.Phase.END || !(event.player instanceof ServerPlayer player)
                || player.f_19797_ % 40 != 0 || player.m_7500_() || player.m_5833_() || !player.m_6084_()
                || !ATLAS.equals(player.m_9236_().m_46472_().m_135782_()) || player.m_20202_() instanceof Rocket
                || pressureSuit(player)) return;
        var damage = player.m_9236_().m_9598_().m_175515_(Registries.f_268580_).m_246971_(PRESSURE);
        player.m_6469_(new DamageSource(damage), 3f);
        player.m_5661_(Component.m_237115_("message.gregsingularity.thermal_suit.pressure_warning"), true);
    }
}
