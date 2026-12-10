import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import javax.imageio.ImageIO;
import javax.swing.*;

/** Starts PocketGuard, waits for its main window, and draws that window's contents into a PNG.
 *  Drawing the window itself (instead of grabbing the screen) keeps other windows and the desktop out. */
public class Shot {
    public static void main(String[] args) throws Exception {
        String out = args[0];
        double scale = Double.parseDouble(args[1]);
        PocketGuard.main(new String[0]);
        JFrame frame = null;
        for (int i = 0; i < 120 && frame == null; i++) {
            Thread.sleep(500);
            for (Frame f : Frame.getFrames()) {
                if (f instanceof PocketGuard && f.isShowing()) frame = (JFrame) f;
            }
        }
        if (frame == null) { System.err.println("PocketGuard window did not appear"); System.exit(2); }
        for (Window w : Window.getWindows()) {
            if (w instanceof Dialog && w.isShowing()) { System.err.println("A dialog is open: " + ((Dialog) w).getTitle()); System.exit(3); }
        }
        final JFrame f = frame;
        SwingUtilities.invokeAndWait(() -> {
            Insets in = f.getInsets();
            f.setSize(1280 + in.left + in.right, 800 + in.top + in.bottom);
            f.validate();
        });
        Thread.sleep(1500);
        capture(f, out, scale);
        // Extra arguments like "Budgets=assets/app-budgets.png" select that tab and capture again
        for (int a = 2; a < args.length; a++) {
            String[] kv = args[a].split("=", 2);
            SwingUtilities.invokeAndWait(() -> selectTab(f.getContentPane(), kv[0]));
            Thread.sleep(1200);
            capture(f, kv[1], scale);
        }
        System.exit(0);
    }

    static boolean selectTab(Container c, String title) {
        for (Component child : c.getComponents()) {
            if (child instanceof JTabbedPane) {
                JTabbedPane tabs = (JTabbedPane) child;
                for (int i = 0; i < tabs.getTabCount(); i++) {
                    if (tabs.getTitleAt(i).startsWith(title)) { tabs.setSelectedIndex(i); return true; }
                }
            }
            if (child instanceof Container && selectTab((Container) child, title)) return true;
        }
        return false;
    }

    static void capture(JFrame f, String out, double scale) throws Exception {
        final BufferedImage[] img = new BufferedImage[1];
        SwingUtilities.invokeAndWait(() -> {
            JRootPane root = f.getRootPane();
            int w = (int) Math.round(root.getWidth() * scale), h = (int) Math.round(root.getHeight() * scale);
            img[0] = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = img[0].createGraphics();
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.scale(scale, scale);
            root.printAll(g);
            g.dispose();
        });
        ImageIO.write(img[0], "png", new File(out));
        System.out.println("Saved " + out + " " + img[0].getWidth() + "x" + img[0].getHeight());
    }
}
