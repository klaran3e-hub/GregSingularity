import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import funwayguy.betterquesting.properties.CommonProps;
import funwayguy.betterquesting.properties.PropContainer;
import funwayguy.betterquesting.questing.GlobalSettings;
import funwayguy.betterquesting.storage.IDatabase;
import funwayguy.xbt.std.XBTTagCompound;
import funwayguy.xbt.std.XBTTagList;
import funwayguy.xbt.util.XBTFileIO;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;

/** Converts the authored quest graph to the Better Questing 4 data files. */
public final class WriteBetterQuests {
    private WriteBetterQuests() {}

    public static void main(String[] args) throws IOException {
        if (args.length < 3) {
            throw new IllegalArgumentException("Usage: WriteBetterQuests SOURCE_JSON BQ_DATA_FOLDER ID_MAP [EXTRA_CHAPTERS]");
        }
        JsonObject source = readJson(Path.of(args[0]));
        if (!source.getAsJsonArray("missing").isEmpty()) throw new IllegalArgumentException("Source has dangling dependencies");
        JsonArray chapters = source.getAsJsonArray("chapters");
        if (args.length == 4) chapters.addAll(readJson(Path.of(args[3])).getAsJsonArray("chapters"));

        Path output = Path.of(args[1]);
        Path idsFile = Path.of(args[2]);
        Files.createDirectories(output.resolve("quests"));
        Files.createDirectories(output.resolve("chapters"));
        var settings = new GlobalSettings();
        settings.setProp(CommonProps.EDIT_MODE, false);
        write(settings.writeToXBT(new XBTTagCompound()), output.resolve("settings.xbt"));
        Files.createDirectories(idsFile.toAbsolutePath().getParent());
        JsonObject ids = Files.isRegularFile(idsFile) ? readJson(idsFile) : new JsonObject();
        var used = new HashSet<Integer>();
        int nextId = 1;
        for (var entry : ids.entrySet()) {
            int id = entry.getValue().getAsInt();
            if (id < 1 || !used.add(id)) throw new IllegalArgumentException("Invalid saved quest ID " + entry);
            nextId = Math.max(nextId, id + 1);
        }
        var included = new HashSet<String>();
        for (JsonElement chapter : chapters) {
            for (JsonElement quest : list(chapter.getAsJsonObject(), "quests")) {
                String key = string(quest.getAsJsonObject(), "id", "");
                if (key.isBlank() || !included.add(key)) throw new IllegalArgumentException("Duplicate or blank quest " + key);
                if (!ids.has(key)) ids.addProperty(key, nextId++);
            }
        }

        int chapterId = 0;
        int taskCount = 0;
        JsonObject migration = new JsonObject();
        for (JsonElement entry : chapters) {
            JsonObject chapter = entry.getAsJsonObject();
            XBTTagCompound nativeChapter = new XBTTagCompound();
            nativeChapter.setInt("chapterID", nativeId(++chapterId));
            nativeChapter.setInt("order", chapterId - 1);
            XBTTagCompound chapterInfo = new XBTTagCompound();
            chapterInfo.setString("name", chapter.get("title").getAsString());
            chapterInfo.setString("visibility", "NORMAL");
            if (chapter.has("icon")) chapterInfo.setTag("icon", stack("item", chapter.get("icon"), 1));
            nativeChapter.setTag("properties", properties(chapterInfo));
            XBTTagList chapterQuests = new XBTTagList();

            int entryId = 0;
            for (JsonElement element : list(chapter, "quests")) {
                JsonObject quest = element.getAsJsonObject();
                int reference = ids.get(quest.get("id").getAsString()).getAsInt();
                int id = nativeId(reference);
                if (quest.get("id").getAsString().matches("[0-9A-Fa-f]{16}")) {
                    var oldProgress = new JsonObject();
                    oldProgress.addProperty("id", id);
                    JsonArray taskKeys = new JsonArray();
                    JsonArray rewardKeys = new JsonArray();
                    for (JsonElement task : list(quest, "tasks")) taskKeys.add(task.getAsJsonObject().get("id"));
                    for (JsonElement reward : list(quest, "rewards")) rewardKeys.add(reward.getAsJsonObject().get("id"));
                    oldProgress.add("tasks", taskKeys);
                    oldProgress.add("rewards", rewardKeys);
                    migration.add(quest.get("id").getAsString(), oldProgress);
                }
                int size = Math.max(16, (int) Math.round(decimal(quest, "size", 1) * 20));
                XBTTagCompound position = new XBTTagCompound();
                position.setInt("id", nativeId(entryId++));
                position.setInt("questID", id);
                position.setInt("x", (int) Math.round(decimal(quest, "x", 0) * 25) - size / 2);
                position.setInt("y", (int) Math.round(decimal(quest, "y", 0) * 25) - size / 2);
                position.setInt("w", size);
                position.setInt("h", size);
                chapterQuests.appendTag(position);

                XBTTagCompound data = new XBTTagCompound();
                data.setInt("questID", id);
                data.setTag("properties", questProperties(quest));
                int[] requirements = new int[list(quest, "dependencies").size()];
                for (int i = 0; i < requirements.length; i++) {
                    String key = list(quest, "dependencies").get(i).getAsString();
                    if (!included.contains(key)) throw new IllegalArgumentException("Unresolved dependency " + key);
                    requirements[i] = nativeId(ids.get(key).getAsInt());
                }
                data.setIntArray("preRequisites", requirements);
                XBTTagList tasks = new XBTTagList();
                int taskId = 0;
                for (JsonElement task : list(quest, "tasks")) tasks.appendTag(task(task.getAsJsonObject(), taskId++));
                if (taskId == 0) throw new IllegalArgumentException("Quest has no tasks: " + id);
                taskCount += taskId;
                data.setTag("tasks", tasks);
                XBTTagList rewards = new XBTTagList();
                int rewardId = 0;
                for (JsonElement elementReward : list(quest, "rewards")) {
                    JsonObject reward = elementReward.getAsJsonObject();
                    if (!string(reward, "type", "item").equals("item")) throw new IllegalArgumentException("Unsupported reward " + reward);
                    XBTTagCompound contents = new XBTTagCompound();
                    contents.setTag("rewards", new XBTTagList(List.of(stack("item", reward.get("item"), integer(reward, "count", 1)))));
                    rewards.appendTag(activity("item", rewardId++, contents));
                }
                data.setTag("rewards", rewards);
                write(data, output.resolve("quests/quest_" + reference + ".xbt"));
            }
            nativeChapter.setTag("quests", chapterQuests);
            write(nativeChapter, output.resolve("chapters/chapter_" + chapterId + ".xbt"));
        }
        Files.writeString(idsFile, new GsonBuilder().setPrettyPrinting().create().toJson(ids) + "\n");
        Files.writeString(output.resolveSibling("ftb-migration.json"), new GsonBuilder().create().toJson(migration) + "\n");
        System.out.printf("Better Questing: %d chapters, %d quests, %d tasks%n", chapters.size(), included.size(), taskCount);
    }

    private static XBTTagCompound questInfo(JsonObject quest) {
        XBTTagCompound info = new XBTTagCompound();
        info.setString("name", quest.get("title").getAsString());
        var paragraphs = new ArrayList<String>();
        for (JsonElement part : list(quest, "description")) paragraphs.add(part.getAsString());
        info.setString("desc", String.join("\n\n", paragraphs));
        info.setString("visibility", flag(quest, "storePurchase") ? "UNLOCKED" : "NORMAL");
        info.setString("task_logic", "AND");
        info.setString("quest_logic", "AND");
        info.setBoolean("is_main", !flag(quest, "optional"));
        info.setBoolean("locked_progress", true);
        JsonObject first = list(quest, "tasks").get(0).getAsJsonObject();
        if (quest.has("icon")) info.setTag("icon", stack("item", quest.get("icon"), 1));
        else if (first.has("item")) info.setTag("icon", stack("item", first.get("item"), 1));
        else if (first.has("fluid")) info.setTag("icon", stack("fluid", first.get("fluid"), 1));
        return info;
    }

    private static XBTTagCompound questProperties(JsonObject quest) {
        var encoded = properties(questInfo(quest));
        int seconds = integer(quest, "repeatSeconds", -1);
        if (seconds < 0) return encoded;
        var info = new PropContainer();
        info.readFromXBT(encoded);
        info.setProp(CommonProps.REPEAT_TIME, Math.multiplyExact(seconds, 20));
        info.setProp(CommonProps.REPEAT_REL, true);
        return info.writeToXBT(new XBTTagCompound());
    }

    private static XBTTagCompound task(JsonObject task, int index) {
        XBTTagCompound data = new XBTTagCompound();
        return switch (task.get("type").getAsString()) {
            case "checkbox" -> activity("checkbox", index, data);
            case "item" -> {
                data.setBoolean("ignoreNBT", !flag(task, "match_nbt"));
                data.setBoolean("partialMatch", flag(task, "weak_nbt_match"));
                data.setBoolean("consume", flag(task, "consume_items"));
                data.setBoolean("autoConsume", false);
                data.setTag("requiredItems", new XBTTagList(List.of(stack("item", task.get("item"), integer(task, "count", 1)))));
                yield activity("retrieval", index, data);
            }
            case "fluid" -> {
                data.setBoolean("ignoreNBT", true);
                data.setBoolean("consume", false);
                data.setTag("requiredFluids", new XBTTagList(List.of(stack("fluid", task.get("fluid"), task.get("amount").getAsInt()))));
                yield activity("fluid", index, data);
            }
            case "dimension", "structure" -> {
                String structure = string(task, "structure", "");
                String dimension = string(task, "dimension", structure.equals("zero_shift:ore_asteroid") ? "zero_shift:asteroid_belt" : "");
                data.setString("name", structure.isEmpty() ? "Посетить измерение" : "Найти рудный астероид");
                data.setString("dimension", dimension);
                data.setString("structure", structure);
                data.setString("biome", "");
                data.setInt("range", -1);
                data.setBoolean("visible", true);
                yield activity("location", index, data);
            }
            default -> throw new IllegalArgumentException("Unsupported task " + task);
        };
    }

    private static XBTTagCompound activity(String type, int index, XBTTagCompound data) {
        XBTTagCompound entry = new XBTTagCompound();
        entry.setString("type", "bq_standard:" + type);
        entry.setInt("id", nativeId(index));
        entry.setTag("data", data);
        return entry;
    }

    private static XBTTagCompound stack(String registry, JsonElement value, int count) {
        if (count < 1) throw new IllegalArgumentException("Invalid stack quantity for " + value);
        XBTTagCompound item = new XBTTagCompound();
        item.setString("reg", "minecraft:" + registry);
        item.setString("id", value.isJsonObject() ? value.getAsJsonObject().get("id").getAsString() : value.getAsString());
        item.setInt("count", count);
        if (value.isJsonObject() && value.getAsJsonObject().has("tag")) {
            item.setTag("data", nbt(value.getAsJsonObject().getAsJsonObject("tag")));
        }
        return item;
    }

    private static XBTTagCompound nbt(JsonObject object) {
        XBTTagCompound result = new XBTTagCompound();
        for (var entry : object.entrySet()) {
            String key = entry.getKey();
            JsonElement value = entry.getValue();
            if (value.isJsonObject()) result.setTag(key, nbt(value.getAsJsonObject()));
            else if (!value.isJsonPrimitive()) throw new IllegalArgumentException("Unsupported item NBT: " + entry);
            else if (value.getAsJsonPrimitive().isBoolean()) result.setBoolean(key, value.getAsBoolean());
            else if (value.getAsJsonPrimitive().isString()) result.setString(key, value.getAsString());
            else result.setInt(key, value.getAsInt());
        }
        return result;
    }

    private static XBTTagCompound properties(XBTTagCompound data) {
        XBTTagCompound container = new XBTTagCompound();
        container.setTag("betterquesting", data);
        return container;
    }

    private static int nativeId(int reference) {
        // Better Questing reserves the low bits of each ID for revisions.
        return Math.multiplyExact(reference, 1 << IDatabase.REF_OFFSET);
    }

    private static void write(XBTTagCompound tag, Path path) throws IOException {
        XBTFileIO.writeFile(tag, path.toFile(), true);
    }

    private static JsonObject readJson(Path path) throws IOException {
        try (var reader = Files.newBufferedReader(path)) {
            return JsonParser.parseReader(reader).getAsJsonObject();
        }
    }

    private static JsonArray list(JsonObject object, String key) {
        return object.has(key) ? object.getAsJsonArray(key) : new JsonArray();
    }

    private static String string(JsonObject object, String key, String fallback) {
        return object.has(key) ? object.get(key).getAsString() : fallback;
    }

    private static int integer(JsonObject object, String key, int fallback) {
        return object.has(key) ? object.get(key).getAsInt() : fallback;
    }

    private static double decimal(JsonObject object, String key, double fallback) {
        return object.has(key) ? object.get(key).getAsDouble() : fallback;
    }

    private static boolean flag(JsonObject object, String key) {
        return object.has(key) && object.get(key).getAsBoolean();
    }
}
