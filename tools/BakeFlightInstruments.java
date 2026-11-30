import java.awt.image.BufferedImage;
import java.nio.file.Path;
import javax.imageio.ImageIO;

class BakeFlightInstruments {
    public static void main(String[] args) throws Exception {
        var image = new BufferedImage(128, 64, BufferedImage.TYPE_INT_ARGB);
        for (int y=0;y<64;y++) for (int x=0;x<128;x++) {
            int chamfer = Math.max(0, 8-Math.min(y,63-y));
            if (x < chamfer || x > 127-chamfer) continue;
            int base = 0x344953;
            if (y<2 || x<chamfer+2) base = 0x7d9091;
            else if (y>59 || x>123-chamfer) base = 0x151f26;
            else if (y>=5 && y<=54 && x>=9 && x<=118) base = 0x25343d;
            double dial = Math.hypot(x-38,y-31);
            if (dial<21.5) base = dial>20 ? 0x8b9c93 : dial>17.7 ? 0x17232b : 0x1e2c32;
            if (x>=69 && x<=111 && y>=19 && y<=38) {
                base = x==69 || y==19 ? 0x637b76 : 0x14262d;
            }
            if (x>=68 && x<=113 && y>=43 && y<=50) {
                base = (x-68)%7<3 ? 0x56715e : 0x1b2b31;
            }
            for (int screwX : new int[]{7,120}) for (int screwY : new int[]{8,55}) {
                double d = Math.hypot(x-screwX,y-screwY);
                if(d<=3) base=d>2.2?0x202d32:x==screwX?0x2b464b:0x90a09a;
            }
            if (dial >= 15 && dial <= 17) {
                double theta = Math.atan2(y-31,x-38);
                if (theta>-.87 || theta<-2.27) {
                    double n=theta*6/Math.PI;
                    if(Math.abs(n-Math.rint(n))<.10) base=0x8da090;
                }
            }
            int n=Math.floorMod((x+13)*7883 ^ (y+11)*5471,5)-2;
            image.setRGB(x,y,0xff000000|(base+n*0x010101)&0xffffff);
        }
        ImageIO.write(image,"png",Path.of(args[0]).toFile());
    }
}
