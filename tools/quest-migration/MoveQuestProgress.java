import dev.ftb.mods.ftblibrary.snbt.SNBT;
import dev.ftb.mods.ftblibrary.snbt.SNBTCompoundTag;
import funwayguy.betterquesting.storage.IDatabase;
import funwayguy.xbt.std.XBTTagCompound;
import funwayguy.xbt.std.XBTTagList;
import funwayguy.xbt.util.XBTFileIO;
import net.minecraft.nbt.CompoundTag;

import java.io.IOException;
import java.nio.channels.FileChannel;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/** Offline migration for the stock GregSingularity 0.3.0-pre.11 quest book. */
public final class MoveQuestProgress {
    private static final String MARKER = "gregsingularity-bq-imported.txt";
    private static final String SHARED_CLAIM = "00000000000000000000000000000000:";
    private static final Set<String> PARTY_RANKS = Set.of("owner", "officer", "member");

    private record Player(UUID id, XBTTagCompound quests, XBTTagCompound tasks,
                          XBTTagCompound rewards, long savedAt) { }

    private record Quest(int source, String id, List<String> dependencies,
                         List<CompoundTag> tasks, CompoundTag reward, int cooldown) {
        XBTTagCompound state(Player player) {
            return player.quests().getCompound("%08X".formatted(source));
        }

        XBTTagCompound task(Player player, int index) {
            return player.tasks().getCompound("%08X%08X".formatted(source, index << IDatabase.REF_OFFSET));
        }

        XBTTagCompound reward(Player player) {
            return player.rewards().getCompound("%08X00000000".formatted(source));
        }

        boolean paid(Player player) {
            if (state(player).getBoolean("isComplete")) return true;
            for (int i = 0; i < tasks().size(); ++i) {
                if (!task(player, i).getBoolean("isComplete")) return false;
            }
            return true;
        }

        boolean hasPayment(Player player) {
            if (paid(player)) return true;
            for (int i = 0; i < tasks().size(); ++i) {
                var taskState = task(player, i);
                if (taskState.getBoolean("isComplete")) return true;
                for (int counter : taskState.getIntArray("counters")) {
                    if (counter > 0) return true;
                }
            }
            return false;
        }
    }

    private record Team(UUID id, String name) { }
    private record Write(Path path, CompoundTag data) { }

    public static void main(String[] args) throws IOException {
        if (args.length != 2 && !(args.length == 3 && args[2].equals("--apply"))) {
            throw new IllegalArgumentException("Usage: MoveQuestProgress WORLD FTB_QUEST_CONFIG [--apply]");
        }
        Path world = Path.of(args[0]).toRealPath();
        Path quests = Path.of(args[1]).toRealPath();
        if (!Files.isRegularFile(world.resolve("level.dat"))) throw new IOException("Not a Minecraft world: " + world);
        if (args.length == 2) {
            migrate(world, quests, false);
            return;
        }
        try (var lockFile = FileChannel.open(world.resolve("session.lock"),
                StandardOpenOption.CREATE, StandardOpenOption.WRITE);
             var lock = lockFile.tryLock()) {
            if (lock == null) throw new IOException("Close Minecraft or stop the server first.");
            migrate(world, quests, true);
        }
    }

    private static void migrate(Path world, Path config, boolean apply) throws IOException {
        Path destination = world.resolve("ftbquests");
        if (Files.exists(destination.resolve(MARKER))) {
            System.out.println("This world already has a Better Questing migration record.");
            return;
        }
        Path legacy = world.resolve("betterquesting");
        var progressFiles = files(legacy.resolve("progress"), ".xbt");
        if (progressFiles.isEmpty()) throw new IOException("No Better Questing 4 progress files in " + legacy);
        var book = readBook(config);
        var currentTeams = readTeams(world);
        var names = new HashMap<UUID, String>();
        for (var profile : readLegacyList(legacy.resolve("profiles.xbt"))) {
            names.put(UUID.fromString(profile.getString("uuid")), profile.getString("name"));
        }
        var playersByTeam = new LinkedHashMap<Team, List<Player>>();
        for (Path path : progressFiles) {
            UUID id = uuidFromFile(path);
            var state = XBTFileIO.readFile(path.toFile(), XBTTagCompound.class, true);
            if (!id.equals(UUID.fromString(state.getString("owner")))) {
                throw new IOException("Player UUID does not match file: " + path);
            }
            var player = new Player(id, state.getCompound("quests"), state.getCompound("tasks"),
                    state.getCompound("rewards"), Math.max(1L, Files.getLastModifiedTime(path).toMillis()));
            Team team = currentTeams.getOrDefault(id, new Team(id, names.getOrDefault(id, id.toString())));
            playersByTeam.computeIfAbsent(team, ignored -> new ArrayList<>()).add(player);
        }

        List<Write> writes = new ArrayList<>();
        for (var entry : playersByTeam.entrySet()) {
            var team = entry.getKey();
            var path = destination.resolve(team.id() + ".snbt");
            CompoundTag ftb = Files.isRegularFile(path) ? SNBT.tryRead(path) : newTeamData(team);
            verifyTeamData(ftb, team, path);
            var before = ftb.m_6426_();
            var players = entry.getValue();
            int completedBefore = ftb.m_128469_("completed").m_128431_().size();
            int claimsBefore = ftb.m_128469_("claimed_rewards").m_128431_().size();
            for (var quest : book) {
                if (quest.cooldown() > 0) continue;
                for (var player : players) importQuest(ftb, quest, player);
            }
            for (var quest : book) {
                if (quest.cooldown() > 0) importRepeatable(ftb, quest, players);
            }
            if (!before.equals(ftb)) {
                writes.add(new Write(path, ftb));
                System.out.printf("%s: %d players, %d added completed entries, %d added reward claims%n",
                        team.id(), players.size(),
                        ftb.m_128469_("completed").m_128431_().size() - completedBefore,
                        ftb.m_128469_("claimed_rewards").m_128431_().size() - claimsBefore);
            }
        }
        int parties = readLegacyList(legacy.resolve("parties.xbt")).size();
        System.out.printf("%s: %d legacy players, %d FTB team files to update, %d legacy BQ parties retained on disk%n",
                apply ? "Apply" : "Dry run", progressFiles.size(), writes.size(), parties);
        if (apply && !writes.isEmpty()) apply(world, destination, writes);
    }

    private static List<Quest> readBook(Path config) throws IOException {
        CompoundTag settings = SNBT.tryRead(config.resolve("data.snbt"));
        if (!"GregSingularity".equals(settings.m_128461_("title"))) {
            throw new IOException("Point to the GregSingularity FTB Quests config: " + config);
        }
        var targets = new HashMap<String, CompoundTag>();
        for (Path chapter : files(config.resolve("chapters"), ".snbt")) {
            for (var quest : SNBT.tryRead(chapter).getList("quests", CompoundTag.class)) {
                if (targets.put(quest.m_128461_("id"), quest) != null) {
                    throw new IOException("Duplicate quest ID in " + chapter);
                }
            }
        }
        var quests = new ArrayList<Quest>();
        try (var resource = MoveQuestProgress.class.getResourceAsStream("/pre11-quest-ids.tsv")) {
            if (resource == null) throw new IOException("The migration JAR has no quest ID map");
            for (var line : new String(resource.readAllBytes(), StandardCharsets.UTF_8).lines().toList()) {
                var fields = line.split("\t", -1);
                var target = targets.get(fields[1]);
                if (target == null) throw new IOException("Missing mapped FTB quest " + fields[1]);
                var reward = SNBTCompoundTag.of(target).getList("rewards", CompoundTag.class);
                var tasks = SNBTCompoundTag.of(target).getList("tasks", CompoundTag.class);
                int cooldown = target.m_128451_("repeat_cooldown");
                if (tasks.isEmpty() || reward.size() != 1 || target.m_128471_("can_repeat") != (cooldown > 0)) {
                    throw new IOException("Unsupported FTB quest definition " + fields[1]);
                }
                for (var task : tasks) {
                    if (!task.m_128461_("id").matches("[0-9A-F]{16}")) {
                        throw new IOException("Missing task ID for " + fields[1]);
                    }
                }
                if (!reward.get(0).m_128461_("id").matches("[0-9A-F]{16}")) {
                    throw new IOException("Missing reward ID for " + fields[1]);
                }
                var dependencies = target.m_128437_("dependencies", 8);
                var required = new ArrayList<String>();
                for (int i = 0; i < dependencies.size(); ++i) required.add(dependencies.m_128778_(i));
                var claim = reward.get(0);
                if (!claim.m_128441_("team_reward")) {
                    claim.m_128379_("team_reward", settings.m_128471_("default_reward_team"));
                }
                quests.add(new Quest(Integer.parseInt(fields[0]) << IDatabase.REF_OFFSET,
                        fields[1], required, tasks, claim, cooldown));
            }
        }
        return quests;
    }

    private static void importQuest(CompoundTag team, Quest quest, Player player) {
        var initial = quest.state(player);
        boolean done = quest.cooldown() > 0 ? quest.paid(player) : initial.getBoolean("isComplete");
        long anchor = timestamp(initial, player.savedAt());
        if (done) {
            putNewTime(team, "started", quest.id(), anchor);
            putNewTime(team, "completed", quest.id(), anchor);
        }
        for (int i = 0; i < quest.tasks().size(); ++i) {
            var task = quest.tasks().get(i);
            var progress = quest.task(player, i);
            boolean taskDone = done || progress.getBoolean("isComplete");
            long goal = taskGoal(task);
            int[] counters = progress.getIntArray("counters");
            long count = taskDone ? goal : counters.length == 1 ? Math.min(goal - 1L, counters[0]) : 0L;
            if (count <= 0) continue;
            var id = task.m_128461_("id");
            putNewTime(team, "started", quest.id(), anchor);
            putNewTime(team, "started", id, timestamp(progress, anchor));
            putAtLeast(team, "task_progress", id, count);
            if (taskDone) putNewTime(team, "completed", id, timestamp(progress, anchor));
        }
        var reward = quest.reward(player);
        if (quest.cooldown() == 0 && reward.getBoolean("isClaimed")) {
            var key = quest.reward().m_128471_("team_reward") ? SHARED_CLAIM : compact(player.id()) + ":";
            putNewTime(team, "claimed_rewards", key + quest.reward().m_128461_("id"), timestamp(reward, anchor));
        }
    }

    private static void importRepeatable(CompoundTag team, Quest quest, List<Player> players) throws IOException {
        if (!quest.dependencies().stream().allMatch(id -> team.m_128469_("completed").m_128441_(id))) return;
        long lastClaim = 0L;
        Player pending = null;
        for (var player : players) {
            var reward = quest.reward(player);
            if (reward.getBoolean("isClaimed")) {
                lastClaim = Math.max(lastClaim, timestamp(reward, player.savedAt()));
            } else if (quest.hasPayment(player)) {
                if (pending != null) throw new IOException("Multiple outstanding payments for FTB quest " + quest.id());
                pending = player;
            }
        }
        if (pending != null) {
            long existing = team.m_128469_("completed").m_128454_(quest.id());
            long legacyTime = timestamp(quest.state(pending), pending.savedAt());
            if (existing > 0L && existing != legacyTime) {
                throw new IOException("Conflicting existing FTB order for quest " + quest.id());
            }
            importQuest(team, quest, pending);
        }
        if (lastClaim > 0L) {
            var history = child(team, "completion_count");
            if (history.m_128451_(quest.id()) == 0) history.m_128405_(quest.id(), 1);
            if (pending == null && !team.m_128469_("completed").m_128441_(quest.id())) {
                putAtLeast(team, "repeatable", quest.id(), lastClaim + 1000L * quest.cooldown());
            }
        }
    }

    private static long taskGoal(CompoundTag task) {
        return switch (task.m_128461_("type")) {
            case "item" -> Math.max(1L, task.m_128454_("count"));
            case "fluid" -> Math.max(1L, task.m_128454_("amount"));
            default -> 1L;
        };
    }

    private static long timestamp(XBTTagCompound tag, long fallback) {
        long time = tag.getLong("timestamp");
        return time > 0L ? time : fallback;
    }

    private static Map<UUID, Team> readTeams(Path world) throws IOException {
        var membership = new HashMap<UUID, Team>();
        for (Path path : files(world.resolve("ftbteams/party"), ".snbt")) {
            var party = SNBT.tryRead(path);
            UUID id = uuidFromFile(path);
            if (!id.equals(UUID.fromString(party.m_128461_("id")))) {
                throw new IOException("Party UUID does not match file: " + path);
            }
            var names = party.m_128469_("properties");
            var team = new Team(id, names.m_128461_("ftbteams:display_name"));
            var members = new HashSet<UUID>();
            members.add(UUID.fromString(party.m_128461_("owner")));
            var ranks = party.m_128469_("ranks");
            for (String key : ranks.m_128431_()) {
                if (PARTY_RANKS.contains(ranks.m_128461_(key))) members.add(UUID.fromString(key));
            }
            for (UUID member : members) {
                if (membership.putIfAbsent(member, team) != null) {
                    throw new IOException("Conflicting FTB team memberships for " + member);
                }
            }
        }
        return membership;
    }

    private static List<XBTTagCompound> readLegacyList(Path path) throws IOException {
        if (!Files.isRegularFile(path)) return List.of();
        XBTTagList list = XBTFileIO.readFile(path.toFile(), XBTTagList.class, true);
        var values = new ArrayList<XBTTagCompound>();
        for (var entry : list) {
            if (!(entry instanceof XBTTagCompound compound)) throw new IOException("Unexpected XBT list entry in " + path);
            values.add(compound);
        }
        return values;
    }

    private static CompoundTag newTeamData(Team team) {
        var tag = new SNBTCompoundTag();
        tag.m_128405_("version", 1);
        tag.m_128359_("uuid", compact(team.id()));
        tag.m_128359_("name", team.name());
        tag.m_128379_("lock", false);
        tag.m_128379_("rewards_blocked", false);
        for (String key : List.of("task_progress", "started", "completed", "repeatable",
                "completion_count", "claimed_rewards", "player_data")) child(tag, key);
        return tag;
    }

    private static void verifyTeamData(CompoundTag data, Team team, Path path) throws IOException {
        if (!compact(team.id()).equalsIgnoreCase(data.m_128461_("uuid").replace("-", ""))
                || data.m_128451_("version") != 1) throw new IOException("Unexpected FTB team save format " + path);
        for (String key : List.of("task_progress", "started", "completed", "repeatable",
                "completion_count", "claimed_rewards", "player_data")) {
            if (data.m_128441_(key) && !data.m_128425_(key, 10)) throw new IOException("Invalid " + key + " in " + path);
        }
    }

    private static CompoundTag child(CompoundTag root, String key) {
        if (root.m_128423_(key) instanceof CompoundTag existing) return existing;
        var child = new SNBTCompoundTag();
        root.m_128365_(key, child);
        return child;
    }

    private static void putNewTime(CompoundTag root, String map, String id, long time) {
        var values = child(root, map);
        if (!values.m_128441_(id)) values.m_128356_(id, time);
    }

    private static void putAtLeast(CompoundTag root, String map, String id, long count) {
        var values = child(root, map);
        if (values.m_128454_(id) < count) values.m_128356_(id, count);
    }

    private static UUID uuidFromFile(Path path) {
        return UUID.fromString(path.getFileName().toString().split("\\.", 2)[0]);
    }

    private static String compact(UUID id) {
        return id.toString().replace("-", "");
    }

    private static List<Path> files(Path directory, String extension) throws IOException {
        if (!Files.isDirectory(directory)) return List.of();
        try (var entries = Files.list(directory)) {
            return entries.filter(Files::isRegularFile)
                    .filter(path -> path.getFileName().toString().endsWith(extension)).sorted().toList();
        }
    }

    private static void apply(Path world, Path destination, List<Write> writes) throws IOException {
        Files.createDirectories(destination);
        Path backup = Files.createTempDirectory(world, "gregsingularity-quest-backup-");
        var prepared = new LinkedHashMap<Write, Path>();
        var replaced = new ArrayList<Write>();
        try {
            for (var write : writes) {
                if (Files.exists(write.path())) Files.copy(write.path(), backup.resolve(write.path().getFileName()));
                Path temporary = Files.createTempFile(destination, "quest-import-", ".tmp");
                prepared.put(write, temporary);
                SNBT.tryWrite(temporary, write.data());
                if (!write.data().equals(SNBT.tryRead(temporary))) throw new IOException("SNBT round trip failed " + write.path());
            }
            for (var entry : prepared.entrySet()) {
                Files.move(entry.getValue(), entry.getKey().path(), StandardCopyOption.REPLACE_EXISTING,
                        StandardCopyOption.ATOMIC_MOVE);
                replaced.add(entry.getKey());
            }
            Files.writeString(destination.resolve(MARKER), "GregSingularity 0.3.0-pre.11\n" + Instant.now()
                    + "\nBackup of existing FTB quest files: " + backup.getFileName() + "\n",
                    StandardOpenOption.CREATE_NEW);
        } catch (IOException failure) {
            for (var write : replaced) {
                Path old = backup.resolve(write.path().getFileName());
                if (Files.isRegularFile(old)) Files.copy(old, write.path(), StandardCopyOption.REPLACE_EXISTING);
                else Files.deleteIfExists(write.path());
            }
            throw failure;
        } finally {
            for (Path temporary : prepared.values()) Files.deleteIfExists(temporary);
        }
        System.out.println("Imported progress. Backup: " + backup);
    }
}
