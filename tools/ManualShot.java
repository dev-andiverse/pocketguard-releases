import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import java.util.*;
import java.util.List;
import javax.imageio.ImageIO;
import javax.swing.*;

/** Drives the real PocketGuard window and draws its screens and dialogs into PNGs for the manual.
 *  Usage: ManualShot <mode: setup|student|business> <outDir> <scale> */
public class ManualShot {
    static String dir; static double scale;

    public static void main(String[] a) throws Exception {
        String mode = a[0]; dir = a[1]; scale = Double.parseDouble(a[2]);
        PocketGuard.main(new String[0]);
        if (mode.equals("setup")) { setup(); System.exit(0); }
        JFrame f = waitFrame();
        on(() -> { Insets in = f.getInsets(); f.setSize(1280 + in.left + in.right, 800 + in.top + in.bottom); f.validate(); });
        Thread.sleep(1500);
        if (mode.equals("business")) {
            tab(f, "Business"); shot(f, "business");
            System.exit(0);
        }
        // Student run
        tab(f, "Transaction History"); shot(f, "main");
        tab(f, "Allowance"); shot(f, "allowance");
        tab(f, "Budgets"); shot(f, "budgets");
        tab(f, "Summary"); shot(f, "summary");
        tab(f, "Transaction History");
        // Menus
        for (String m : new String[] {"File", "Admin", "Help"}) {
            JMenu menu = menu(f, m);
            on(() -> { menu.doClick(0); });
            Thread.sleep(700); shot(f, "menu-" + m.toLowerCase());
            on(() -> MenuSelectionManager.defaultManager().clearSelectedPath());
            Thread.sleep(300);
        }
        // Edit dialog for the groceries row
        tab(f, "Transaction History");
        JTable table = first(f.getContentPane(), JTable.class);
        on(() -> { for (int r = 0; r < table.getRowCount(); r++) if ("TX108".equals(table.getValueAt(r, 0))) table.setRowSelectionInterval(r, r); });
        dialogShot(button(f, "Edit Selected"), "dlg-edit");
        dialogShot(button(f, "Delete Selected"), "dlg-delete");
        // Budget dialog
        tab(f, "Budgets");
        JTable bt = budgetTable(f);
        on(() -> bt.setRowSelectionInterval(0, 0));
        Thread.sleep(300);
        dialogShot(button(f, "Set / Change Budget"), "dlg-budget");
        dialogShot(button(f, "Update Low Balance Threshold"), "dlg-threshold");
        tab(f, "Allowance");
        dialogShot(button(f, "Record Allowance Received"), "dlg-record");
        // Fill the Add Transaction form, capture it, then add it to show the budget warning
        tab(f, "Transaction History");
        on(() -> fillForm(f));
        Thread.sleep(500); shot(f, "form-filled");
        dialogShot(button(f, "Add Transaction"), "dlg-warning");
        System.exit(0);
    }

    static void setup() throws Exception {
        Dialog d = waitDialog();
        on(() -> {
            List<JTextField> fields = all((Container) d, JTextField.class);
            fields.get(0).setText("Alex Santos");
            fields.get(1).setText("BS Information Technology");
            fields.get(2).setText("2000.00");
            fields.get(3).setText("1000.00");
        });
        Thread.sleep(600);
        capture(((JDialog) d).getRootPane(), d.getTitle(), "dlg-setup");
    }

    static void fillForm(JFrame f) {
        JPanel form = formPanel(f.getContentPane());
        List<JComboBox> boxes = all(form, JComboBox.class);
        boxes.get(0).setSelectedIndex(0);
        boxes.get(1).setSelectedItem("Food and Drinks");
        List<JTextField> t = all(form, JTextField.class);
        t.get(0).setText("Dinner with friends");
        t.get(1).setText("200.00");
    }

    static JPanel formPanel(Container c) {
        if (c == null) return null;
        for (JPanel p : all(c, JPanel.class)) {
            if (p.getBorder() != null && String.valueOf(p.getBorder() instanceof javax.swing.border.CompoundBorder ? ((javax.swing.border.CompoundBorder) p.getBorder()).getOutsideBorder() : p.getBorder()).contains("TitledBorder")) {
                javax.swing.border.Border o = ((javax.swing.border.CompoundBorder) p.getBorder()).getOutsideBorder();
                if (o instanceof javax.swing.border.TitledBorder && "Add Transaction".equals(((javax.swing.border.TitledBorder) o).getTitle())) return p;
            }
        }
        return null;
    }

    static JTable budgetTable(JFrame f) {
        for (JTable t : all(f.getContentPane(), JTable.class)) if (t.getColumnCount() == 5 && "Monthly Budget".equals(t.getColumnName(1))) return t;
        throw new IllegalStateException("no budget table");
    }

    static void dialogShot(AbstractButton b, String name) throws Exception {
        on(() -> {});
        SwingUtilities.invokeLater(b::doClick);
        Dialog d = waitDialog();
        Thread.sleep(600);
        capture(((JDialog) d).getRootPane(), d.getTitle(), name);
        on(d::dispose);
        Thread.sleep(500);
    }

    static Dialog waitDialog() throws Exception {
        for (int i = 0; i < 60; i++) {
            Thread.sleep(250);
            for (Window w : Window.getWindows()) if (w instanceof JDialog && w.isShowing()) return (Dialog) w;
        }
        throw new IllegalStateException("no dialog appeared");
    }

    static JFrame waitFrame() throws Exception {
        for (int i = 0; i < 120; i++) {
            Thread.sleep(500);
            for (Frame f : Frame.getFrames()) if (f instanceof PocketGuard && f.isShowing()) return (JFrame) f;
        }
        throw new IllegalStateException("no window");
    }

    static void tab(JFrame f, String title) throws Exception {
        on(() -> { for (JTabbedPane t : all(f.getContentPane(), JTabbedPane.class))
            for (int i = 0; i < t.getTabCount(); i++) if (t.getTitleAt(i).startsWith(title)) t.setSelectedIndex(i); });
        Thread.sleep(900);
    }

    static JMenu menu(JFrame f, String text) {
        JMenuBar bar = f.getJMenuBar();
        for (int i = 0; i < bar.getMenuCount(); i++) if (text.equals(bar.getMenu(i).getText())) return bar.getMenu(i);
        throw new IllegalStateException("no menu " + text);
    }

    static AbstractButton button(JFrame f, String text) {
        for (AbstractButton b : all(f.getContentPane(), AbstractButton.class)) if (text.equals(b.getText()) && b.isShowing()) return b;
        throw new IllegalStateException("no button " + text);
    }

    static <T> T first(Container c, Class<T> k) { return all(c, k).get(0); }

    static <T> List<T> all(Container c, Class<T> k) {
        List<T> out = new ArrayList<>();
        for (Component ch : c.getComponents()) {
            if (k.isInstance(ch)) out.add(k.cast(ch));
            if (ch instanceof Container) out.addAll(all((Container) ch, k));
        }
        return out;
    }

    static void on(Runnable r) throws Exception { SwingUtilities.invokeAndWait(r); }

    static void shot(JFrame f, String name) throws Exception { capture(f.getRootPane(), f.getTitle(), name); }

    /** Draws the root pane under a plain title bar that shows the window's real title. */
    static void capture(JRootPane root, String title, String name) throws Exception {
        final BufferedImage[] img = new BufferedImage[1];
        on(() -> {
            int bar = 32;
            int w = (int) Math.round(root.getWidth() * scale), h = (int) Math.round((root.getHeight() + bar) * scale);
            img[0] = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
            Graphics2D g = img[0].createGraphics();
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING, RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
            g.scale(scale, scale);
            g.setColor(new Color(0xF3F3F3)); g.fillRect(0, 0, root.getWidth(), bar);
            g.setColor(new Color(0xE0E0E0)); g.drawLine(0, bar - 1, root.getWidth(), bar - 1);
            g.setColor(new Color(0x1F1F1F)); g.setFont(new Font("Segoe UI", Font.PLAIN, 12));
            g.drawString(title == null ? "" : title, 12, 20);
            g.setStroke(new BasicStroke(1.2f)); int x = root.getWidth() - 26; g.drawLine(x, 11, x + 9, 20); g.drawLine(x + 9, 11, x, 20);
            g.translate(0, bar);
            root.printAll(g);
            g.dispose();
        });
        File out = new File(dir, name + ".png");
        ImageIO.write(img[0], "png", out);
        System.out.println("Saved " + out.getName() + " " + img[0].getWidth() + "x" + img[0].getHeight());
    }
}
