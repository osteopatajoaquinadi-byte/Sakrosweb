"""Ilustraciones animadas de ejercicios Sakros.

Cada ejercicio de ejercicios.py se dibuja en sus dos cuadros (inicio y final).
Este script graba las primitivas de dibujo de ambos cuadros, las empareja y las
interpola para obtener el movimiento intermedio. Luego las vuelve a pintar con
el estilo final (colores de Sakros, sombra suave, rótulos en píldora,
suavizado de bordes).

Salida por ejercicio, en <dir_salida>:
  <id>-1.jpg, <id>-2.jpg  cuadros fijos (PDF y miniaturas)
  <id>.gif               animación en bucle (correo y panel)

Uso: python3 animar.py <dir_salida> [id ...]
"""
import difflib
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fig  # noqa: E402
import ejercicios as E  # noqa: E402
import ejercicios_mas  # noqa: E402,F401  (registra los ejercicios que antes tenían fotos)

SS = 3  # sobremuestreo para bordes suaves
OUT_W, OUT_H = 560, 373  # tamaño de los cuadros fijos
GIF_W, GIF_H = 480, 320  # tamaño de la animación

# ── paleta ──
BG_TOP = (248, 251, 251)
BG_BOT = (236, 245, 243)
FLOOR_COL = (205, 222, 219)
MAPA = {
    fig.C_NEAR: (44, 62, 80),        # cuerpo, lado cercano
    fig.C_FAR: (176, 192, 205),      # cuerpo, lado lejano
    fig.C_HL: (13, 148, 136),        # parte que trabaja
    fig.C_HL_FAR: (134, 212, 200),   # parte que trabaja, lado lejano
    fig.C_ARROW: (234, 160, 46),     # flechas
    fig.C_TXT: (51, 65, 85),         # rótulos
    fig.C_PROP: (160, 178, 190),     # contornos de objetos
    fig.C_PROP_FILL: (255, 255, 255),
    (226, 232, 240): (214, 236, 232),  # colchoneta / pared
    (203, 213, 225): (178, 214, 207),
}
CUERPO = {fig.C_NEAR, fig.C_FAR, fig.C_HL, fig.C_HL_FAR}
FONT = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
if not os.path.exists(FONT):
    FONT = fig.FONT


# ───────────────────────── grabación ─────────────────────────
class Grabador:
    """Envuelve ImageDraw: dibuja normal y además anota cada primitiva."""

    PRIMS = ("line", "ellipse", "rounded_rectangle", "polygon", "text", "rectangle")

    def __init__(self, real):
        self._real = real
        self.ops = []

    def __getattr__(self, name):
        f = getattr(self._real, name)
        if name not in self.PRIMS:
            return f

        def w(*a, **k):
            self.ops.append((name, a, k))
            return f(*a, **k)

        return w


def grabar(fn, i):
    c = fig.Lienzo()
    c.d = Grabador(c.d)
    fn(c, i)
    return c, c.d.ops


# ───────────────────────── interpolación ─────────────────────────
def forma(x):
    if isinstance(x, (list, tuple)):
        return tuple(forma(v) for v in x)
    if isinstance(x, (int, float)):
        return "n"
    if isinstance(x, str):
        return x
    return type(x).__name__


def firma(op):
    name, a, k = op
    fuente = getattr(k.get("font"), "size", None)
    return (name, forma(a), tuple(sorted(k)), fuente)


def es_suelo(op):
    name, a, k = op
    return name == "line" and k.get("fill") == fig.C_FLOOR


def mezcla(x, y, t):
    if isinstance(x, (list, tuple)):
        return type(x)(mezcla(u, v, t) for u, v in zip(x, y))
    if isinstance(x, (int, float)) and isinstance(y, (int, float)):
        return x + (y - x) * t
    return x if t < 0.5 else y


def emparejar(ops0, ops1):
    """Pares (op0, op1); op0 u op1 es None si solo existe en un cuadro."""
    f0, f1 = [firma(o) for o in ops0], [firma(o) for o in ops1]
    sm = difflib.SequenceMatcher(a=f0, b=f1, autojunk=False)
    pares = []
    for tag, i0, i1, j0, j1 in sm.get_opcodes():
        if tag == "equal":
            pares += list(zip(ops0[i0:i1], ops1[j0:j1]))
        else:
            pares += [(o, None) for o in ops0[i0:i1]] + [(None, o) for o in ops1[j0:j1]]
    return pares


def suave(t):
    return t * t * (3 - 2 * t)


def _ang(a, b):
    return math.atan2(b[1] - a[1], b[0] - a[0])


def cuadro(pares, t):
    """Lista de (op, alfa) en el instante t (0 = inicio, 1 = final).

    Los segmentos del cuerpo se interpolan por ángulo y largo, encadenados a la
    articulación anterior, para que brazos y piernas giren sin encogerse.
    """
    res = []
    juntas = {}  # (punto en cuadro 0, punto en cuadro 1) → punto interpolado

    def clave(p0, p1):
        return (round(p0[0]), round(p0[1]), round(p1[0]), round(p1[1]))

    for o0, o1 in pares:
        if o0 is not None and o1 is not None:
            n, a0, k0 = o0
            _, a1, k1 = o1
            k = {key: (mezcla(k0[key], k1[key], t) if key != "font" else k0[key]) for key in k0}
            if n == "line" and len(a0[0]) == 2 and es_cuerpo(o0):
                (s0, e0), (s1, e1) = a0[0], a1[0]
                ini = juntas.get(clave(s0, s1)) or mezcla(s0, s1, t)
                g0, g1 = _ang(s0, e0), _ang(s1, e1)
                dg = (g1 - g0 + math.pi) % (2 * math.pi) - math.pi
                g = g0 + dg * t
                L = math.dist(s0, e0) + (math.dist(s1, e1) - math.dist(s0, e0)) * t
                fin = (ini[0] + L * math.cos(g), ini[1] + L * math.sin(g))
                juntas.setdefault(clave(s0, s1), ini)
                juntas[clave(e0, e1)] = fin
                res.append(((n, ([ini, fin],) + tuple(a0[1:]), k), 1.0))
                continue
            res.append(((n, mezcla(a0, a1, t), k), 1.0))
        elif o0 is not None:
            res.append((o0, max(0.0, 1 - t * 4)))
        else:
            res.append((o1, max(0.0, (t - 0.75) * 4)))
    return res


# ───────────────────────── pintura ─────────────────────────
def color(c):
    if c is None:
        return None
    c = tuple(int(round(v)) for v in c[:3])
    if c in MAPA:
        return MAPA[c]
    # colores interpolados entre dos de la paleta: se mapean por cercanía
    mejor = min(MAPA, key=lambda m: sum((m[i] - c[i]) ** 2 for i in range(3)))
    if sum((mejor[i] - c[i]) ** 2 for i in range(3)) < 900:
        return MAPA[mejor]
    return c


def es_cuerpo(op):
    _, _, k = op
    f = k.get("fill")
    if f is None:
        return False
    f = tuple(int(round(v)) for v in f[:3])
    return min(sum((m[i] - f[i]) ** 2 for i in range(3)) for m in CUERPO) < 900


def sin_tapas(ops_alfa):
    """Quita los círculos que fig.seg pone en los extremos de cada segmento del cuerpo."""
    out, i = [], 0
    while i < len(ops_alfa):
        op, al = ops_alfa[i]
        out.append((op, al))
        if op[0] == "line" and len(op[1][0]) == 2 and es_cuerpo(op):
            j = i + 1
            while j < len(ops_alfa) and j <= i + 2 and ops_alfa[j][0][0] == "ellipse" and ops_alfa[j][0][2].get("fill") == op[2].get("fill"):
                j += 1
            i = j
            continue
        i += 1
    return out


class Pintor:
    def __init__(self, caja, w, h):
        self.x0, self.y0, self.cw, self.ch = caja
        self.w, self.h = w, h
        self.k = w * SS / self.cw  # escala modelo → lienzo grande

    def pt(self, x, y):
        return ((x - self.x0) * self.k, (y - self.y0) * self.k)

    def pts(self, seq):
        if seq and isinstance(seq[0], (int, float)):
            out = []
            for i in range(0, len(seq), 2):
                out += list(self.pt(seq[i], seq[i + 1]))
            return out
        return [self.pt(*p) for p in seq]

    def fondo(self):
        W, H = self.w * SS, self.h * SS
        im = Image.new("RGB", (W, H))
        d = ImageDraw.Draw(im)
        for y in range(H):
            t = y / H
            d.line([(0, y), (W, y)], fill=tuple(int(BG_TOP[i] + (BG_BOT[i] - BG_TOP[i]) * t) for i in range(3)))
        fy = self.pt(0, fig.FLOOR + 4)[1]
        d.rectangle([0, fy, W, H], fill=(229, 240, 238))
        d.line([(0, fy), (W, fy)], fill=FLOOR_COL, width=int(3 * SS))
        return im

    def op(self, d, op, recolor=None):
        name, a, k = op
        k = dict(k)
        for key in ("fill", "outline"):
            if key in k and k[key] is not None and not isinstance(k[key], str):
                k[key] = recolor or color(k[key])
        if "width" in k:
            k["width"] = max(1, int(round(k["width"] * self.k)))
        if name == "line" and recolor is None and len(a[0]) == 2 and es_cuerpo(op) and k.get("width", 0) >= 12 * self.k:
            self.capsula(d, self.pts(a[0]), k["width"], k["fill"])
        elif name == "line":
            pts = self.pts(a[0])
            w = k.get("width", 1)
            d.line(pts, fill=k.get("fill"), width=w, joint="curve")
            # extremos redondeados
            r = w / 2
            for p in (pts[0], pts[-1]) if pts and isinstance(pts[0], tuple) else ():
                d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=k.get("fill"))
        elif name == "ellipse":
            b = self.pts(a[0])
            b = [min(b[0], b[2]), min(b[1], b[3]), max(b[0], b[2]), max(b[1], b[3])]
            d.ellipse(b, fill=k.get("fill"), outline=k.get("outline"), width=k.get("width", 1))
        elif name in ("rounded_rectangle", "rectangle"):
            b = a[0]
            flat = self.pts(b if isinstance(b[0], (int, float)) else [c for p in b for c in p])
            box = [min(flat[0], flat[2]), min(flat[1], flat[3]), max(flat[0], flat[2]), max(flat[1], flat[3])]
            rad = k.get("radius", a[1] if len(a) > 1 else 0) * self.k
            d.rounded_rectangle(box, radius=rad, fill=k.get("fill"), outline=k.get("outline"), width=k.get("width", 1))
        elif name == "polygon":
            d.polygon(self.pts(a[0]), fill=k.get("fill"), outline=k.get("outline"))
        elif name == "text":
            self.texto(d, a, k, recolor)

    def capsula(self, d, pts, w, col):
        """Segmento del cuerpo con grosor que se afina hacia el extremo."""
        (x0, y0), (x1, y1) = pts
        r0, r1 = (w * 0.5, w * 0.5) if w >= 45 * self.k else (w * 0.53, w * 0.46)
        L = math.hypot(x1 - x0, y1 - y0) or 1e-6
        nx, ny = -(y1 - y0) / L, (x1 - x0) / L
        d.polygon([(x0 + nx * r0, y0 + ny * r0), (x1 + nx * r1, y1 + ny * r1),
                   (x1 - nx * r1, y1 - ny * r1), (x0 - nx * r0, y0 - ny * r0)], fill=col)
        d.ellipse([x0 - r0, y0 - r0, x0 + r0, y0 + r0], fill=col)
        d.ellipse([x1 - r1, y1 - r1, x1 + r1, y1 + r1], fill=col)

    def texto(self, d, a, k, recolor):
        (x, y), s = a[0], a[1]
        size = getattr(k.get("font"), "size", 32)
        f = ImageFont.truetype(FONT, int(size * 0.9 * self.k))
        X, Y = self.pt(x, y)
        bb = d.textbbox((X, Y), s, font=f)
        px, py = 14 * self.k, 8 * self.k
        caja = [bb[0] - px, bb[1] - py, bb[2] + px, bb[3] + py]
        if recolor is None:
            d.rounded_rectangle(caja, radius=(caja[3] - caja[1]) / 2, fill=(255, 255, 255), outline=(205, 226, 222), width=max(1, int(2 * self.k)))
        d.text((X, Y), s, font=f, fill=recolor or MAPA[fig.C_TXT])

    def pintar(self, ops_alfa, salida):
        ops_alfa = sin_tapas(ops_alfa)
        base = self.fondo().convert("RGBA")
        W, H = base.size
        # sombra suave del cuerpo
        sombra = Image.new("L", (W, H), 0)
        ds = ImageDraw.Draw(sombra)
        for op, al in ops_alfa:
            if al > 0.5 and es_cuerpo(op) and not es_suelo(op):
                self.op(ds, op, recolor=255)
        sombra = sombra.filter(ImageFilter.GaussianBlur(9 * SS))
        off = Image.new("L", (W, H), 0)
        off.paste(sombra, (int(4 * SS), int(10 * SS)))
        capa_s = Image.new("RGBA", (W, H), (15, 60, 55, 0))
        capa_s.putalpha(off.point(lambda v: int(v * 0.16)))
        base = Image.alpha_composite(base, capa_s)

        capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(capa)
        for op, al in ops_alfa:
            if al <= 0 or es_suelo(op):
                continue
            if al >= 0.999:
                self.op(d, op)
            else:
                base = Image.alpha_composite(base, capa)
                capa = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                d = ImageDraw.Draw(capa)
                tmp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                self.op(ImageDraw.Draw(tmp), op)
                tmp.putalpha(tmp.getchannel("A").point(lambda v: int(v * al)))
                base = Image.alpha_composite(base, tmp)
        base = Image.alpha_composite(base, capa)
        return base.convert("RGB").resize((self.w, self.h), Image.LANCZOS)


def caja_union(cs):
    b = [c.caja() for c in cs]
    x0, x1 = min(v[0] for v in b), max(v[1] for v in b)
    y0, y1 = min(v[2] for v in b), max(v[3] for v in b)
    pad = 40
    x0, x1, y0, y1 = x0 - pad, x1 + pad, y0 - pad, y1 + pad // 2
    cw = max(x1 - x0, 640, (y1 - y0) * 1.5)
    ch = cw / 1.5
    cx = (x0 + x1) / 2
    return (cx - cw / 2, y1 - ch, cw, ch)


def linea_tiempo():
    """(t, duración ms) de cada cuadro del GIF: pausa, ida, pausa, vuelta."""
    n = 14
    ida = [(suave(i / n), 55) for i in range(1, n)]
    return [(0.0, 900)] + ida + [(1.0, 1100)] + [(t, d) for t, d in reversed(ida)]


def procesar(k, out):
    fn = E.R[k]
    c0, ops0 = grabar(fn, 0)
    c1, ops1 = grabar(fn, 1)
    caja = caja_union([c0, c1])
    pares = emparejar(ops0, ops1)

    fijo = Pintor(caja, OUT_W, OUT_H)
    for i, t in ((1, 0.0), (2, 1.0)):
        fijo.pintar(cuadro(pares, t), None).save(f"{out}/{k}-{i}.jpg", "JPEG", quality=88, optimize=True, progressive=True)

    anim = Pintor(caja, GIF_W, GIF_H)
    cuadros, tiempos = [], []
    cache = {}
    for t, dur in linea_tiempo():
        if t not in cache:
            cache[t] = anim.pintar(cuadro(pares, t), None)
        cuadros.append(cache[t])
        tiempos.append(dur)
    # paleta común para que no parpadee
    claves = sorted(cache)
    muestra = Image.new("RGB", (GIF_W, GIF_H * 3 + 60))
    for j, t in enumerate((claves[0], claves[len(claves) // 2], claves[-1])):
        muestra.paste(cache[t], (0, GIF_H * j))
    # muestras grandes de los colores de la paleta para que no se pierdan
    dm = ImageDraw.Draw(muestra)
    cols = list(MAPA.values())
    for j, c in enumerate(cols):
        dm.rectangle([j * GIF_W // len(cols), GIF_H * 3, (j + 1) * GIF_W // len(cols), GIF_H * 3 + 60], fill=c)
    pal = muestra.quantize(colors=128, method=Image.Quantize.MEDIANCUT)
    qs = [im.quantize(palette=pal, dither=Image.Dither.NONE) for im in cuadros]
    qs[0].save(f"{out}/{k}.gif", save_all=True, append_images=qs[1:], duration=tiempos, loop=0, optimize=True, disposal=1)


if __name__ == "__main__":
    out = sys.argv[1]
    ids = sys.argv[2:] or list(E.R)
    os.makedirs(out, exist_ok=True)
    for k in ids:
        procesar(k, out)
        print(k, os.path.getsize(f"{out}/{k}.gif") // 1024, "KB")
