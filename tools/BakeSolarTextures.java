import java.awt.*;
import java.awt.geom.Ellipse2D;
import java.awt.image.BufferedImage;
import java.nio.file.*;
import javax.imageio.ImageIO;

class BakeSolarTextures {
    static final int FRAME = 64, FRAMES = 8;
    static final double[] ORBITS = {.18,.27,.37,.46,.52,.57,.69,.81,.94,1,1.06,1.13};

    public static void main(String[] args) throws Exception {
        Path input = Path.of(args[0]), output = Path.of(args[1]);
        var layers = new Layers(input);
        for (String name : new String[]{"sun","mercury","venus","earth","moon","mars","jupiter","saturn","uranus","neptune","ceres","haumea","makemake","eris"}) {
            var map = read(input, name + ".jpg");
            var atlas = new BufferedImage(FRAME * FRAMES, FRAME, BufferedImage.TYPE_INT_ARGB);
            for (int frame = 0; frame < FRAMES; frame++) {
                double spin = (frame + .5) / FRAMES;
                for (int y = 0; y < FRAME; y++) for (int x = 0; x < FRAME; x++) {
                    double px = (x + .5 - FRAME / 2.0) / 29, py = (y + .5 - FRAME / 2.0) / 29;
                    double radius = name.equals("saturn") ? .62 : name.equals("sun") ? .79 : .96;
                    int color = 0;
                    if (name.equals("sun")) {
                        double glow = Math.exp(-8 * Math.pow(Math.hypot(px, py), 2));
                        color = pack(215, 122, 33, 215 * glow);
                    }
                    double ring = Math.hypot(px, (py + px * .14) / .37);
                    if (name.equals("saturn") && ring >= .72 && ring <= 1.08) {
                        double fine = (1 + Math.sin(ring * 180)) * .5;
                        double division = Math.abs(ring - .97) < .018 ? .18 : 1;
                        int sampled = sample(layers.ring, (ring-.72)/.361, .5);
                        color = pack(red(sampled), green(sampled), blue(sampled), (sampled >>> 24)*division*(.73+.26*fine));
                    }
                    double nx = px / radius, ny = -py / radius;
                    double rr = nx * nx + ny * ny;
                    if (rr <= 1.03 && !(name.equals("saturn") && color != 0 && py > -.14 * px)) {
                        double nz = Math.sqrt(Math.max(0, 1 - rr));
                        double tilt = .16;
                        double latitude = Math.asin(Math.max(-1, Math.min(1, ny * Math.cos(tilt) + nz * Math.sin(tilt))));
                        double longitude = Math.atan2(nx, nz * Math.cos(tilt) - ny * Math.sin(tilt));
                        double u = longitude / (2 * Math.PI) + spin;
                        double v = .5 - latitude / Math.PI;
                        int colorMap = sample(map, u, v);
                        double lamp = Math.max(0, -.54 * nx + .43 * ny + .72 * nz);
                        if (name.equals("venus")) colorMap = mix(sample(layers.venusSurface, u, v), colorMap, .76);
                        double light = name.equals("sun") ? 1.08 : .13 + .91 * lamp;
                        double atmosphere = (name.equals("earth") || name.equals("neptune") || name.equals("uranus"))
                            ? Math.pow(1-nz, 3) * lamp : 0;
                        double specular = 0;
                        int night = 0;
                        if (name.equals("earth")) {
                            int normal = sample(layers.normal, u, v);
                            double relief = ((128-red(normal)) * .6 + (green(normal)-128) * .4) / 127;
                            light = Math.min(1.15, light + .16 * lamp * relief);
                            double clouds = Math.pow(red(sample(layers.clouds, u+.035+spin*.06, v))/255.0, 1.45);
                            colorMap = mix(colorMap, 0xfff2f5ff, clouds*.79);
                            double shine = red(sample(layers.specular, u, v)) / 255.0;
                            double halfAngle = Math.max(0, -.28*nx + .24*ny + .93*nz);
                            specular = (1-clouds) * shine * Math.pow(halfAngle, 24) * 36;
                            night = sample(layers.night, u, v);
                        }
                        double darkness = Math.pow(Math.max(0,1-lamp*2.5), 2);
                        double alpha = Math.min(255, Math.max(0,(1.035 - Math.sqrt(rr))*29*255));
                        color = pack(red(colorMap)*light + red(night)*darkness*.68 + 20*atmosphere + specular,
                            green(colorMap)*light + green(night)*darkness*.65 + 58*atmosphere + specular,
                            blue(colorMap)*light + blue(night)*darkness*.54 + 105*atmosphere + specular, alpha);
                    }
                    atlas.setRGB(frame * FRAME + x, y, color);
                }
            }
            ImageIO.write(atlas, "png", output.resolve(name + ".png").toFile());
        }
        starfield(output, layers.stars, layers.milkyWay);
        orbits(output);
    }

    static int pack(double r,double g,double b,double a) {
        return limit(a)<<24 | limit(r)<<16 | limit(g)<<8 | limit(b);
    }
    static int limit(double x) { return (int)Math.min(255,Math.max(0,x)); }
    static BufferedImage read(Path input, String name) throws Exception {
        BufferedImage map = ImageIO.read(input.resolve(name).toFile());
        if (map == null) throw new IllegalArgumentException("Unsupported map " + name);
        return map;
    }
    static int sample(BufferedImage img, double u, double v) {
        u -= Math.floor(u);
        return img.getRGB((int)(u*img.getWidth()), Math.min(img.getHeight()-1, Math.max(0,(int)(v*img.getHeight()))));
    }
    static int red(int color) { return (color >>> 16) & 255; }
    static int green(int color) { return (color >>> 8) & 255; }
    static int blue(int color) { return color & 255; }
    static int mix(int source, int overlay, double opacity) {
        double base = 1-opacity;
        return pack(red(source)*base + red(overlay)*opacity, green(source)*base + green(overlay)*opacity,
            blue(source)*base + blue(overlay)*opacity, 255);
    }
    static void starfield(Path output, BufferedImage stars, BufferedImage milkyWay) throws Exception {
        int width=768,height=432;
        var sky = new BufferedImage(width,height,BufferedImage.TYPE_INT_RGB);
        for (int y=0;y<height;y++) for (int x=0;x<width;x++) {
            double u=.35+x*.44/width, v=.26+y*.53/height;
            int dust=sample(milkyWay,u,v);
            int star=sample(stars,u,v);
            double gleam=Math.max(0,red(star)-2)*.52;
            sky.setRGB(x,y,pack(3+red(dust)*.51+gleam,7+green(dust)*.55+gleam,14+blue(dust)*.66+gleam,255));
        }
        ImageIO.write(sky,"png",output.resolve("stars.png").toFile());
    }
    static final class Layers {
        final BufferedImage venusSurface, ring, clouds, normal, specular, night, stars, milkyWay;
        Layers(Path input) throws Exception {
            venusSurface = read(input, "venus_surface.jpg");
            ring = read(input, "saturn_ring.png");
            clouds = read(input, "earth_clouds.jpg");
            normal = read(input, "earth_normal.tif");
            specular = read(input, "earth_specular.tif");
            night = read(input, "earth_night.jpg");
            stars = read(input, "stars.jpg");
            milkyWay = read(input, "milky_way.jpg");
        }
    }
    static void orbits(Path output) throws Exception {
        var pixels=new BufferedImage(512,512,BufferedImage.TYPE_INT_ARGB);
        Graphics2D g=pixels.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_ON);
        g.setStroke(new BasicStroke(1.7f));
        for(double orbit:ORBITS){
            g.setColor(new Color(102,151,190,orbit==.52 || orbit>=1 ? 46 : 90));
            double radius=orbit*216;
            g.draw(new Ellipse2D.Double(256-radius,256-radius,2*radius,2*radius));
        }
        g.dispose();
        ImageIO.write(pixels,"png",output.resolve("orbits.png").toFile());
    }
}
