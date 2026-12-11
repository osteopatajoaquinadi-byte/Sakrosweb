"""Animación simple para los ejercicios con fotos de free-exercise-db.

Alterna la foto de inicio y la de final en un GIF en
bucle del mismo tamaño que las ilustraciones animadas.
Uso: python3 animar_fotos.py <dir_imagenes> id [id ...]
"""
import os
import sys

from PIL import Image

W, H = 480, 320


def ajustar(im):
    im = im.convert("RGB")
    k = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((x, y, x + W, y + H))


def gif(d, k):
    a = ajustar(Image.open(f"{d}/{k}-1.jpg"))
    b = ajustar(Image.open(f"{d}/{k}-2.jpg"))
    cuadros, tiempos = [a, b], [1100, 1100]
    muestra = Image.new("RGB", (W, H * 2))
    muestra.paste(a, (0, 0)); muestra.paste(b, (0, H))
    pal = muestra.quantize(colors=128, method=Image.Quantize.MEDIANCUT)
    qs = [c.quantize(palette=pal, dither=Image.Dither.NONE) for c in cuadros]
    qs[0].save(f"{d}/{k}.gif", save_all=True, append_images=qs[1:], duration=tiempos, loop=0, optimize=True)


if __name__ == "__main__":
    d = sys.argv[1]
    for k in sys.argv[2:]:
        gif(d, k)
        print(k, os.path.getsize(f"{d}/{k}.gif") // 1024, "KB")
