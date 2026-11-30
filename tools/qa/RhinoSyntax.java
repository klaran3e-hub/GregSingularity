import dev.latvian.mods.rhino.Context;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Compile KubeJS scripts with the Rhino build that ships in the pack, so syntax Rhino does not support
 * fails here instead of in game. Compile only; nothing is executed.
 *
 *   javac -cp "<rhino-forge jar>" -d <out> tools/qa/RhinoSyntax.java
 *   java -cp "<out>;<rhino-forge jar>;<gson, commons-lang3, log4j, guava, slf4j jars>" RhinoSyntax <script.js>...
 */
public class RhinoSyntax {
    public static void main(String[] args) throws Exception {
        int failures = 0;
        for (String file : args) {
            Context cx = Context.enter();
            try {
                cx.compileString(Files.readString(Path.of(file)), Path.of(file).getFileName().toString(), 1, null);
                System.out.println("OK   " + file);
            } catch (Throwable error) {
                failures++;
                System.out.println("FAIL " + file + ": " + error.getMessage());
            }
        }
        System.exit(failures == 0 ? 0 : 1);
    }
}
