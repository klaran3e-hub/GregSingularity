import java.awt.image.BufferedImage;
import java.nio.file.Path;
import javax.imageio.ImageIO;

/** Builds the expedition globes in the same 64 px atlas format as the original chart. */
class BakeExpeditionGlobes {
    static final int SIZE = 64, FRAMES = 8;

    public static void main(String[] args) throws Exception {
        Path output = Path.of(args[0]);
        var orbit = new BufferedImage(256, 256, BufferedImage.TYPE_INT_ARGB);
        var line = orbit.createGraphics();
        line.setRenderingHint(java.awt.RenderingHints.KEY_ANTIALIASING, java.awt.RenderingHints.VALUE_ANTIALIAS_ON);
        line.setColor(new java.awt.Color(106, 162, 186, 110));
        line.setStroke(new java.awt.BasicStroke(1, java.awt.BasicStroke.CAP_BUTT, java.awt.BasicStroke.JOIN_ROUND,
            1, new float[]{5, 3}, 0));
        line.draw(new java.awt.geom.Ellipse2D.Float(4, 4, 248, 248));
        line.dispose();
        ImageIO.write(orbit, "png", output.resolve("single_orbit.png").toFile());
        for (String globe : new String[]{"europa", "titan", "glacio", "proxima", "minor"}) {
            var atlas = new BufferedImage(SIZE * FRAMES, SIZE, BufferedImage.TYPE_INT_ARGB);
            for (int frame = 0; frame < FRAMES; frame++) {
                for (int y = 0; y < SIZE; y++) for (int x = 0; x < SIZE; x++) {
                    atlas.setRGB(frame * SIZE + x, y, pixel(globe, (x - 31.5) / 29, (31.5 - y) / 29, frame));
                }
            }
            ImageIO.write(atlas, "png", output.resolve(globe + ".png").toFile());
        }
    }

    static int pixel(String name, double x, double y, int frame) {
        double r = Math.hypot(x, y);
        if (name.equals("proxima") && r > .81) return argb(206, 55, 20, 83 * Math.exp(-10 * (r - .70)));
        if (r > 1.035) return name.equals("titan") ? argb(204, 149, 70, 40 * Math.exp(-45 * (r - 1))) : 0;
        double z = Math.sqrt(Math.max(0, 1 - r * r));
        double u = Math.atan2(x, z) + frame * Math.PI / 4, v = Math.asin(clamp(y, -1, 1));
        double m = noise(u * 5, v * 5, 4), n = noise(u * 24, v * 24, 2);
        double light = .16 + .84 * Math.max(0, -.48 * x + .42 * y + .76 * z);
        double rim = Math.pow(1-z, 3);
        double alpha = clamp((1.035-r) * 7000, 0, 255);
        if (name.equals("europa")) {
            double a = Math.abs(Math.sin(8 * v + 1.7 * Math.sin(4 * u) + m));
            double b = Math.abs(Math.sin(6 * u - 10 * v + 1.64 * Math.cos(2 * v) + .4 * m));
            double fissure = clamp((.25 - Math.min(a, b)) * 3.65, 0, 1);
            return argb((210 + n*28 - fissure*58)*light, (221 + n*23 - fissure*103)*light,
                (218 + n*17 - fissure*104)*light + 15*rim, alpha);
        }
        if (name.equals("titan")) {
            double veil = .50 + .22 * Math.cos(7 * v + .9*m) + .2*n;
            double dunes = Math.max(0, Math.cos(5 * u + m * 3) + .33 * Math.cos(v * 12)) * .75;
            return argb((186+62*veil-22*dunes)*light+42*rim, (115+60*veil-35*dunes)*light+27*rim,
                (57+38*veil-16*dunes)*light+14*rim, alpha);
        }
        if (name.equals("glacio")) {
            double rock = clamp(.46 + .51 * m + .31 * Math.sin(3*u - v*2), 0, 1);
            double groove = Math.exp(-20 * Math.abs(Math.sin(v * 11 - 2*Math.cos(u*5) + n*.48)));
            return argb((110+104*rock-55*groove)*light, (160+77*rock-39*groove)*light,
                (207+44*rock-20*groove)*light + 18*rim, alpha);
        }
        if (name.equals("proxima")) {
            double gas = noise(u * 21, v * 21, 3) * .5 + .5;
            double spot = Math.pow(Math.max(0, n), 5);
            return argb(210+gas*65, 42+gas*105-26*spot, 15+gas*46, clamp((.828-r)*7400, 0, 255));
        }
        return argb((125+30*m+29*n)*light, (144+32*m+20*n)*light, (160+32*m+17*n)*light, alpha);
    }

    static double noise(double u, double v, int octaves) {
        double sum = 0, amplitude = .5;
        for (int i = 0; i < octaves; i++) {
            sum += amplitude * Math.sin(u * 1.93 + Math.cos(v * 1.24)) * Math.cos(v * 1.87 + Math.sin(u * 1.07));
            u *= 2.17; v *= 2.17; amplitude *= .51;
        }
        return sum;
    }

    static int argb(double r, double g, double b, double a) {
        return component(a) << 24 | component(r) << 16 | component(g) << 8 | component(b);
    }

    static int component(double value) { return (int)Math.round(clamp(value, 0, 255)); }
    static double clamp(double value, double min, double max) { return Math.max(min, Math.min(max, value)); }
}
