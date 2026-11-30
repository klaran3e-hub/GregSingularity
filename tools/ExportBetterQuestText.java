import com.google.gson.GsonBuilder;
import funwayguy.xbt.std.XBTTagCompound;
import funwayguy.xbt.util.XBTFileIO;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Exports literal quest strings for the Minecraft language files used by BetterQuesting. */
public final class ExportBetterQuestText {
    public static void main(String[] args) throws IOException {
        if (args.length != 2) throw new IllegalArgumentException("Usage: ExportBetterQuestText BQ_DATA OUT_JSON");
        Path data = Path.of(args[0]);
        Set<String> texts = new LinkedHashSet<>();
        for (String folder : List.of("chapters", "quests")) {
            try (var files = Files.list(data.resolve(folder))) {
                for (Path file : files.filter(path -> path.toString().endsWith(".xbt")).sorted().toList()) {
                    var record = XBTFileIO.readFile(file.toFile(), XBTTagCompound.class, true);
                    var display = record.getCompound("properties").getCompound("betterquesting");
                    include(texts, display.getString("name"));
                    include(texts, display.getString("desc"));
                    for (var task : record.getList("tasks")) {
                        if (task instanceof XBTTagCompound fields) {
                            include(texts, fields.getString("name"));
                            include(texts, fields.getString("desc"));
                        }
                    }
                }
            }
        }
        var gson = new GsonBuilder().disableHtmlEscaping().setPrettyPrinting().create();
        Files.writeString(Path.of(args[1]), gson.toJson(texts) + "\n");
        System.out.println("Exported " + texts.size() + " unique Russian quest strings");
    }

    private static void include(Set<String> texts, String text) {
        if (text != null && text.matches("(?s).*\\p{IsCyrillic}.*")) texts.add(text);
    }
}
