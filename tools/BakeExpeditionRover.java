import java.awt.image.BufferedImage;
import java.nio.file.Path;
import javax.imageio.ImageIO;

/** Riveted polar paint for the expedition rover, in the native vehicle's UV layout. */
class BakeExpeditionRover {
    public static void main(String[] args) throws Exception {
        var source = ImageIO.read(Path.of(args[0]).toFile());
        var target = new BufferedImage(source.getWidth(), source.getHeight(), BufferedImage.TYPE_INT_ARGB);
        for (int y = 0; y < source.getHeight(); y++) for (int x = 0; x < source.getWidth(); x++) {
            int pixel = source.getRGB(x,y);
            int r = pixel >> 16 & 255, g = pixel >> 8 & 255, b = pixel & 255;
            int luminance = (r * 3 + g * 6 + b) / 10;
            int grain = Math.floorMod((x + 7) * 6967 ^ (y + 3) * 3931, 7) - 3;
            if (Math.max(r, Math.max(g,b)) - Math.min(r,Math.min(g,b)) < 22) {
                if (luminance > 117) {
                    r = 65 + (luminance - 110) * 49 / 120;
                    g = 91 + (luminance - 110) * 74 / 120;
                    b = 94 + (luminance - 110) * 76 / 120;
                } else {
                    r = luminance * 3 / 4 + 4;
                    g = luminance * 3 / 4 + 7;
                    b = luminance * 3 / 4 + 10;
                }
            } else if (r > b + 35) {
                r = 154 + luminance / 5;
                g = 89 + luminance / 6;
                b = 42 + luminance / 10;
            } else if (b > r + 18) {
                r = 24 + luminance / 3;
                g = 50 + luminance / 2;
                b = 66 + luminance / 2;
            }
            target.setRGB(x,y,(pixel & 0xff000000) | clip(r+grain)<<16 | clip(g+grain)<<8 | clip(b+grain));
        }
        ImageIO.write(target, "png", Path.of(args[1]).toFile());
    }
    static int clip(int level) { return Math.max(0,Math.min(255,level)); }
}
