package gtibd.addon.compat.pipio;

public interface PipioExtractSettings {
    int MAX_BATCH = 64;

    enum Routing {
        NEAREST, FARTHEST, ROUND_ROBIN, RANDOM;

        private static final Routing[] VALUES = values();

        public static Routing fromId(int id, Routing fallback) {
            return id >= 0 && id < VALUES.length ? VALUES[id] : fallback;
        }

        public Routing next() {
            return VALUES[(ordinal() + 1) % VALUES.length];
        }
    }

    Routing gsRouting();
    void gsSetRouting(Routing routing);
    int gsBatch();
    void gsSetBatch(int batch);
}
