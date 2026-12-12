"""Ilustraciones Sakros de los ejercicios que antes usaban fotos de free-exercise-db.

Se registran en el mismo diccionario R de ejercicios.py (inicio = cuadro 0,
final = cuadro 1). animar.py las dibuja y anima junto con las demás.
"""
import math

from ejercicios import (  # noqa: F401
    AY, BASE, BR_LADO, BR_SUP, C_ARROW, C_FAR, C_HL, C_NEAR, C_PROP, HIP_SUP, HY, PARADO, RECTA, SEAT,
    brazo_a, ej, flexion, hombro, ik, lerp, pierna, pol, sentado, sh_a_suelo, supino,
)

DB = (55, 58, 64)  # mancuernas
BALL = (253, 230, 138)
BALL_OUT = (217, 160, 40)


def mancuerna(c, p, ang=0, largo=34):
    a, b = pol(p, ang, -largo), pol(p, ang, largo)
    c.line([a, b], col=DB, w=9)
    for q in (a, b):
        c.circ(q, 15, fill=DB)


def ang(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


def en_linea(hombro_p, tobillo, d=150):
    """Cadera en la recta hombro→tobillo, a d del hombro. Devuelve (cadera, ángulo tronco, ángulo piernas)."""
    L = math.dist(hombro_p, tobillo)
    u = ((tobillo[0] - hombro_p[0]) / L, (tobillo[1] - hombro_p[1]) / L)
    hip = (hombro_p[0] + u[0] * d, hombro_p[1] + u[1] * d)
    return hip, ang(hip, hombro_p), ang(hip, tobillo)


def cono(c, x):
    c.poly([(x - 30, 0), (x + 30, 0), (x, 80)], fill=(253, 186, 116), outline=(234, 88, 12), width=4)


# ───────────────────────── SUPINO ─────────────────────────
PIE_SUP = (642, 26)  # tobillo con la rodilla flexionada en supino


@ej
def bridge(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    if i == 0:
        hip, tor, cab = HIP_SUP, 180, 180
    else:
        hip, tor, cab = (540, 165), 215, 188
    p = {"near": pierna(hip, PIE_SUP, ft=8), "far": pierna(hip, PIE_SUP, ft=8)}
    c.figura(hip, torso=tor, cabeza=cab, brazos=BR_SUP, piernas=p, hl={"near_leg", "far_leg"}, mira=92)
    if i == 1:
        c.flecha((540, 40), (540, 120))
        c.texto((300, 420), "aprieta glúteos y sube", 32)
    else:
        c.texto((300, 420), "rodillas dobladas, pies apoyados", 32)


@ej
def single_bridge(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    if i == 0:
        hip, tor, cab = HIP_SUP, 180, 180
        alza = (32, 32, 122)
    else:
        hip, tor, cab = (540, 165), 215, 188
        alza = (35, 35, 125)
    c.figura(hip, torso=tor, cabeza=cab, brazos=BR_SUP,
             piernas={"near": pierna(hip, PIE_SUP, ft=8), "far": alza}, hl={"near_leg"}, mira=92)
    if i == 1:
        c.flecha((540, 40), (540, 120))
        c.texto((300, 440), "empuja con el talón", 32)
    else:
        c.texto((300, 440), "una pierna estirada en el aire", 32)


@ej
def dead_bug(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    if i == 0:
        p = {"near": (90, 0, 90), "far": (90, 0, 90)}
        b = {"near": (90, 90), "far": (90, 90)}
    else:
        p = {"near": (6, 6, 96), "far": (90, 0, 90)}
        b = {"near": (90, 90), "far": (172, 174)}
    supino(c, p, b, hl={"near_leg", "far_arm"})
    if i == 1:
        c.flecha((700, 120), (840, 120))
        c.flecha((300, 160), (190, 160))
        c.texto((240, 480), "brazo y pierna contrarios, lumbar apoyada", 30)
    else:
        c.texto((240, 480), "piernas en 90°, brazos al techo", 30)


@ej
def knee_to_chest(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    if i == 0:
        p = {"near": flexion(HIP_SUP), "far": flexion(HIP_SUP)}
        b = BR_SUP
    else:
        p = {"near": (120, -12, 70), "far": (124, -8, 70)}
        b = {"near": brazo_a(HIP_SUP, 180, (470, 160), s=1), "far": brazo_a(HIP_SUP, 180, (476, 156), s=1)}
    supino(c, p, b, hl={"torso"})
    if i == 1:
        c.arco((480, 120), 130, 10, 80)
        c.texto((560, 420), "lleva las rodillas al pecho", 32)
    else:
        c.texto((560, 420), "boca arriba, rodillas dobladas", 32)


@ej
def askling_extender(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    sh = (0, 90) if i == 0 else (88, 174)
    p = {"near": (90, sh[0], sh[1]), "far": RECTA}
    b = {"near": brazo_a(HIP_SUP, 180, (526, 150), s=1), "far": brazo_a(HIP_SUP, 180, (520, 160), s=1)}
    J = supino(c, p, b, hl={"near_leg"})
    if i == 1:
        c.arco(J["near_knee"], 150, 10, 75)
        c.texto((620, 520), "estira la rodilla sin dolor", 32)
    else:
        c.texto((620, 520), "toma el muslo, cadera a 90°", 32)


@ej
def hamstring_curl(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    cuello = (346, 58)
    if i == 0:
        bx, talon = 810, (790, 112)
        L = math.dist(cuello, talon)
        u = ((talon[0] - cuello[0]) / L, (talon[1] - cuello[1]) / L)
        hip = (cuello[0] + u[0] * 172, cuello[1] + u[1] * 172)
        tor = ang(hip, cuello)
        a = ang(hip, talon)
        p = {"near": (a, a, a + 90), "far": (a, a, a + 90)}
    else:
        bx, talon = 690, (676, 112)
        hip = (488, 160)
        tor = ang(hip, cuello)
        p = {"near": pierna(hip, talon, ft=60), "far": pierna(hip, talon, ft=60)}
    c.balon((bx, 56), 56)
    c.figura(hip, torso=tor, cabeza=188, brazos=BR_SUP, piernas=p, hl={"near_leg", "far_leg"}, mira=92)
    if i == 1:
        c.flecha((820, 200), (720, 200))
        c.texto((200, 440), "cadera arriba, trae el balón", 32)
    else:
        c.texto((200, 440), "talones sobre el balón, cadera arriba", 32)


# ───────────────────────── PRONO / DE LADO / CUATRO APOYOS ─────────────────────────
@ej
def plank(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    if i == 0:
        hip, tor, a = (548, 42), 178, -1
        sh = hombro(hip, tor)
    else:
        sh = (400, 108)
        hip, tor, a = en_linea(sh, (812, 30))
    br = {"near": ((sh[0] + 2, 22), (sh[0] - 100, 22)), "far": ((sh[0] + 8, 24), (sh[0] - 94, 24))}
    c.figura(hip, torso=tor, brazos=br, piernas={"near": (a, a, a - 80), "far": (a, a, a - 80)},
             hl={"torso"}, mira=-80)
    if i == 1:
        c.flecha((548, 20), (548, 70))
        c.texto((300, 420), "línea recta de cabeza a talones", 32)
    else:
        c.texto((300, 420), "boca abajo sobre los antebrazos", 32)


@ej
def side_plank(c, i):
    c.suelo(); c.colchoneta(140, 1040)
    if i == 0:
        hip, tor, a = (560, 38), 152, -3
        sh = hombro(hip, tor)
    else:
        sh = hombro((560, 38), 152)
        hip, tor, a = en_linea(sh, (826, 26))
    br = {"near": ((sh[0] + 4, 22), (sh[0] - 96, 22)), "far": (tor + 195, tor + 190)}
    c.figura(hip, torso=tor, brazos=br, piernas={"near": (a, a, a + 70), "far": (a + 2, a + 2, a + 70)},
             hl={"torso"})
    if i == 1:
        c.flecha((hip[0], 10), (hip[0], hip[1] - 10))
        c.texto((300, 420), "eleva la cadera en línea", 32)
    else:
        c.texto((300, 420), "de lado, codo bajo el hombro", 32)


def cuatro_apoyos(c, curva=0, cab=172, mira=-60, hl=()):
    hip = (640, 168)
    br = {"near": (-90, -90), "far": (-90, -90)}
    pi = {"near": (-90, 0, 0), "far": (-90, 0, 0)}
    return c.figura(hip, torso=163, cabeza=cab, brazos=br, piernas=pi, hl=hl, mira=mira, curva=curva)


@ej
def cat_camel(c, i):
    c.suelo(); c.colchoneta(120, 1060)
    if i == 0:
        cuatro_apoyos(c, curva=-34, cab=230, mira=-80, hl={"torso"})
        c.flecha((560, 300), (560, 360))
        c.texto((300, 560), "exhala: redondea la espalda", 32)
    else:
        cuatro_apoyos(c, curva=26, cab=150, mira=170, hl={"torso"})
        c.flecha((560, 300), (560, 240))
        c.texto((300, 560), "inhala: hunde suave la espalda", 32)


@ej
def yoga_flow(c, i):
    c.suelo(); c.colchoneta(120, 1060)
    rod = (640, 30)
    hip = (508, 78)
    pi = {"near": (ang(hip, rod), 180, -90), "far": (ang(hip, rod) + 2, 180, -90)}
    if i == 0:
        c.figura(hip, torso=92, brazos={"near": (-60, -20), "far": (-62, -22)}, piernas=pi, mira=0)
        c.texto((240, 560), "de rodillas, glúteos sobre los talones", 30)
    else:
        c.figura(hip, torso=14, cabeza=-10, brazos={"near": (-22, -4), "far": (-20, -2)}, piernas=pi,
                 hl={"torso"}, mira=-90)
        c.flecha((720, 260), (840, 220))
        c.texto((240, 560), "postura del niño: brazos adelante", 30)


@ej
def side_lying_er(c, i):
    from ejercicios import lado_tumbado
    c.suelo(); c.colchoneta(120, 1060)
    x, y = 620, 70
    sh = (x - 150, y + 10)
    codo = (x - 60, y + 36)
    mano = (x - 100, y - 30) if i == 0 else (x - 70, y + 122)
    c.toalla((codo[0] + 4, codo[1] - 22), 16)
    lado_tumbado(c, (x, y), brazo_top=(sh, codo, C_HL, mano))
    mancuerna(c, mano, 0)
    if i == 1:
        c.arco(codo, 120, -60, 80)
        c.texto((560, 460), "gira el antebrazo al techo", 32)
    else:
        c.texto((560, 460), "codo pegado, toalla debajo", 32)


# ───────────────────────── DE PIE, DE LADO ─────────────────────────
@ej
def mini_squat(c, i):
    c.suelo()
    c.mesa(760, 980, 230)
    hip, tor = ((560, HY), 88) if i == 0 else ((520, HY - 46), 76)
    br = {"near": brazo_a(hip, tor, (800, 240)), "far": brazo_a(hip, tor, (810, 236))}
    p = {"near": pierna(hip, (580, AY)), "far": pierna(hip, (570, AY))}
    c.figura(hip, torso=tor, brazos=br, piernas=p, hl={"near_leg", "far_leg"}, mira=0)
    if i == 1:
        c.flecha((400, 420), (400, 330))
        c.texto((120, 640), "cadera atrás, baja solo un poco", 32)
    else:
        c.texto((120, 640), "de pie, apoyo adelante si lo necesitas", 30)


@ej
def squat(c, i):
    c.suelo()
    if i == 0:
        hip, tor = (560, HY), 90
    else:
        hip, tor = (470, 160), 52
    br = {"near": (tor - 90 + 85 if i else 0, 0), "far": (tor - 90 + 87 if i else 2, 2)}
    p = {"near": pierna(hip, (590, AY)), "far": pierna(hip, (580, AY))}
    c.figura(hip, torso=tor, brazos=br, piernas=p, hl={"near_leg", "far_leg"}, mira=0)
    if i == 1:
        c.flecha((330, 420), (330, 280))
        c.texto((120, 640), "baja con la espalda recta", 32)
    else:
        c.texto((120, 640), "pies al ancho de las caderas", 32)


@ej
def rdl(c, i):
    c.suelo()
    if i == 0:
        hip, tor = (560, HY), 90
    else:
        hip, tor = (500, HY - 16), 18
    p = {"near": pierna(hip, (566, AY)), "far": pierna(hip, (560, AY))}
    J = c.figura(hip, torso=tor, cabeza=tor + (0 if i == 0 else 10), brazos={"near": (-90, -90), "far": (-91, -91)},
                 piernas=p, hl={"near_leg", "far_leg"}, mira=0 if i == 0 else -40)
    mancuerna(c, J["near_hand"], 0)
    if i == 1:
        c.arco(hip, 120, 150, 210)
        c.texto((600, 600), "cadera atrás, espalda recta", 32)
    else:
        c.texto((600, 600), "peso frente a los muslos", 32)


@ej
def step_up(c, i):
    c.suelo()
    c.escalon(560, 860, 110)
    if i == 0:
        hip = (480, HY)
        near = pierna(hip, (630, 110 + AY))
        far = pierna(hip, (480, AY))
    else:
        hip = (640, 110 + HY)
        near = pierna(hip, (646, 110 + AY))
        far = pierna(hip, (560, 200), ft=-30)
    c.figura(hip, torso=88, brazos=BR_LADO, piernas={"near": near, "far": far}, hl={"near_leg"}, mira=0)
    if i == 1:
        c.flecha((900, 260), (900, 420))
        c.texto((120, 640), "sube sin impulsarte con la otra", 30)
    else:
        c.texto((120, 640), "pie completo sobre el escalón", 30)


@ej
def split_squat(c, i):
    c.suelo()
    hip = (560, HY - 20) if i == 0 else (560, 172)
    near = pierna(hip, (700, AY))
    if i == 0:
        far = pierna(hip, (400, AY + 18), ft=-40)
    else:
        far = pierna(hip, (380, AY + 20), ft=-40)
    c.figura(hip, torso=90, brazos=BR_LADO, piernas={"near": near, "far": far}, hl={"near_leg"}, mira=0)
    if i == 1:
        c.flecha((820, 420), (820, 290))
        c.texto((120, 640), "baja recto, tronco erguido", 32)
    else:
        c.texto((120, 640), "un paso largo entre los pies", 32)


@ej
def nordic(c, i):
    c.suelo(); c.colchoneta(160, 1060)
    rod = (620, 34)
    if i == 0:
        hip, tor = (620, 34 + 138), 90
        br = {"near": (-60, 150), "far": (-56, 150)}
    else:
        hip = pol(rod, 42, 138)
        tor = 42
        br = {"near": (10, 20), "far": (14, 22)}
    pi = {"near": (ang(hip, rod), 180, -90), "far": (ang(hip, rod) + 1, 180, -90)}
    c.figura(hip, torso=tor, brazos=br, piernas=pi, hl={"near_leg"}, mira=0 if i == 0 else -30)
    c.rect(440, 22, 500, 70, radius=14)
    if i == 1:
        c.arco(rod, 260, 82, 46)
        c.texto((180, 600), "inclínate lento, frena con los muslos", 30)
    else:
        c.texto((180, 600), "de rodillas, tobillos sujetos", 30)


@ej
def hip_flexor_stretch(c, i):
    c.suelo()
    c.rect(400, 0, 520, 18, radius=8)
    rod = (460, 40)
    hip = (470, 176) if i == 0 else (530, 164)
    tor = 90 if i == 0 else 94
    near = (ang(hip, rod), 180, -90)
    far = pierna(hip, (720, AY))
    sh = hombro(hip, tor)
    br = {"near": ((sh[0] - 50, sh[1] - 70), (hip[0] + 16, hip[1] + 10)), "far": ((sh[0] - 46, sh[1] - 66), (hip[0] + 20, hip[1] + 14))}
    c.figura(hip, torso=tor, brazos=br, piernas={"near": near, "far": far}, hl={"near_leg"}, mira=0)
    if i == 1:
        c.flecha((hip[0] - 120, hip[1]), (hip[0] - 40, hip[1]))
        c.texto((120, 640), "cadera adelante, aprieta el glúteo de atrás", 30)
    else:
        c.texto((120, 640), "rodilla de atrás sobre un cojín", 30)


@ej
def standing_hip_ext(c, i):
    c.suelo()
    c.mesa(760, 980, 250)
    hip, tor = (580, HY), 84
    br = {"near": brazo_a(hip, tor, (790, 260)), "far": brazo_a(hip, tor, (800, 256))}
    near = pierna(hip, (586, AY)) if i == 0 else (-118, -118, -40)
    c.figura(hip, torso=tor, brazos=br, piernas={"near": near, "far": pierna(hip, (590, AY))}, hl={"near_leg"}, mira=0)
    if i == 1:
        c.arco(hip, 300, 252, 222)
        c.texto((120, 640), "pierna atrás, rodilla estirada", 32)
    else:
        c.texto((120, 640), "de pie, apoyado en un mesón", 32)


@ej
def calf_stretch(c, i):
    c.suelo()
    c.pared(880)
    hip, tor = ((600, HY - 26), 78) if i == 0 else ((660, HY - 44), 70)
    br = {"near": brazo_a(hip, tor, (872, 470)), "far": brazo_a(hip, tor, (872, 450))}
    near = pierna(hip, (400, AY), ft=-6)
    far = pierna(hip, (740, AY))
    c.figura(hip, torso=tor, brazos=br, piernas={"near": near, "far": far}, hl={"near_leg"}, mira=0)
    if i == 1:
        c.flecha((hip[0] - 110, hip[1] + 30), (hip[0] - 30, hip[1] + 30))
        c.texto((120, 640), "cadera a la pared, talón de atrás abajo", 30)
    else:
        c.texto((120, 640), "pierna de atrás estirada", 30)


@ej
def calf_raise(c, i):
    c.suelo()
    c.escalon(520, 820, 90)
    c.line([(780, 90), (780, 360)], w=12)
    c.line([(690, 360), (800, 360)], w=12)
    toe = (566, 96)
    fa = 30 if i == 0 else -60
    ank = pol(toe, fa + 180, BASE["ft"])
    hip = (ank[0] + 4, ank[1] + 266)
    br = {"near": brazo_a(hip, 90, (720, 362)), "far": brazo_a(hip, 90, (730, 360))}
    p = {"near": pierna(hip, ank, ft=fa), "far": pierna(hip, (ank[0] - 6, ank[1]), ft=fa)}
    c.figura(hip, torso=90, brazos=br, piernas=p, hl={"near_leg"}, mira=0)
    if i == 1:
        c.flecha((380, 380), (380, 470))
        c.texto((120, 640), "sube en punta de pies", 32)
    else:
        c.texto((120, 640), "talones bajo el borde del escalón", 30)


@ej
def row_band(c, i):
    c.suelo()
    c.pared(900)
    hip, tor = (520, HY), 90
    sh = hombro(hip, tor)
    if i == 0:
        br = {"near": brazo_a(hip, tor, (790, sh[1] - 20)), "far": brazo_a(hip, tor, (796, sh[1] - 16))}
    else:
        br = {"near": ((sh[0] - 70, sh[1] - 56), (sh[0] + 20, sh[1] - 40)), "far": ((sh[0] - 64, sh[1] - 52), (sh[0] + 26, sh[1] - 36))}
    J = c.figura(hip, torso=tor, brazos=br, piernas=PARADO, hl={"near_arm"}, mira=0)
    c.banda(J["near_hand"], (900, sh[1] - 20))
    if i == 1:
        c.flecha((sh[0] + 200, sh[1] - 120), (sh[0] + 90, sh[1] - 120))
        c.texto((120, 640), "escápulas atrás, codos atrás", 32)
    else:
        c.texto((120, 640), "brazos estirados, banda a la altura del pecho", 28)


@ej
def knee_ext(c, i):
    c.suelo()
    near = (-2, -90, 0) if i == 0 else (-2, -4, 80)
    J = sentado(c, piernas={"near": near, "far": (-2, -88, 0)}, brazos={"near": (-80, -60), "far": (-82, -62)},
                hl={"near_leg"})
    c.balon(J["near_ankle"], 20)
    if i == 1:
        c.arco(J["near_knee"], 140, -80, -14)
        c.texto((620, 520), "estira la rodilla, baja en 3 s", 30)
    else:
        c.texto((620, 520), "sentado, tobillera en el tobillo", 30)


@ej
def leg_press(c, i):
    c.suelo()
    hip = (430, 170)
    tor = 128
    c.line([pol(hip, tor, -10), pol(hip, tor, 220)], col=C_PROP, w=34)
    c.line([(330, 140), (470, 140)], col=C_PROP, w=20)
    c.line([(400, 140), (400, 0)], w=14)
    ank = (560, 312) if i == 0 else (650, 300)
    dirp = ang(hip, ank)
    c.line([(ank[0] + 40, ank[1] + 10), (980, 520)], w=12)
    c.line([(ank[0] + 30, ank[1] - 30), (980, 480)], w=12)
    toe = pol(ank, dirp + 90, BASE["ft"])
    c.line([pol(ank, dirp + 90, -40), pol(ank, dirp + 90, 70)], col=C_PROP, w=22)
    sh = hombro(hip, tor)
    br = {"near": ((sh[0] + 50, sh[1] - 70), (hip[0] + 40, hip[1] - 20)), "far": ((sh[0] + 54, sh[1] - 66), (hip[0] + 44, hip[1] - 16))}
    p = {"near": pierna(hip, ank, ft=dirp + 90, s=1), "far": pierna(hip, (ank[0] - 4, ank[1] + 4), ft=dirp + 90, s=1)}
    del toe
    c.figura(hip, torso=tor, brazos=br, piernas=p, hl={"near_leg", "far_leg"}, mira=tor - 90)
    if i == 1:
        c.flecha((560, 440), (660, 430))
        c.texto((560, 640), "empuja con todo el pie", 32)
    else:
        c.texto((560, 640), "rodillas a 90°, espalda apoyada", 30)


@ej
def wrist_ext_ecc(c, i):
    c.suelo()
    J = _antebrazo_muslo(c, 40 if i == 0 else -50)
    if i == 1:
        c.arco(J["near_wrist"], 110, 40, -50)
        c.texto((620, 560), "baja lento en 3–4 s", 32)
    else:
        c.texto((620, 560), "palma abajo, muñeca fuera de la rodilla", 28)


@ej
def wrist_flex(c, i):
    c.suelo()
    J = _antebrazo_muslo(c, -50 if i == 0 else 40)
    if i == 1:
        c.arco(J["near_wrist"], 110, -50, 40)
        c.texto((620, 560), "sube doblando la muñeca", 32)
    else:
        c.texto((620, 560), "palma arriba, muñeca fuera de la rodilla", 28)


def _antebrazo_muslo(c, mano):
    e, w = (560, 186), (676, 182)
    J = sentado(c, brazos={"near": (e, w), "far": (-80, -40)}, hl={"near_arm"}, manos={"near": mano})
    mancuerna(c, J["near_hand"], 90 + mano)
    return J


@ej
def ankle_rom(c, i):
    c.suelo()
    ft = 100 if i == 0 else 20
    J = sentado(c, piernas={"near": (-4, -4, ft), "far": (-2, -88, 0)}, hl={"near_leg"})
    if i == 1:
        c.arco(J["near_ankle"], 80, 100, 20)
        c.texto((560, 560), "punta abajo y luego círculos", 30)
    else:
        c.texto((560, 560), "pie en el aire, punta hacia ti", 30)


@ej
def bike(c, i):
    c.suelo()
    centro = (620, 120)
    c.circ((760, 130), 70, fill=(241, 245, 249), outline=C_PROP, width=8)
    c.line([(520, 300), centro], w=16)
    c.line([centro, (760, 130), (760, 360)], w=16)
    c.line([(740, 370), (800, 370)], w=16)
    c.line([(440, 0), (640, 0)], w=14)
    c.line([(500, 0), centro], w=14)
    c.rect(470, 300, 570, 318, radius=8)
    hip = (520, 330)
    tor = 66
    pn = pol(centro, 90 if i == 0 else -40, 58)
    pf = pol(centro, -90 if i == 0 else 140, 58)
    c.line([centro, pf], col=(120, 130, 140), w=8)
    br = {"near": brazo_a(hip, tor, (770, 372)), "far": brazo_a(hip, tor, (776, 370))}
    c.figura(hip, torso=tor, brazos=br,
             piernas={"near": pierna(hip, pol(pn, 180, 8), ft=0), "far": pierna(hip, pol(pf, 180, 8), ft=0)},
             hl={"near_leg", "far_leg"}, mira=-10)
    c.line([centro, pn], col=(120, 130, 140), w=8)
    if i == 1:
        c.arco(centro, 110, 60, -60)
        c.texto((120, 640), "pedalea suave, sube la resistencia de a poco", 28)
    else:
        c.texto((120, 640), "rodilla casi estirada con el pedal abajo", 28)


@ej
def hop_progression(c, i):
    c.suelo()
    if i == 0:
        hip, tor = (540, 206), 66
        br = {"near": (-120, -110), "far": (-116, -106)}
        p = {"near": pierna(hip, (590, AY)), "far": pierna(hip, (580, AY))}
    else:
        hip, tor = (570, HY + 70), 88
        br = {"near": (40, 50), "far": (44, 54)}
        p = {"near": pierna(hip, (576, AY + 74), ft=-50), "far": pierna(hip, (568, AY + 70), ft=-50)}
    c.figura(hip, torso=tor, brazos=br, piernas=p, hl={"near_leg", "far_leg"}, mira=0)
    if i == 1:
        c.flecha((780, 240), (780, 400))
        c.texto((120, 640), "salta y aterriza suave", 32)
    else:
        c.texto((120, 640), "aterriza con rodillas y caderas dobladas", 30)


def _carrera(c, i, lean, zancada, alto):
    c.suelo()
    hip = (560, HY - 10 + alto * i)
    if i == 0:
        p = {"near": pierna(hip, (560 + zancada, AY + 70), ft=0), "far": pierna(hip, (560 - zancada, AY + 4), ft=-30)}
        b = {"near": (-120, -40), "far": (-50, 40)}
    else:
        p = {"far": pierna(hip, (560 + zancada, AY + 70), ft=0), "near": pierna(hip, (560 - zancada, AY + 4), ft=-30)}
        b = {"far": (-120, -40), "near": (-50, 40)}
    c.figura(hip, torso=90 - lean, brazos=b, piernas=p, hl={"near_leg"}, mira=0)


@ej
def running_prog(c, i):
    _carrera(c, i, 8, 110, 10)
    c.texto((120, 640), "1 min trote · 1 min caminata" if i == 0 else "sube el trote si no hay dolor", 30)


@ej
def sprint_prog(c, i):
    _carrera(c, i, 18, 150, 16)
    c.texto((120, 640), "60 % de tu velocidad" if i == 0 else "sube a 80, 90 y 100 %", 32)


@ej
def agility(c, i):
    c.suelo()
    cono(c, 220); cono(c, 900)
    x = 460 if i == 0 else 660
    J = c.frontal((x, HY - 30), brazos={"izq": (-30, -10), "der": (-30, -10)},
                  piernas={"izq": (-22, 4), "der": (-22, 4)} if i == 0 else {"izq": (-6, 0), "der": (-6, 0)},
                  hl={"izq_leg", "der_leg"})
    del J
    c.flecha((x + 120, 420), (x + 240, 420)) if i == 0 else c.flecha((x - 240, 420), (x - 120, 420))
    c.texto((120, 640), "desplazamiento lateral entre conos", 30)


# ───────────────────────── DE FRENTE ─────────────────────────
@ej
def er_band(c, i):
    c.suelo()
    w = (544, 334) if i == 0 else (376, 344)
    c.frontal((560, HY), brazos={"izq": ((478, 352), w), "der": (10, 0)}, hl={"izq_arm"})
    c.toalla((500, 372), 16)
    c.banda(w, (960, 344))
    c.rect(960, 320, 990, 370, radius=4)
    if i == 1:
        c.arco((478, 352), 120, 30, 160)
        c.texto((640, 560), "gira el antebrazo hacia afuera", 30)
    else:
        c.texto((640, 560), "codo a 90°, pegado al cuerpo", 30)


@ej
def ir_band(c, i):
    c.suelo()
    w = (376, 344) if i == 0 else (544, 334)
    c.frontal((560, HY), brazos={"izq": ((478, 352), w), "der": (10, 0)}, hl={"izq_arm"})
    c.banda(w, (130, 344))
    c.rect(100, 320, 130, 370, radius=4)
    if i == 1:
        c.arco((478, 352), 120, 160, 30)
        c.texto((640, 560), "lleva la mano al abdomen", 30)
    else:
        c.texto((640, 560), "codo a 90°, banda hacia afuera", 30)


@ej
def scaption(c, i):
    c.suelo()
    a = (-8, 0) if i == 0 else (-80, 0)
    J = c.frontal((560, HY), brazos={"izq": a, "der": a}, hl={"izq_arm", "der_arm"})
    mancuerna(c, J["izq_wrist"], 90)
    mancuerna(c, J["der_wrist"], 90)
    if i == 1:
        c.arco((560, 440), 230, 230, 175)
        c.texto((640, 640), "sube en V hasta el hombro", 30)
    else:
        c.texto((640, 640), "pulgares hacia adelante", 30)


@ej
def overhead_press(c, i):
    c.suelo()
    a = (-84, -178) if i == 0 else (-168, -172)
    J = c.frontal((560, HY), brazos={"izq": a, "der": a}, hl={"izq_arm", "der_arm"})
    mancuerna(c, J["izq_wrist"], 0)
    mancuerna(c, J["der_wrist"], 0)
    if i == 1:
        c.flecha((820, 460), (820, 600))
        c.texto((120, 640), "empuja hacia arriba sin bloquear", 30)
    else:
        c.texto((120, 640), "mancuernas a la altura de los hombros", 30)


@ej
def shrug(c, i):
    c.suelo()
    J = c.frontal((560, HY), brazos={"izq": (-6, 0), "der": (-6, 0)}, hl={"torso"}, elev=0 if i == 0 else 30)
    mancuerna(c, J["izq_wrist"], 90)
    mancuerna(c, J["der_wrist"], 90)
    if i == 1:
        c.flecha((760, 400), (760, 480))
        c.texto((120, 640), "hombros hacia las orejas", 32)
    else:
        c.texto((120, 640), "brazos a los lados", 32)


@ej
def upper_trap_stretch(c, i):
    c.suelo()
    c.rect(420, 120, 700, 146, radius=6)
    for x in (440, 680):
        c.line([(x, 120), (x, 0)], w=12)
    for x in (520, 600):
        c.seg((x, 150), (x, AY + 10), C_NEAR, 32)
    cab = 0 if i == 0 else 26
    if i == 0:
        izq = ((464, 236), (500, 160))
    else:
        izq = ((420, 400), (516, 438))
    J = c.frontal((560, 160), brazos={"izq": izq, "der": ((656, 230), (690, 150))}, sin_piernas=True,
                  hl={"der_arm"}, cabeza_ang=cab)
    del J
    if i == 1:
        c.arco((560, 330), 150, 80, 110)
        c.texto((760, 460), "inclina la cabeza,", 30)
        c.texto((760, 416), "respira lento", 30)
    else:
        c.texto((760, 460), "sentado derecho,", 30)
        c.texto((760, 416), "mano en la silla", 30)


@ej
def standing_hip_abd(c, i):
    c.suelo()
    c.mesa(140, 330, 240)
    pi = {"izq": (-4, 0), "der": (-4, 0) if i == 0 else (-26, 0)}
    c.frontal((560, HY), brazos={"izq": ((440, 330), (330, 250)), "der": (-10, 0)}, piernas=pi, hl={"der_leg"})
    if i == 1:
        c.arco((594, HY), 250, -78, -54)
        c.texto((640, 600), "pierna al lado, tronco quieto", 30)
    else:
        c.texto((640, 600), "de pie, apoyado", 30)


@ej
def adductor_band(c, i):
    c.suelo()
    c.mesa(140, 330, 240)
    pi = {"izq": (-4, 0), "der": (-22, 0) if i == 0 else (8, 0)}
    J = c.frontal((560, HY), brazos={"izq": ((440, 330), (330, 250)), "der": (-10, 0)}, piernas=pi, hl={"der_leg"})
    c.banda(J["der_ankle"], (980, 40))
    c.rect(970, 0, 1000, 80, radius=4)
    if i == 1:
        c.flecha((780, 120), (660, 120))
        c.texto((640, 600), "cruza la pierna por delante", 30)
    else:
        c.texto((640, 600), "banda en el tobillo", 30)
