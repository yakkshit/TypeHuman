package typehuman;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

/**
 * Thin Java integration for TypeHuman (.th) using the universal `th run --json` protocol.
 */
public final class TypeHuman {
    private TypeHuman() {}

    public static String runJson(String filePath) throws Exception {
        ProcessBuilder pb = new ProcessBuilder("th", "run", "--json", filePath);
        pb.redirectErrorStream(true);
        Process proc = pb.start();

        StringBuilder out = new StringBuilder();
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(proc.getInputStream(), StandardCharsets.UTF_8))) {
            String line;
            while ((line = reader.readLine()) != null) {
                out.append(line).append('\n');
            }
        }
        int code = proc.waitFor();
        if (code != 0) {
            throw new RuntimeException("TypeHuman failed (" + code + "): " + out);
        }
        return out.toString().trim();
    }
}
