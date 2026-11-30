from pathlib import Path
from PIL import Image, ImageDraw
from random import Random

assets = Path(__file__).resolve().parents[2] / "pack/overrides/kubejs/assets/kubejs/textures"
gui = assets / "gui"
gui.mkdir(exist_ok=True)
wood = {
    "#": "#38241b", "e": "#563521", "m": "#895332", "w": "#ab7143",
    "h": "#cb9158", "l": "#e2b77a", "b": "#654128",
}

sprites = {
    "haft_blank": [
        "................", "............##..", "..........##we#.", ".........#lmme#.",
        "........#lwwm#..", ".......#hwwb#...", "......#lmwb#....", ".....#lwmme#....",
        "....#hwme##.....", "...#lwmme#......", "..#lwwbe#.......", ".#hwmmbe#.......",
        ".#wmmbe#........", ".#meb##.........", "..###...........", "................",
    ],
    "tool_handle": [
        "................", "...........###..", "..........#lhm#.", ".........#lwm#..",
        "........#lwm#...", ".......#lwm#....", "......#lwm#.....", ".....#lwm#......",
        "....#lwm#.......", "...#hwm#........", "..#hwmb#........", ".#hwmb#.........",
        ".#wmb#..........", ".#me#...........", "..##............", "................",
    ],
}

for name, rows in sprites.items():
    icon = Image.new("RGBA", (16, 16))
    for y, row in enumerate(rows):
        assert len(row) == 16, (name, y)
        for x, pixel in enumerate(row):
            if pixel in wood:
                ImageDraw.Draw(icon).point((x, y), fill=wood[pixel])
    icon.save(assets / "item" / (name + ".png"))

rng = Random(15)
panel = Image.new("RGB", (176, 166), "#3e2821")
d = ImageDraw.Draw(panel)
# Fired brick courses: every brick gets its own tone, a lit top-left edge and a shaded bottom edge.
# Soot darkens the courses toward the top, where the stack vents.
tones = {}
for y in range(1, 165):
    for x in range(1, 175):
        course = y // 9
        brick = (x + (course % 2) * 13) // 26
        mortar = y % 9 == 0 or (x + (course % 2) * 13) % 26 == 0
        if (course, brick) not in tones:
            tones[course, brick] = rng.choice((-9, -5, -2, 0, 3, 6, 10))
        v = rng.choice((-3, -1, 0, 1, 2, 4))
        soot = max(0, 26 - y) // 2
        if mortar:
            base = (66, 44, 35)
        else:
            t = tones[course, brick]
            base = (105 + t, 67 + t // 2, 51 + t // 3)
            local_y, local_x = y % 9, (x + (course % 2) * 13) % 26
            if local_y == 1 or local_x == 1:
                base = tuple(c + 14 for c in base)
            elif local_y == 8 or local_x == 25:
                base = tuple(c - 12 for c in base)
        d.point((x, y), fill=tuple(max(0, c + v - soot) for c in base))


def iron_frame(box, bolts):
    """Riveted iron band around a window, lit along the top."""
    x0, y0, x1, y1 = box
    d.rectangle(box, outline="#5d5a57")
    d.line((x0, y0, x1, y0), fill="#9b958c")
    d.line((x0, y1, x1, y1), fill="#3a3734")
    for bx in range(x0 + 6, x1 - 2, bolts):
        for by in (y0, y1):
            d.point((bx, by), fill="#c8bfae")
            d.point((bx + 1, by), fill="#3f3b37")


d.rectangle((1, 1, 174, 164), outline="#a16e50")
d.rectangle((3, 3, 172, 162), outline="#4a2c23")
d.rectangle((6, 25, 169, 62), fill="#261a16", outline="#9f6849")
d.rectangle((8, 27, 167, 60), outline="#4e3329")
# Heat glow along the lower lip of the working window.
for i, colour in enumerate(("#5a2a17", "#45231a", "#33201a")):
    d.line((9, 59 - i, 166, 59 - i), fill=colour)
iron_frame((5, 24, 170, 63), 20)
d.rectangle((5, 81, 170, 160), fill="#34231d", outline="#ac7653")
iron_frame((4, 80, 171, 161), 24)
d.line((7, 71, 168, 71), fill="#34221b")
d.line((7, 72, 168, 72), fill="#aa7152")
for x in (5, 170):
    for y in (5, 158):
        d.rectangle((x, y, x + 2, y + 2), fill="#ad8762", outline="#51362b")
        d.point((x, y), fill="#e0c39a")
panel.save(gui / "field_bloomery.png")

slot = Image.new("RGB", (18, 18), "#201611")
d = ImageDraw.Draw(slot)
d.rectangle((0, 0, 17, 17), outline="#58392c", fill="#2b1e19")
d.line((0, 17, 17, 17, 17, 0), fill="#a27256")
d.rectangle((1, 1, 16, 16), outline="#231915")
slot.save(gui / "field_bloomery_slot.png")
