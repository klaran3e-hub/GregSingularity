package gtibd.addon;

import earth.terrarium.adastra.common.entities.vehicles.Rocket;
import earth.terrarium.adastra.common.items.vehicles.VehicleItem;
import earth.terrarium.adastra.common.utils.FluidUtils;
import earth.terrarium.botarium.common.fluid.FluidApi;
import earth.terrarium.botarium.common.fluid.base.FluidContainer;
import earth.terrarium.adastra.common.tags.ModFluidTags;
import earth.terrarium.botarium.common.fluid.base.FluidHolder;
import earth.terrarium.botarium.common.fluid.impl.SimpleFluidContainer;
import java.util.Map;
import java.util.Set;
import java.util.function.BiPredicate;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.TagKey;
import net.minecraft.world.Container;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.material.Fluid;
import net.minecraftforge.common.extensions.IForgeItem;
import net.minecraftforge.registries.ForgeRegistries;

public final class RocketFuel {
    private static final Map<ResourceLocation, TagKey<Fluid>> FUELS = Map.of(
        new ResourceLocation("ad_astra", "tier_1_rocket"), ModFluidTags.TIER_1_ROCKET_FUEL,
        new ResourceLocation("ad_astra", "tier_2_rocket"), ModFluidTags.TIER_2_ROCKET_FUEL,
        new ResourceLocation("ad_astra", "tier_3_rocket"), ModFluidTags.TIER_3_ROCKET_FUEL,
        new ResourceLocation("ad_astra", "tier_4_rocket"), ModFluidTags.TIER_4_ROCKET_FUEL,
        FieldworkSpace.rocketItemId("surveyor"), FieldworkSpace.Ship.SURVEYOR.fuel,
        FieldworkSpace.rocketItemId("courier"), FieldworkSpace.Ship.COURIER.fuel,
        FieldworkSpace.rocketItemId("freighter"), FieldworkSpace.Ship.FREIGHTER.fuel
    );
    private static final Set<String> FLIGHT_BUCKETS = Set.of(
        "lunar_transfer_fuel_bucket", "calorite_flight_gel_bucket", "survey_propellant_bucket",
        "europa_transfer_medium_bucket", "titan_flight_matrix_bucket"
    );

    private static final ThreadLocal<Boolean> INTERNAL_TRANSFER = new ThreadLocal<>();

    private RocketFuel() {}

    private static TagKey<Fluid> fuelTag(ItemStack stack) {
        var key = ForgeRegistries.ITEMS.getKey(stack.m_41720_());
        return key == null ? null : FUELS.get(key);
    }

    public static SimpleFluidContainer itemTank(long capacity, int slots, BiPredicate<Integer, FluidHolder> originalFilter, ItemStack stack) {
        var tag = fuelTag(stack);
        return tag == null ? new SimpleFluidContainer(capacity, slots, originalFilter) : tierTank(capacity, tag);
    }

    public static String displayCreatorModId(Item item, ItemStack stack) {
        var key = ForgeRegistries.ITEMS.getKey(item);
        if (key != null && key.m_135827_().equals("kubejs"))
            return FLIGHT_BUCKETS.contains(key.m_135815_()) ? "ad_astra" : FieldworkSpace.MOD;
        return ((IForgeItem) item).getCreatorModId(stack);
    }

    static SimpleFluidContainer tierTank(long capacity, TagKey<Fluid> fuel) {
        return nativeTank(capacity, 1, (slot, fluid) -> fluid.is(fuel));
    }

    public static SimpleFluidContainer nativeTank(long capacity, int slots, BiPredicate<Integer, FluidHolder> filter) {
        return new RocketTank(capacity, slots, filter);
    }

    static long fillRocket(Rocket rocket, FluidHolder fuel, boolean simulate) {
        return rocket.fluidContainer() instanceof RocketTank tank ? tank.insertInternal(fuel, simulate) : 0;
    }

    // Ad Astra transfers existing fuel to the dropped rocket item. Keep that transfer supported.
    public static long salvageFuel(FluidContainer source, FluidContainer destination, FluidHolder fuel, boolean simulate) {
        INTERNAL_TRANSFER.set(true);
        try {
            return FluidApi.moveFluid(source, destination, fuel, simulate);
        } finally {
            INTERNAL_TRANSFER.remove();
        }
    }

    public static void fuelFromSlot(Container inventory, FluidContainer tank, int input, int output, int tankIndex) {
        INTERNAL_TRANSFER.set(true);
        try {
            FluidUtils.moveItemToContainer(inventory, tank, input, output, tankIndex);
        } finally {
            INTERNAL_TRANSFER.remove();
        }
    }

    public static Fluid emptyTankFluid(Fluid original, ItemStack stack) {
        var tag = fuelTag(stack);
        if (tag == null) return original;
        var fuels = ForgeRegistries.FLUIDS.tags().getTag(tag).iterator();
        return fuels.hasNext() ? fuels.next() : original;
    }

    public static boolean canPlaceOnPad(boolean launchPad, UseOnContext context) {
        if (!launchPad) return false;
        ItemStack stack = context.m_43722_();
        var tag = fuelTag(stack);
        if (tag == null) return true;
        var fuel = ((VehicleItem) stack.m_41720_()).getFluidContainer(stack).getFirstFluid();
        if (fuel.isEmpty() || fuel.is(tag)) return true;
        var player = context.m_43723_();
        if (player != null) player.m_5661_(Component.m_237115_("message.gregsingularity.drain_rocket_fuel"), true);
        return false;
    }

    private static final class RocketTank extends SimpleFluidContainer {
        private final BiPredicate<Integer, FluidHolder> fuelFilter;

        RocketTank(long capacity, int slots, BiPredicate<Integer, FluidHolder> fuelFilter) {
            // Botarium also checks its constructor predicate when extracting existing fuel.
            super(capacity, slots, (slot, fluid) -> true);
            this.fuelFilter = fuelFilter;
        }

        @Override public boolean isFluidValid(int slot, FluidHolder fluid) {
            return slot == 0 && fuelFilter.test(slot, fluid);
        }

        @Override public long insertFluid(FluidHolder fluid, boolean simulate) {
            return Boolean.TRUE.equals(INTERNAL_TRANSFER.get()) ? insertInternal(fluid, simulate) : 0;
        }

        long insertInternal(FluidHolder fluid, boolean simulate) {
            return isFluidValid(0, fluid) ? super.insertFluid(fluid, simulate) : 0;
        }

        @Override public SimpleFluidContainer copy() {
            return new RocketTank(getTankCapacity(0), 1, fuelFilter);
        }
    }
}
