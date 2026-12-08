"""Bake the hand-modelled Spincat with Pillow: python3 tools/render_voxel_spincat.py."""

from itertools import product
from math import ceil, cos, floor, pi, radians, sin
from pathlib import Path

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SIZE = 360
SAMPLE = 2
SPIN_VOXEL_SIZE = 1.25
COAT = (85, 78, 71)
STRIPE = (48, 44, 43)
CHEEK = (128, 116, 102)
CHIN = (164, 151, 134)


def ellipsoid(model, name, center, radii, tilt=0):
    cx, cy, cz = center
    rx, ry, rz = radii
    for x, y, z in product(
        range(floor(cx - rx - abs(tilt * rz)), ceil(cx + rx + abs(tilt * rz)) + 1),
        range(floor(cy - ry), ceil(cy + ry) + 1),
        range(floor(cz - rz), ceil(cz + rz) + 1),
    ):
        if ((x-cx-tilt*(z-cz))/rx)**2 + ((y-cy)/ry)**2 + ((z-cz)/rz)**2 <= 1:
            model[x, y, z] = name


def sculpt(tucked):
    # X is the width, the face points toward -Y, and Z is up. One unit = one cube.
    m = {}
    ellipsoid(m, 'flank', (0, 9, 20.5), (12, 20, 10.5))
    ellipsoid(m, 'flank', (0, 18, 21), (11.5, 11, 10))
    ellipsoid(m, 'tail', (5, 23, 16), (4.5, 6, 4), -.45)
    ellipsoid(m, 'chest', (0, -6, 19), (11, 10, 11))
    for side in (-1, 1):
        for y, x, height in ((-9, 7, 9), (17, 7.5, 10)):
            ellipsoid(m, 'leg', (side*x, y, height + 5*tucked), (3.4, 4.5, 8 - 3*tucked), -side*.13)
            ellipsoid(m, 'paw', (side*(x+.55), y-1, 2.5 + 10*tucked), (3, 4, 2.7))

    hz = 31 - 5*tucked
    head = {}
    ellipsoid(head, 'head', (0, -12, hz), (11, 8, 8.5))
    ellipsoid(head, 'head', (0, -17, hz-3), (9.5, 5, 5.5))
    ellipsoid(head, 'head', (0, -20.5, hz-4.1), (5.8, 2.8, 3.4))
    for side in (-1, 1):
        # Taper, lean outward and sweep back at the tips, as in the reference.
        for dz in range(3, 14 - 4*tucked):
            width = 4.7 - .31*(dz-3)
            tip_x = side*(6.4 + (dz-3)*.43)
            tip_y = -12.8 + (dz-3)*.19
            for x, y in product(range(-13, 14), range(-18, -7)):
                if ((x-tip_x)/width)**2 + ((y-tip_y)/(2.9-.14*(dz-3)))**2 <= 1:
                    inner = y < tip_y-1 and 4 < dz < 11 and abs(x-tip_x) < width*.66
                    head[x, y, hz+dz] = 'inner ear' if inner else 'ear'

    # The reference looks at the camera, with its body angled away.
    # Sample the rotated head back onto the same cube grid as the torso.
    face_points = {}
    angle = radians(-21 if not tucked else -5)
    c, s = cos(angle), sin(angle)
    for x, y, z in product(range(-16, 17), range(-27, 4), range(hz-9, hz+14)):
        local = (round(c*x+s*(y+12)), round(c*(y+12)-s*x)-12, z)
        if local in head:
            m[x, y, z] = head[local]
            face_points[x, y, z] = local
    return m, hz, face_points


def colour(p, part, hz):
    x, y, z = p
    ax, h = abs(x), z-hz
    if part == 'inner ear':
        return (109, 91, 82)
    if part == 'ear':
        return (79, 69, 61)
    if part == 'head':
        if y <= -17:
            eye = ((ax-5.0)/2.8)**2 + ((h-.5-.17*(ax-5))/1.85)**2
            if eye <= 1:
                if ax == 4 and h == 1:
                    return (74, 69, 63)
                return (108, 99, 85) if ax >= 6 and h <= 0 else (24, 21, 21)
            if eye < 1.65:
                return (153, 141, 125) if h < .4 else STRIPE
            if h in (-3, -4) and ax <= (1 if h == -4 else 2) and y <= -21:
                return (55, 39, 38)
            if h == -5 and ax <= 1 and y <= -22:
                return (75, 58, 51)
            if h <= -6 and ax < 6:
                return CHIN
            if -6 <= h <= -3 and ax >= 2:
                return CHEEK if ax < 7 or (ax + h) % 4 else (98, 84, 74)
        if h >= 2 and y <= -14:
            # Brow markings converge toward the nose (tabby M).
            if (ax == 0 and h >= 4) or abs(ax-(1.4 + (h-3)*.54)) < .61 or (ax >= 7 and h <= 5):
                return STRIPE
        if ax >= 8 and (h + .63*y) % 4.6 < 1.4:
            return STRIPE
        return (101, 90, 78)
    if part == 'paw':
        return CHIN if y < -12 and z <= 3 else (97, 88, 78)
    if part == 'leg':
        return STRIPE if (z + y*.48 + x*.32) % 4.6 < 1.7 else COAT
    if part == 'chest':
        if y <= -10 and 18 <= z <= 26 and z >= 21 + ax*.37:
            return CHEEK if (z-ax*.38) % 4.2 >= 1.4 else (74, 65, 58)
        return STRIPE if (z-ax*.41+y*.27) % 4.8 < 1.7 else COAT
    if part == 'tail' or z >= 28:
        return STRIPE
    band = (y + z*.61 + ax*.43 + sin(z*.6)*.8) % 6.5 < 2.05
    # Less contrast on the charcoal back than on the striped breast and legs.
    return (57, 52, 48) if band else (71, 65, 60)


def skin(model, hz, face_points, voxel_size=1):
    if voxel_size == 1:
        grid = model
    else:
        # Sample the same sculpt on a coarser lattice; do not resize the rendered image.
        grid = {}
        for p in model:
            cell = tuple(round(v/voxel_size) for v in p)
            if tuple(round(v*voxel_size) for v in cell) == p:
                grid[cell] = p
    surface = []
    for cell in grid:
        faces = [(axis, sign) for axis in range(3) for sign in (-1, 1)
                 if tuple(v + (sign if i == axis else 0) for i, v in enumerate(cell)) not in grid]
        if faces:
            p = cell if voxel_size == 1 else grid[cell]
            x, y, z = p
            grain = ((x*23 + y*41 + z*67 + x*y*13) % 9 - 4) * 2
            tone = tuple(v + grain for v in colour(face_points.get(p, p), model[p], hz))
            position = cell if voxel_size == 1 else tuple(v*voxel_size for v in cell)
            surface.append((position, tone, faces))
    return surface


CORNER_SIGNS = ((-1, -1), (1, -1), (1, 1), (-1, 1))


def render(surface, yaw, elevation, roll, zoom, center, bob=0, *, voxel_size=1):
    cy, sy = cos(yaw), sin(yaw)
    ce, se = cos(elevation), sin(elevation)
    cr, sr = cos(roll), sin(roll)
    view = (sy*ce, -cy*ce, se)
    right = (cy, sy, 0)
    up = (-sy*se, cy*se, ce)
    k = SAMPLE * zoom
    basis = tuple((k*(cr*r-sr*u), -k*(sr*r+cr*u)) for r, u in zip(right, up))
    signs = tuple(1 if v >= 0 else -1 for v in view)
    faces = []
    half = voxel_size / 2
    for axis, sign in enumerate(signs):
        a, b = [v for i, v in enumerate(basis) if i != axis]
        n = basis[axis]
        corners = [(half*(a[0]*i+b[0]*j+n[0]*sign), half*(a[1]*i+b[1]*j+n[1]*sign))
                   for i, j in CORNER_SIGNS]
        # Keep the lighting fixed relative to the viewer as the model turns.
        shade = 1.0 + sign*(.28*up[axis] - .15*right[axis] + .12*view[axis])
        faces.append((corners, shade))

    def depth(voxel):
        (x, y, z), _, _ = voxel
        return view[0]*x + view[1]*y + view[2]*z

    image = Image.new('RGBA', (SIZE*SAMPLE, SIZE*SAMPLE))
    draw = ImageDraw.Draw(image)
    for p, rgb, exposed in sorted(surface, key=depth):
        px = SIZE*SAMPLE/2 + sum((v-c)*b[0] for v, c, b in zip(p, center, basis))
        py = (SIZE/2 + bob)*SAMPLE + sum((v-c)*b[1] for v, c, b in zip(p, center, basis))
        for axis, sign in exposed:
            if sign != signs[axis]:
                continue
            corners, shade = faces[axis]
            tone = tuple(round(v*shade) for v in rgb)
            draw.polygon([(px+x, py+y) for x, y in corners], fill=tone)
            # A shallow inset on each face keeps individual cubes readable at card size.
            lip = .88
            cx = basis[axis][0]*sign*half
            cy = basis[axis][1]*sign*half
            draw.polygon([(px+cx+(x-cx)*lip, py+cy+(y-cy)*lip) for x, y in corners],
                         fill=tuple(round(v*.94) for v in tone))
    return image.resize((SIZE, SIZE), Image.Resampling.BOX)


def main():
    assets = ROOT / 'assets'
    standing = skin(*sculpt(0))
    tucked = skin(*sculpt(1), voxel_size=SPIN_VOXEL_SIZE)
    still = render(standing, radians(-27), radians(13), 0, 6.1, (-.5, 3, 21.5))
    spin_frames, spin_durations = [], []
    lead_in = tail = 0
    with Image.open(assets / 'spincat.webp') as ref:
        for i in range(ref.n_frames):
            ref.seek(i)
            ref.load()
            duration = ref.info['duration']
            if i < 29:
                lead_in += duration
                continue
            if i > 82:
                tail += duration
                continue
            # The original holds the upright photo, cuts to a fast loaf spin, then cuts back.
            # Sample twice during the spin so the rapid turns don't strobe at half speed.
            for subframe in (0, .5):
                tick = (i-29+subframe)/6
                phase = (i-29+subframe)/54
                yaw = radians(-127 + tick*360 + 54*sin(pi*phase)**2)
                elevation = radians(16 + 8*sin(2*pi*phase))
                roll = radians(6*sin(2*pi*tick) + 3*cos(4*pi*phase))
                spin_frames.append(render(tucked, yaw, elevation, roll, 4.95, (0, 3.5, 20),
                                          8*sin(2*pi*phase), voxel_size=SPIN_VOXEL_SIZE))
                spin_durations.append(duration//2)
    still.save(assets / 'spincat-voxel-still.webp', quality=94)
    still.save(assets / 'spincat-voxel.webp', save_all=True, append_images=[*spin_frames, still],
               duration=[lead_in, *spin_durations, tail], loop=0, quality=86)
    # The homepage starts spinning immediately and ends on the standing pose.
    spin_frames[0].save(assets / 'spincat-voxel-spin.webp', save_all=True,
                        append_images=[*spin_frames[1:], still],
                        duration=[*spin_durations, 60], loop=1, quality=86)


if __name__ == '__main__':
    main()
