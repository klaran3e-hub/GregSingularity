import dev.ftb.mods.ftblibrary.snbt.SNBT;
import dev.ftb.mods.ftblibrary.snbt.SNBTCompoundTag;
import funwayguy.xbt.std.XBTTagCompound;
import funwayguy.xbt.util.XBTFileIO;
import net.minecraft.nbt.CompoundTag;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

/** Uses a copied ServiceRegression save made with Better Questing 4.0.71. */
public final class QuestMigrationRegression {
    private static final UUID OWNER = UUID.fromString("08bc9fbb-bdcc-49c0-9411-465097fb2bab");
    private static final UUID MEMBER = UUID.fromString("00000000-0000-4000-8000-000000000111");
    private static final UUID TEAM = UUID.fromString("00000000-0000-4000-8000-000000000112");
    private static final long TIME = 1795493951613L;
    private static final String BREAD = "406CA0BD4A84AA69";
    private static final String STRING = "4D0B5EF6FE6C26E1";
    private static final String UV_OFFER = "467B409970814203";
    private static final String GRAVEL_TASK = "4E478691422BC7F7";
    private static final String FLINT_QUEST = "4B20DED2EAABC731";

    public static void main(String[] args) throws IOException {
        Path world = Path.of(args[1]);
        var shop = SNBT.tryRead(Path.of(args[2]).resolve("chapters/factory_shop.snbt"));
        var start = SNBT.tryRead(Path.of(args[2]).resolve("chapters/start.snbt"));
        switch (args[0]) {
            case "setup" -> prepare(world, start);
            case "check" -> check(world, shop, start);
            default -> throw new IllegalArgumentException("Use setup or check");
        }
    }

    private static void prepare(Path world, CompoundTag start) throws IOException {
        var partyDir = Files.createDirectories(world.resolve("ftbteams/party"));
        var party = new SNBTCompoundTag();
        party.m_128359_("id", TEAM.toString());
        party.m_128359_("type", "party");
        party.m_128359_("owner", OWNER.toString());
        child(party, "ranks").m_128359_(MEMBER.toString(), "member");
        SNBT.tryWrite(partyDir.resolve(TEAM + ".snbt"), party);

        var progress = world.resolve("betterquesting/progress");
        var member = new XBTTagCompound();
        member.setString("owner", MEMBER.toString());
        var tasks = new XBTTagCompound();
        tasks.setTag("000A530000000000", task(6, true)); // Paid for string without collecting it yet.
        tasks.setTag("000A540000000000", task(2, false)); // Partially paid for torches.
        tasks.setTag("000A880000000000", task(8, true)); // The UV shelf is locked.
        tasks.setTag("0000010000000000", task(2, false)); // Partial collection of gravel.
        member.setTag("tasks", tasks);
        var quests = new XBTTagCompound();
        quests.setTag("00000200", task(2, true));
        member.setTag("quests", quests); // Real old saves also contain completed claims.
        var rewards = new XBTTagCompound();
        var claimed = new XBTTagCompound();
        claimed.setBoolean("isClaimed", true);
        claimed.setLong("timestamp", TIME);
        rewards.setTag("0000020000000000", claimed);
        member.setTag("rewards", rewards);
        XBTFileIO.writeFile(member, progress.resolve(MEMBER + ".xbt").toFile(), true);

        var ftb = new SNBTCompoundTag();
        ftb.m_128405_("version", 1);
        ftb.m_128359_("uuid", TEAM.toString().replace("-", ""));
        ftb.m_128359_("name", "FTB progress that must be preserved");
        ftb.m_128379_("rewards_blocked", false);
        child(ftb, "completion_count").m_128405_(BREAD, 7);
        child(child(ftb, "player_data"), OWNER.toString().replace("-", "")).m_128379_("auto_pin", true);
        child(ftb, "completed").m_128356_(FLINT_QUEST, TIME - 200L);
        child(ftb, "claimed_rewards").m_128356_(shared(reward(start, FLINT_QUEST)), TIME - 100L);
        SNBT.tryWrite(Files.createDirectories(world.resolve("ftbquests")).resolve(TEAM + ".snbt"), ftb);
    }

    private static void check(Path world, CompoundTag shop, CompoundTag start) throws IOException {
        var result = SNBT.tryRead(world.resolve("ftbquests").resolve(TEAM + ".snbt"));
        var completed = result.getCompound("completed");
        var claims = result.getCompound("claimed_rewards");
        var tasks = result.getCompound("task_progress");
        require(completed.m_128454_(FLINT_QUEST) == TIME - 200L, "Existing quest completion was changed");
        require(claims.m_128454_(shared(reward(start, FLINT_QUEST))) == TIME - 100L, "Existing claim was changed");
        require(result.getCompound("completion_count").m_128451_(BREAD) == 7, "Existing purchase counter lost");
        require(result.getCompound("repeatable").m_128454_(BREAD) == TIME + 10000L, "Claimed bread cooldown lost");
        require(!completed.m_128441_(BREAD) && !claims.m_128441_(shared(reward(shop, BREAD))),
                "Already collected bread is outstanding again");
        require(completed.m_128441_("43F88AB66CAED996"), "Existing start shelf completion missing");
        require(completed.m_128441_(STRING) && tasks.m_128454_(firstTask(shop, STRING)) == 6
                && !claims.m_128441_(shared(reward(shop, STRING))), "Paid string must remain collectible");
        require(tasks.m_128454_(firstTask(shop, "472EDBC38068DAF6")) == 2, "Partial torch payment lost");
        require(!completed.m_128441_(UV_OFFER) && !tasks.m_128441_(firstTask(shop, UV_OFFER)),
                "Locked UV offer opened or retained payment");
        require(tasks.m_128454_(GRAVEL_TASK) == 2 && !completed.m_128441_(GRAVEL_TASK), "Partial gravel progress lost");
        var ownerKey = OWNER.toString().replace("-", "");
        require(result.getCompound("player_data").getCompound(ownerKey).m_128471_("auto_pin"), "FTB player data changed");
        require(!Files.exists(world.resolve("ftbquests").resolve(OWNER + ".snbt")), "Should use the existing FTB team");
        System.out.println("PASS: actual BQ save, team merge, previous FTB progress, paid/partial/claimed orders, UV gate");
    }

    private static String firstTask(CompoundTag chapter, String quest) {
        return SNBTCompoundTag.of(quest(chapter, quest)).getList("tasks", CompoundTag.class).get(0).m_128461_("id");
    }

    private static String reward(CompoundTag chapter, String quest) {
        return SNBTCompoundTag.of(quest(chapter, quest)).getList("rewards", CompoundTag.class).get(0).m_128461_("id");
    }

    private static CompoundTag quest(CompoundTag chapter, String id) {
        return SNBTCompoundTag.of(chapter).getList("quests", CompoundTag.class).stream()
                .filter(quest -> id.equals(quest.m_128461_("id"))).findFirst().orElseThrow();
    }

    private static String shared(String id) { return "00000000000000000000000000000000:" + id; }

    private static XBTTagCompound task(int count, boolean completed) {
        var task = new XBTTagCompound();
        task.setIntArray("counters", new int[] { count });
        task.setBoolean("isComplete", completed);
        task.setLong("timestamp", TIME);
        return task;
    }

    private static CompoundTag child(CompoundTag parent, String key) {
        if (parent.m_128423_(key) instanceof CompoundTag value) return value;
        var value = new SNBTCompoundTag();
        parent.m_128365_(key, value);
        return value;
    }

    private static void require(boolean condition, String message) {
        if (!condition) throw new AssertionError(message);
    }
}
