import { expect, test, type Page } from "@playwright/test";
import { atleta, montarGo } from "./go-fake";

// Pruebas de la app Sakros Go (/go). Supabase y las APIs se simulan en
// go-fake.ts: se prueba la app completa (entrar, entrenar, guardar, Coach,
// errores) sin tocar datos reales.

/** Fecha de hoy (AAAA-MM-DD) en Chile, como la ve la app. */
function fechaChile() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
}

function vigilarErrores(page: Page) {
  const errores: string[] = [];
  page.on("pageerror", (e) => errores.push(e.message));
  return errores;
}

test.describe("Sakros Go", () => {
  test("sin sesión muestra el ingreso y envía el enlace al correo", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { sinSesion: true });
    await page.goto("/go");
    const correo = page.locator("#login-email");
    await expect(correo).toBeVisible();
    await correo.fill("ana@ejemplo.cl");
    await page.locator("main button").filter({ hasText: /Empezar|enlace|Entrar|Enviar/i }).first().click();
    await expect.poll(() => fake.logins).toContain("ana@ejemplo.cl");
    expect(errores).toEqual([]);
  });

  test("cliente: entrena una sesión completa y queda guardada", async ({ page }) => {
    test.setTimeout(120_000);
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "global" })] });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.getByRole("button", { name: "Empezar" }).click();
    await page.getByRole("button", { name: "Saltar" }).click(); // pregunta de cómo llega hoy
    const hecho = page.getByRole("button", { name: /Hecho, siguiente/ });
    for (let i = 0; i < 20 && (await hecho.count()); i++) await hecho.click();
    await expect(page.getByRole("heading", { name: "¡Bien hecho!" })).toBeVisible();
    await page.getByRole("button", { name: "Guardar y terminar" }).click();
    await expect.poll(() => fake.escrituras.some((e) => e.path === "a/u1/sesiones")).toBe(true);
    const registros = fake.escrituras.filter((e) => e.path === "a/u1/registro");
    expect(registros.length).toBeGreaterThan(5);
    expect(registros.every((e) => e.data.hecho === true && e.data.semana === 1)).toBe(true);
    expect(errores).toEqual([]);
    expect(fake.errores).toEqual([]);
  });

  const programas: [string, Record<string, unknown>][] = [
    ["Rendimiento", { programa: "rend" }],
    ["Rendimiento vóley", { programa: "rend", deporte: "voley" }],
    ["Activo", { programa: "global" }],
    ["Core", { programa: "core", condicion: "hernia" }],
    ["Fundamentos", { programa: "base", nivel: 2 }],
  ];
  for (const [nombre, datos] of programas) {
    test(`${nombre}: la sesión de hoy se abre con todos sus ejercicios`, async ({ page }) => {
      const errores = vigilarErrores(page);
      const fake = await montarGo(page, { docs: [atleta("u1", datos)] });
      await page.goto("/go");
      await page.getByRole("tab", { name: "Hoy" }).click();
      await page.getByRole("button", { name: "Ver la sesión completa" }).click();
      const tarjetas = page.locator("article.ex");
      await expect(tarjetas.first()).toBeVisible();
      expect(await tarjetas.count()).toBeGreaterThan(3);
      // Cada ejercicio muestra cómo se hace: video, animación o fotos.
      const sinMedia = await page.locator("article.ex.nomedia h3, article.ex.nomedia .exn").allTextContents();
      expect.soft(sinMedia, "ejercicios sin video, animación ni foto").toEqual([]);
      expect(errores).toEqual([]);
      expect(fake.errores).toEqual([]);
    });
  }

  test("Prep: elegir la zona del día abre la preparación", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "prep" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.locator("main button.bigopt").first().click();
    await page.getByRole("button", { name: "Saltar" }).click();
    await expect(page.getByRole("button", { name: /Hecho, siguiente/ })).toBeVisible();
    await expect(page.locator(".media").first()).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("las animaciones de la lista existen en la biblioteca del maniquí", async ({ page }) => {
    await montarGo(page, { docs: [atleta("u1", { programa: "core", condicion: "hernia" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.getByRole("button", { name: "Ver la sesión completa" }).click();
    await page.evaluate(() => (window as unknown as { cargaManiqui: () => Promise<unknown> }).cargaManiqui());
    const faltan = await page.evaluate(() => {
      const w = window as unknown as { ANIM?: Set<string>; MQ_EJ: Record<string, unknown> };
      // ANIM es una constante global de la app (no está en window): se lee por nombre.
      const anim = (0, eval)("ANIM") as Set<string>;
      return [...anim].filter((id) => !w.MQ_EJ[id]);
    });
    expect(faltan).toEqual([]);
  });

  test("Coach IA responde y no expone errores", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Coach" }).click();
    await page.locator("#chat-in").fill("¿Subo el peso la próxima semana?");
    await page.getByRole("button", { name: "Enviar" }).click();
    await expect(page.getByText("Mañana sube 2,5 kg en la sentadilla.")).toBeVisible();
    expect(fake.coachLlamadas.length).toBe(1);
    await expect.poll(() => fake.escrituras.filter((e) => e.path === "a/u1/chat").length).toBeGreaterThanOrEqual(2);
    expect(errores).toEqual([]);
  });

  test("los tests no incluyen agilidad, velocidad, resistencia de campo ni squeeze", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { quien: { rol: "coach", atleta: null, email: "coach@sakros.cl" }, docs: [atleta("u2", { programa: "rend", nombre: "Beto" })] });
    await page.goto("/go");
    await page.locator("#atleta-sel").selectOption("u2");
    await page.getByRole("tab", { name: "Tests" }).click();
    await expect(page.getByText("Tests de campo").first()).toBeVisible();
    const txt = await page.locator("main").innerText();
    expect(txt).toContain("Salto vertical CMJ");
    // La evaluación de movilidad y control va justo después del encabezado de los tests.
    const tit = await page.locator("main section h2").allTextContents();
    expect(tit.slice(0, 2)).toEqual(["Tests · Beto", "Evaluación de movilidad y control"]);
    // «Tu progreso» va al final, justo antes de «Cómo medirlos».
    expect(tit.indexOf("Tu progreso")).toBe(tit.indexOf("Cómo medirlos") - 1);
    expect(txt).not.toMatch(/Sprint 10|Sprint 20|Agilidad|2,4 km|FC de recuperación|Squeeze/i);
    expect(errores).toEqual([]);
  });

  test("entrenador: el panel Equipo muestra quién entrenó y quién no", async ({ page }) => {
    const errores = vigilarErrores(page);
    const ahora = Date.now(), dia = 86400000;
    const reg = (a: string, id: string, semana: number, d: string, ej: string, t: number) => ({ path: `a/${a}/registro`, id, data: { ej, dia: d, semana, hecho: true, t } });
    await montarGo(page, {
      quien: { rol: "coach", atleta: null, email: "coach@sakros.cl" },
      docs: [
        atleta("u1", { programa: "rend", nombre: "Ana", frecuencia: 3 }),
        atleta("u2", { programa: "rend", nombre: "Beto", frecuencia: 3 }),
        atleta("u3", { programa: "base", nombre: "Caro", frecuencia: 2, onb: ahora - 2 * dia }),
        reg("u1", "2A-cargada", 2, "A", "cargada", ahora - 3600000),
        reg("u1", "1A-cargada", 1, "A", "cargada", ahora - 4 * dia),
        reg("u2", "1A-cargada", 1, "A", "cargada", ahora - 8 * dia),
        reg("u2", "1B-pushpress", 1, "B", "pushpress", ahora - 7 * dia),
        { path: "a/u1/sesiones", id: "2A", data: { semana: 2, dia: "A", fecha: "16/11", min: "85", rpe: "8", nota: "Cargado en piernas por el tiempo total", t: ahora - 3600000 } },
        { path: "a/u2/sesiones", id: "1B", data: { semana: 1, dia: "B", rpe: "", nota: "", t: ahora - 7 * dia } },
      ],
    });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Equipo" }).click();
    const filas = page.locator(".eqrow");
    await expect(filas).toHaveCount(3);
    // Primero quien lleva más días sin entrenar.
    await expect(filas.nth(0)).toContainText("Beto");
    await expect(filas.nth(0)).toHaveClass(/rojo/);
    await expect(filas.nth(0)).toContainText("Semana 1 · 2 de 3");
    await expect(filas.nth(0)).toContainText("hace 7 días");
    await expect(page.getByRole("button", { name: /^Caro/ })).toContainText("Nunca ha marcado un ejercicio");
    // Quien creó su cuenta hace menos de 7 días aparece marcado como nuevo.
    await expect(page.getByRole("button", { name: /^Caro \(nuevo\):/ })).toContainText("(nuevo)");
    await expect(page.getByText("1 atleta nuevo")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Beto:/ })).not.toContainText("(nuevo)");
    await expect(page.getByRole("group", { name: "Semana" })).toHaveCount(0);
    // Comentarios de las sesiones: solo las que tienen RPE o comentario.
    const fb = page.locator(".fbitem");
    await expect(fb).toHaveCount(1);
    await expect(fb).toContainText("Ana");
    await expect(fb).toContainText("Semana 2 · Día A · 16/11 · 85 min");
    await expect(fb).toContainText("RPE 8");
    await expect(fb).toContainText("Cargado en piernas por el tiempo total");
    const ana = page.getByRole("button", { name: /^Ana:/ });
    await expect(ana).toHaveClass(/ ok/);
    await expect(ana).toContainText("Semana 2 · 1 de 3");
    await expect(ana).toContainText("(hoy)");
    await ana.click();
    await expect(page.getByRole("tab", { name: "Progreso" })).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#atleta-sel")).toHaveValue("u1");
    expect(errores).toEqual([]);
  });

  test("entrenador: ve a sus atletas y cambia entre ellos", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, {
      quien: { rol: "coach", atleta: null, email: "coach@sakros.cl" },
      docs: [atleta("u1", { programa: "global", nombre: "Ana" }), atleta("u2", { programa: "rend", nombre: "Beto" })],
    });
    await page.goto("/go");
    const sel = page.locator("#atleta-sel");
    await expect(sel.locator("option")).toHaveText(["Mi perfil", "Ana", "Beto"]);
    await sel.selectOption("u2");
    await page.getByRole("tab", { name: "Sesión" }).click();
    await expect(page.locator("article.ex").first()).toBeVisible();
    await expect(page.getByText("Rendimiento", { exact: false }).first()).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("entrenador: en Prep, la pestaña Sesión muestra los ejercicios de cada zona con su video", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, {
      quien: { rol: "coach", atleta: null, email: "coach@sakros.cl" },
      docs: [atleta("u1", { programa: "prep", nombre: "Ana", sexo: "M", edad: 30, sesiones: 3 })],
    });
    await page.goto("/go");
    await page.locator("#atleta-sel").selectOption("u1");
    await page.getByRole("tab", { name: "Sesión" }).click();
    const zonas = page.locator("details.prepvid");
    await expect(zonas).toHaveCount(4);
    await zonas.first().locator("> summary").click();
    const tarjetas = zonas.first().locator("article.ex");
    // Prep de 25 min: rodillo, movilidad, 3 correctivos, pilar y activación
    await expect(tarjetas).toHaveCount(7);
    await expect(tarjetas.first().locator("video, img").first()).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("Rendimiento: la pared va como ejercicio aparte antes de la velocidad multidireccional, y todos los ejercicios dicen qué haces", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    const r = await page.evaluate(() => {
      const rows = (0, eval)("rows") as (d: string, s: number) => { id: string }[];
      const pres = (0, eval)("pres") as (s: number, d: string, it: unknown) => string;
      const EX = (0, eval)("EX") as Record<string, unknown>, ALT = (0, eval)("ALT") as Record<string, unknown>, QH = (0, eval)("QH") as Record<string, string>;
      const a = rows("A", 1), b = rows("B", 1);
      const ia = a.findIndex((x) => x.id === "mdcut"), ib = b.findIndex((x) => x.id === "mdcross");
      return {
        antesA: a[ia - 1]?.id, antesB: b[ib - 1]?.id,
        dinamico: pres(1, "A", a[ia]), pared: pres(1, "A", a[ia - 1]),
        sinQH: [...Object.keys(EX), ...Object.keys(ALT)].filter((i) => !QH[i]),
      };
    });
    expect(r.antesA).toBe("mdpcorte");
    expect(r.antesB).toBe("mdpcruce");
    expect(r.dinamico).not.toContain("pared");
    expect(r.pared).toContain("switches");
    expect(r.sinQH).toEqual([]);
    expect(errores).toEqual([]);
  });

  test("las series de la activación y la evaluación muestran solo lo del sexo del perfil", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", sexo: "M" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    const r = await page.evaluate(() => {
      const pasosEj = (0, eval)("pasosEj") as (id: string, s: number) => string[];
      const porSexo = (0, eval)("porSexo") as (t: string) => string;
      return { act: pasosEj("actB", 1).join(" "), tspu: porSexo("Boca abajo. Hombres: pulgares a la altura de la frente. Mujeres: pulgares a la altura del mentón.") };
    });
    expect(r.act).toContain("Series: 2 de cada ejercicio");
    expect(r.act).not.toMatch(/hombres|mujeres/i);
    expect(r.tspu).toBe("Boca abajo. Pulgares a la altura del mentón.");
    expect(errores).toEqual([]);
  });

  test("entrenador: el perfil ofrece Prep y no lo pierde al guardar", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, {
      quien: { rol: "coach", atleta: null, email: "coach@sakros.cl" },
      docs: [atleta("u1", { programa: "prep", nombre: "Ana", sexo: "M", edad: 30, sesiones: 3 })],
    });
    await page.goto("/go");
    await page.locator("#atleta-sel").selectOption("u1");
    await page.getByRole("button", { name: "Perfil", exact: true }).click();
    await expect(page.locator("#pf-prog")).toHaveValue("prep");
    await expect(page.locator("#pf-prog option[value=prep]")).toHaveCount(1);
    expect(errores).toEqual([]);
  });

  test("«Cómo se hace» muestra solo la etapa de la semana, sin mezclar semanas", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "base", nivel: 2 })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.getByRole("button", { name: "Ver la sesión completa" }).click();
    const prep = page.locator("article.ex").first();
    await prep.getByText("Cómo se hace").first().click();
    const pasos = prep.locator("details ol").first();
    await expect(pasos).toContainText("Respiración diafragmática");
    await expect(pasos).not.toContainText("Lewit");
    await expect(pasos).not.toContainText(/semanas? \d/i);
    // Ningún ejercicio con etapas nombra semanas dentro de sus pasos o su clave, y cada etapa trae pasos.
    const malos = await page.evaluate(() => {
      const w = window as unknown as { pasosEj: (id: string, s: number) => string[]; claveEj: (id: string, s: number) => string | null };
      // EX es una constante global de la app (no está en window): se lee por nombre.
      const EX = (0, eval)("EX") as Record<string, { pasosW?: unknown[] }>;
      const out: string[] = [];
      for (const id of Object.keys(EX).filter((k) => EX[k].pasosW))
        for (let s = 1; s <= 8; s++) {
          const ps = w.pasosEj(id, s);
          if (!ps.length || [...ps, w.claveEj(id, s) || ""].some((x) => /semanas? \d|desde la semana/i.test(x))) out.push(`${id} s${s}`);
        }
      // Los que no tienen etapas tampoco deben mezclar semanas en su texto.
      for (const id of Object.keys(EX).filter((k) => !EX[k].pasosW)) {
        const x = EX[id] as { pasos?: string[] };
        if ((x.pasos || []).some((p) => /según la semana|semanas? \d/i.test(p))) out.push(id);
      }
      return out;
    });
    expect(malos).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { pasosEj: (id: string, s: number) => string[] }).pasosEj("xprep", 3)[0])).toMatch(/^Ejercicio de Lewit/);
    expect(errores).toEqual([]);
  });

  test("un error inesperado de la app queda registrado", async ({ page }) => {
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "global" })] });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    await page.evaluate(() => {
      setTimeout(() => {
        throw new Error("Error de prueba");
      });
      setTimeout(() => {
        throw new Error("Error de prueba");
      });
      Promise.reject(new Error("Promesa de prueba"));
    });
    await expect.poll(() => fake.errores.map((e) => e.mensaje)).toEqual(
      expect.arrayContaining(["Error de prueba", "Promesa de prueba"]),
    );
    // El mismo error no se envía dos veces.
    expect(fake.errores.filter((e) => e.mensaje === "Error de prueba").length).toBe(1);
    expect(fake.errores.every((e) => e.version && e.url)).toBe(true);
  });

  test("si el servidor rechaza un guardado, queda en cola y se avisa", async ({ page }) => {
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "global" })], falloAlGuardar: true });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.getByRole("button", { name: "Empezar" }).click();
    await page.getByRole("button", { name: "Saltar" }).click();
    await page.getByRole("button", { name: /Hecho, siguiente/ }).click();
    await expect(page.locator("#sync")).toContainText("por enviar");
    await expect.poll(() => fake.errores.some((e) => e.tipo === "sincronizacion")).toBe(true);
    const cola = await page.evaluate(() => JSON.parse(localStorage.getItem("go-outbox") || "[]"));
    expect(cola.length).toBeGreaterThan(0);
  });

  test("si el servidor no responde, abre con la copia guardada en el teléfono", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    await expect.poll(() => page.evaluate(() => !!localStorage.getItem("go-cache"))).toBe(true);
    await page.route("**/api/go/config", (r) => r.fulfill({ status: 503, json: { error: "caído" } }));
    await page.reload();
    await expect(page.locator("#sync")).toContainText("Sin conexión");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await expect(page.getByRole("button", { name: "Empezar" })).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("cada prueba de movilidad y control muestra su video de ejemplo", async ({ page, request }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Tests" }).click();
    await page.getByRole("button", { name: /Hacer mi evaluación/ }).first().click();
    const ejemplos = page.locator(".fmsejv");
    await expect(ejemplos).toHaveCount(7);
    const fuentes = await page.locator(".fmsejv video").evaluateAll((vs) => vs.map((v) => v.getAttribute("src") || ""));
    for (const src of fuentes) {
      expect((await request.get(src)).status(), src).toBe(200);
      expect((await request.get(src.replace(".mp4", ".jpg"))).status()).toBe(200);
    }
    await page.locator("details:has(.fmsejv) > summary").first().click();
    await expect(ejemplos.first().locator("video")).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("en Tests, la evaluación de movimiento va primero y el resto queda en complementarios plegados", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" }), { path: "a/u1/sesiones", id: "1A", data: { semana: 1, dia: "A", fecha: "01/11" } }] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await expect(page.getByRole("heading", { name: "Haz tu evaluación de movimiento" })).toBeVisible();
    await page.getByRole("tab", { name: "Tests" }).click();
    const comp = page.locator("#tests-comp");
    await expect(comp).not.toHaveAttribute("open", "");
    await expect(page.getByRole("heading", { name: "Tests de campo" })).toBeHidden();
    const yFms = (await page.getByRole("button", { name: /Hacer mi evaluación/ }).boundingBox())!.y;
    expect(yFms).toBeLessThan((await comp.boundingBox())!.y);
    await page.locator("#tests-comp > summary").click();
    await expect(page.getByRole("heading", { name: "Tests de campo" })).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("un cliente parte en Hoy y ve cuántas pruebas de la evaluación le faltan", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fms = { r: { ds: { rev: { u: 2 } }, hs: { rev: { d: 2, i: 2 } }, il: { rev: { d: 3, i: 2 } } } };
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" }), { path: "a/u1/tests", id: "fms", data: fms }] });
    await page.goto("/go");
    await expect(page.getByRole("tab", { name: "Hoy" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Termina tu evaluación de movimiento" })).toBeVisible();
    await expect(page.getByText("3 de 7 pruebas")).toBeVisible();
    // Lo primero que ve es su sesión de hoy; la evaluación queda debajo.
    const orden = await page.evaluate(() => [...document.querySelectorAll("main h2")].map((x) => x.textContent || ""));
    const iSes = orden.findIndex((t) => /Hoy toca/.test(t)), iEval = orden.findIndex((t) => /evaluación de movimiento/.test(t));
    expect(iSes).toBeGreaterThanOrEqual(0);
    expect(iSes).toBeLessThan(iEval);
    await expect(page.getByText("Qué vas a hacer hoy")).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "3");
    await page.getByRole("button", { name: "Seguir mi evaluación" }).click();
    await expect(page.getByText("3 de 7 pruebas").first()).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("subir el video de una prueba saca los cuadros, los sube y pide el análisis", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Tests" }).click();
    await page.getByRole("button", { name: /Hacer mi evaluación/ }).first().click();
    await page.locator("details:has(.fmsejv) > summary").first().click();
    await page.locator("#fv-ds-u").setInputFiles("tests/e2e/fixtures/prueba.webm");
    await page.getByRole("button", { name: "Usar el video completo" }).click();
    await expect.poll(() => fake.subidas.length, { timeout: 30_000 }).toBe(10);
    await expect.poll(() => fake.fms.length, { timeout: 15_000 }).toBe(1);
    await expect(page.getByText("Prueba simulada.")).toBeVisible();
    expect(fake.errores).toEqual([]);
    expect(errores).toEqual([]);
  });

  test("antes de sacar los cuadros la app propone el tramo del ejercicio, sin la preparación, y se puede ajustar", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Tests" }).click();
    await page.getByRole("button", { name: /Hacer mi evaluación/ }).first().click();
    await page.locator("details:has(.fmsejv) > summary").first().click();
    // 20 s: 3 s sin nadie, entra, se acomoda y desde el segundo ~10 hace 3 remos.
    await page.locator("#fv-ds-u").setInputFiles("tests/e2e/fixtures/remo-con-preparacion.webm");
    await expect(page.getByText(/Tramo elegido: de/)).toBeVisible({ timeout: 30_000 });
    const [desde, hasta] = (await page.evaluate("(() => { const c = Object.values(FMSCORTE)[0]; return [c.desde, c.hasta] })()")) as number[];
    console.log("tramo sugerido", desde, hasta);
    expect(desde).toBeGreaterThan(8);
    expect(hasta - desde).toBeGreaterThanOrEqual(2);
    await page.getByRole("button", { name: "Usar este tramo" }).click();
    await expect.poll(() => fake.subidas.length, { timeout: 30_000 }).toBe(10);
    await expect.poll(() => fake.fms.length, { timeout: 15_000 }).toBe(1);
    await expect.poll(() => ((fake.doc("a/u1/tests", "fms") as { r?: { ds?: { tramo?: { u?: number[] } } } } | undefined)?.r?.ds?.tramo?.u?.[0] ?? 0)).toBeGreaterThan(3);
    // Un cuadro de preparación se deja fuera y el nuevo análisis no lo manda.
    await page.locator(".fmsstrip .cuadro").first().click();
    await expect(page.getByText("1 cuadro queda fuera del análisis.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Volver a analizar" }).click();
    await expect.poll(() => fake.fms.length, { timeout: 15_000 }).toBe(2);
    expect((fake.fms[1] as { lados: Record<string, string[]> }).lados.u).toHaveLength(9);
    expect(fake.errores).toEqual([]);
    expect(errores).toEqual([]);
  });

  test("en una prueba con dos lados se sube un solo video y el Coach puntúa cada lado", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Tests" }).click();
    await page.getByRole("button", { name: /Hacer mi evaluación/ }).first().click();
    await page.locator("details:has(.fmsejv) > summary", { hasText: "Paso de valla" }).click();
    await expect(page.locator("#fv-hs-d")).toHaveCount(0);
    await page.locator("#fv-hs-a").setInputFiles("tests/e2e/fixtures/prueba.webm");
    await page.getByRole("button", { name: "Usar el video completo" }).click();
    await expect.poll(() => fake.subidas.length, { timeout: 40_000 }).toBe(20);
    await expect.poll(() => fake.fms.length, { timeout: 15_000 }).toBe(1);
    const body = fake.fms[0] as { test: string; lados: Record<string, string[]>; solo: string[] };
    expect(body.test).toBe("hs");
    expect(Object.keys(body.lados)).toEqual(["a"]);
    expect(body.lados.a).toHaveLength(20);
    expect(body.solo).toEqual(["d", "i"]);
    expect(fake.errores).toEqual([]);
    expect(errores).toEqual([]);
  });

  test("quien elige ir directo al entrenamiento sigue sin evaluación y lo ve en Tests", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend" }), { path: "a/u1/sesiones", id: "1A", data: { semana: 1, dia: "A", fecha: "01/11" } }] });
    await page.goto("/go");
    await page.getByRole("button", { name: "Quiero ir directo al entrenamiento" }).click();
    await expect.poll(() => fake.doc("atletas", "u1")?.fmsNo).toBe(true);
    await expect(page.getByRole("heading", { name: "Haz tu evaluación de movimiento" })).toBeHidden();
    await page.getByRole("tab", { name: "Tests" }).click();
    await expect(page.getByText(/Elegiste ir directo al entrenamiento/)).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("sin evaluación, la primera sesión es genérica y la evaluación se pide después", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Haz tu evaluación de movimiento" })).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test("quien marca señales de alarma al entrar parte con plan suave y se avisa al entrenador", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { onb: null, programa: null, sexo: null })] });
    await page.goto("/go");
    await page.getByRole("button", { name: /Rendir más en mi deporte/ }).click();
    await page.getByRole("button", { name: /^2 días/ }).click();
    // Equipo: se pregunta para armar las sesiones.
    await expect(page.getByRole("heading", { name: "¿Con qué equipo cuentas?" })).toBeVisible();
    await page.getByRole("button", { name: "En casa" }).click();
    await page.getByRole("button", { name: "Mancuernas" }).click();
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByRole("button", { name: "Rodilla" }).click();
    await expect(page.getByRole("button", { name: "Ver mi plan" })).toBeDisabled();
    await page.getByRole("button", { name: "Menos de 6 semanas" }).click();
    await page.getByRole("group", { name: /Cuánto te duele/ }).getByRole("button", { name: "8", exact: true }).click();
    await page.getByRole("button", { name: "Ver mi plan" }).click();
    await expect(page.getByText(/Partimos con un plan suave/)).toBeVisible();
    await page.locator("#onb-nom").fill("Ana");
    await page.locator("#onb-sexo").selectOption("M");
    await page.locator("#onb-tc").check();
    await page.locator("#onb-salud").check();
    await page.getByRole("button", { name: "Crear mi plan" }).click();
    await expect(page.getByRole("heading", { name: "Antes de cargar, evalúate con un profesional" })).toBeVisible();
    const a = fake.doc("atletas", "u1") as { alerta?: { motivos: string[]; ok: boolean }; nivel?: number; equipo?: { tiene: string[]; polea: boolean } };
    expect(a.equipo).toEqual({ tiene: ["bandas", "mancuernas"], polea: false });
    expect(a.alerta?.motivos).toEqual(["lesión de menos de 6 semanas", "dolor de 8 de 10"]);
    expect(a.nivel).toBe(1);
    // Además del aviso de alarma, llega el de cuenta nueva (prueba gratis).
    await expect.poll(() => fake.avisos.map((x) => x.tipo)).toEqual(["alerta", "nuevo"]);
    expect(fake.avisos[1].detalle).toContain("Programa Rendimiento");
    await page.getByRole("button", { name: "Ya me evaluó un profesional" }).click();
    await expect(page.getByRole("heading", { name: "Antes de cargar, evalúate con un profesional" })).toBeHidden();
    expect(errores).toEqual([]);
  });

  test("Rendimiento: la preparación dura máximo 12 min y su movilidad son 2 correctivos del FMS", async ({ page }) => {
    const errores = vigilarErrores(page);
    const r = { ds: { rev: { u: 1 } }, hs: { rev: { d: 2, i: 2 } }, il: { rev: { d: 3, i: 3 } }, sm: { rev: { d: 3, i: 3 } }, aslr: { rev: { d: 3, i: 3 } }, tspu: { rev: { u: 2 } }, rs: { rev: { d: 2, i: 2 } } };
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 }), { path: "a/u1/tests", id: "fms", data: { r } }] });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect.poll(() => page.evaluate("fmsListo()")).toBe(true); // la evaluación llega después de la ficha
    const ses = (await page.evaluate(`(() => { const out = []; for (let s = 1; s <= 2; s++) for (const d of DIAS()) out.push(rows(d, s).map(i => i.id)); return out; })()`)) as string[][];
    const corr = (ids: string[]) => ids.filter((i) => /^f(ds|hs|il|sm|aslr|tspu|rs)[1-4]$/.test(i));
    for (const ids of ses) {
      expect(ids.some((i) => /^mov/.test(i))).toBe(false);
      expect(corr(ids)[0]).toBe("fds1");
      expect(corr(ids)).toHaveLength(2);
    }
    const prep = (await page.evaluate(`(() => DIAS().map(d => rows(d, 1).filter(i => String(i.b).startsWith('1')).reduce((x, i) => x + tmin(i, 1), 0)))()`)) as number[];
    for (const m of prep) expect(m).toBeLessThanOrEqual(12);
    expect(new Set(ses.flatMap(corr))).toEqual(new Set(["fds1", "frs2", "ftspu2", "fhs2"]));
    expect(errores).toEqual([]);
  });

  test("la preparación dura 12 min en todos los programas y el Prep, 25 min con movilidad, pilar y 3 correctivos", async ({ page }) => {
    const errores = vigilarErrores(page);
    for (const programa of ["base", "global", "rend"]) {
      await montarGo(page, { docs: [atleta("u1", { programa, frecuencia: 3 })] });
      await page.goto("/go");
      await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
      const m = (await page.evaluate(`(() => [1, 5].flatMap(s => DIAS().map(d => rows(d, s).filter(i => String(i.b).startsWith('1')).reduce((x, i) => x + tmin(i, s), 0))))()`)) as number[];
      for (const x of m) expect(x, programa).toBe(12);
    }
    await montarGo(page, { docs: [atleta("u1", { programa: "prep" })] });
    await page.goto("/go");
    await expect(page.getByRole("heading", { name: "¿Qué vas a entrenar hoy?" })).toBeVisible();
    const prep = (await page.evaluate(`(() => Object.keys(ZONA).map(z => { const r = rows(z, 1); return { z, min: r.reduce((x, i) => x + tmin(i, 1), 0), ids: r.map(i => i.id) }; }))()`)) as { z: string; min: number; ids: string[] }[];
    for (const { z, min, ids } of prep) {
      expect(min, z).toBe(25);
      expect(ids).toContain(z === "PS" ? "gcalor" : "movA");
      expect(ids).toContain("pilarA");
      expect(ids.filter((i) => /^f(ds|hs|il|sm|aslr|tspu|rs)[1-4]$/.test(i))).toHaveLength(3);
    }
    // Los correctivos van de menor a mayor complejidad: el paso 1 es el más fácil y el 4, el más difícil.
    const n = (await page.evaluate(`({ rs: [1,2,3,4].map(i => EX['frs' + i].n), sm: [1,2,3,4].map(i => EX['fsm' + i].n), il: [1,2,3,4].map(i => EX['fil' + i].n) })`)) as Record<string, string[]>;
    expect(n.rs[0]).toBe("Bird dog con codo a rodilla");
    expect(n.rs[3]).toBe("Plancha alta con rodilla al codo");
    expect(n.sm[0]).toBe("Apertura de brazo de lado");
    expect(n.sm[3]).toBe("Brazos contra la pared");
    expect(n.il[1]).toBe("Rotación de tronco arrodillado");
    expect(n.il[3]).toBe("Estocada arrodillada con despegue");
    expect(errores).toEqual([]);
  });

  test("la prueba gratis son 3 entrenamientos terminados, en Prep y en el entrenamiento", async ({ page }) => {
    const errores = vigilarErrores(page);
    const acceso = { rol: "cliente", activo: false, terminosV: "2026-11", venta: { activo: false } };
    const ses = (ids: string[]) => ids.map((id) => ({ path: "a/u1/sesiones", id, data: { semana: 1, dia: id.slice(-1), min: "40", t: Date.now() } }));
    // Prep: con 2 terminadas le queda 1; con 3, pide la suscripción.
    await montarGo(page, { docs: [atleta("u1", { programa: "prep" }), ...ses(["p1PI", "p2PS"])], acceso });
    await page.goto("/go");
    await expect(page.getByText(/Tienes 3 entrenamientos gratis \(te queda 1\)/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "¿Qué vas a entrenar hoy?" })).toBeVisible();
    await expect(page.getByText(/Unos 25 minutos de movilidad y preparación/)).toBeVisible();
    await montarGo(page, { docs: [atleta("u1", { programa: "prep" }), ...ses(["p1PI", "p2PS", "p3PC"])], acceso });
    await page.goto("/go");
    await expect(page.getByText("Terminaste tus 3 entrenamientos de prueba")).toBeVisible();
    // Entrenamiento con 2 días: el día A de la semana 2 es el tercero y sigue gratis; el cuarto no.
    await montarGo(page, { docs: [atleta("u1", { programa: "global", frecuencia: 2 }), ...ses(["g1A", "g1B"])], acceso });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect(page.getByText(/Terminaste tus 3 entrenamientos/)).toHaveCount(0);
    await montarGo(page, { docs: [atleta("u1", { programa: "global", frecuencia: 2 }), ...ses(["g1A", "g1B", "g2A"])], acceso });
    await page.goto("/go");
    await expect(page.getByText(/Ya usaste tus 3 entrenamientos gratis/)).toBeVisible();
    // El cuarto entrenamiento queda bloqueado; uno ya terminado se puede volver a abrir.
    expect(await page.evaluate("[bloqueada(2,'B'), bloqueada(3,'A'), bloqueada(1,'A')]")).toEqual([true, true, false]);
    expect(errores).toEqual([]);
  });

  test("con 12 o menos en la evaluación no se propone Fundamentos: se alarga el tejido blando", async ({ page }) => {
    const errores = vigilarErrores(page);
    // 1+2+2+1+2+2+2 = 12 de 21
    const r = { ds: { rev: { u: 1 } }, hs: { rev: { d: 2, i: 2 } }, il: { rev: { d: 2, i: 2 } }, sm: { rev: { d: 1, i: 1 } }, aslr: { rev: { d: 2, i: 2 } }, tspu: { rev: { u: 2 } }, rs: { rev: { d: 2, i: 2 } } };
    for (const programa of ["global", "rend"]) {
      await montarGo(page, { docs: [atleta("u1", { programa, frecuencia: 2 }), { path: "a/u1/tests", id: "fms", data: { r } }] });
      await page.goto("/go");
      await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
      await expect.poll(() => page.evaluate("fmsListo()")).toBe(true);
      await expect(page.getByText(/Fundamentos|empezar por el Entrenamiento/)).toHaveCount(0);
      const prim = (await page.evaluate(`(() => DIAS().map(d => { const t = rows(d, 1).find(i => /^tejido[AB]$/.test(i.id)); return t ? PP(t)[0] : null; }))()`)) as (string | null)[];
      for (const p of prim) expect(p).toMatch(/3 grupos, 45–90 s/);
    }
    expect(errores).toEqual([]);
  });

  test("el plan personal del atleta cambia, suma ejercicios y agrega indicaciones a su sesión", async ({ page }) => {
    const errores = vigilarErrores(page);
    const plan = {
      sust: { pushpress: "klandmine" },
      sustP: { klandmine: Array(8).fill("3×6/lado · RPE 7") },
      extra: { A: [{ id: "copenhague", p: Array(8).fill("2×20 s/lado") }], B: [{ id: "kbirddogc", p: Array(8).fill("3×6/lado · 3 s") }] },
      notas: { sentadilla: "hasta el paralelo" },
    };
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, cargas: { cargada: 75 }, plan })] });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect.poll(() => page.evaluate("!!(atl().plan && atl().plan.extra)")).toBe(true); // espera la ficha del servidor
    const r = (await page.evaluate(`(() => ['A','B'].map(d => rows(d,1).map(i => [i.id, pres(1,d,i)])))()`)) as [string, string][][];
    const de = (dia: [string, string][], id: string) => dia.find((x) => x[0] === id)?.[1];
    expect(de(r[0], "copenhague")).toBe("2×20 s/lado");
    expect(de(r[0], "sentadilla")).toContain("hasta el paralelo");
    expect(de(r[0], "cargada")).toContain("75 kg");
    expect(de(r[1], "pushpress")).toBeUndefined();
    expect(de(r[1], "klandmine")).toBe("3×6/lado · RPE 7");
    expect(de(r[1], "kbirddogc")).toBe("3×6/lado · 3 s");
    expect(r[0][r[0].length - 1][0]).toBe("regen");
    expect(errores).toEqual([]);
  });

  test("Rendimiento: el RPE se lee en la sesión, la semana 2 progresa y la competencia afina las semanas 3 y 4", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, cargas: { cargada: 80 }, plan: { afina: 4 } })] });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect.poll(() => page.evaluate("!!(atl().cargas && atl().plan && atl().plan.afina)")).toBe(true);
    const p = (await page.evaluate(`(() => { const g = (s, d, id) => { const it = rows(d, s).find((i) => i.id === id); return it ? pres(s, d, it) : null };
      return { sen1: g(1,'A','sentadilla'), sen2: g(1+1,'A','sentadilla'), car1: g(1,'A','cargada'), remo1: g(1,'A','kremomanc'), remo2: g(2,'A','kremomanc'),
        dom3: g(3,'B','dominadas'), c4: rows('C', 4).map((i) => i.id), afina: afinaTxt(4, 'C') } })()`)) as Record<string, any>;
    expect(p.sen1).toContain("RPE 7 (quedan 3 en reserva)");
    expect(p.sen2).toContain("RPE 7–8");
    expect(p.sen2).not.toBe(p.sen1);
    expect(p.car1).toContain("80 kg");
    expect(p.remo2).not.toBe(p.remo1);
    expect(p.dom3).toBe("2×7"); // 4×7 con una serie menos (3×7) y otra menos por la competencia
    expect(p.c4).not.toContain("sentadilla");
    expect(p.c4).not.toContain("hipthrust");
    expect(p.c4[p.c4.length - 1]).toBe("regen");
    expect(p.c4).toContain("cargada"); // día previo: clean y reacción, igual que «Compito mañana»
    expect(p.c4).toContain("xreact");
    expect(p.afina).toContain("Día previo a la competencia");
    expect(errores).toEqual([]);
  });

  test("Rendimiento: los ejercicios de fuerza y halterofilia varían entre semanas, sin tocar descarga, tests ni el plan del entrenador", async ({ page }) => {
    const errores = vigilarErrores(page);
    const ver = async (plan?: Record<string, unknown>) => {
      await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, cargas: { cargada: 80 }, plan })] });
      await page.goto("/go");
      await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
      await expect.poll(() => page.evaluate("esRend() && !!(atl().cargas && atl().cargas.cargada)")).toBe(true);
      if (plan) await expect.poll(() => page.evaluate("!!(atl().plan && atl().plan.notas)")).toBe(true);
      return (await page.evaluate(`(() => { const ids = (d, s) => rows(d, s).map((i) => i.id);
        const js = rows('C', 5).find((i) => i.id === 'jumpshrug');
        return { a1: ids('A',1), a2: ids('A',2), a4: ids('A',4), a5: ids('A',5), a6: ids('A',6), a8: ids('A',8), b5: ids('B',5), c3: ids('C',3), c5: ids('C',5), c8: ids('C',8),
          js5: js ? pres(5, 'C', js) : null } })()`)) as Record<string, any>;
    };
    const p = await ver();
    expect(p.a1).toContain("cargada");
    expect(p.a2).toContain("jumpshrug");
    expect(p.a5).toContain("powerclean");
    expect(p.a5).toContain("bulgaram");
    expect(p.a6).toContain("cargada");
    for (const s of [p.a4, p.a8]) { expect(s).toContain("cargada"); expect(s).toContain("ksplit"); }
    // La trap bar es más simple que el peso muerto: solo va en la semana 2; en las semanas fuertes queda el convencional.
    expect(p.b5).toEqual(expect.arrayContaining(["pushjerk", "muerto"]));
    expect(p.b5).not.toContain("trapbar");
    expect(p.c3).not.toContain("jumpshrug");
    expect(p.c5).toEqual(expect.arrayContaining(["jumpshrug", "rdlbarra"]));
    expect(p.c5.indexOf("jumpshrug")).toBeLessThan(p.c5.indexOf("puenteexp"));
    expect(p.c8).not.toContain("jumpshrug");
    expect(p.js5).toMatch(/3×3 · \d+(,\d)? kg/);
    const g = await ver({ notas: { cargada: "desde arriba de la rodilla" }, sust: { pushpress: "klandmine" } });
    expect(g.a2).toContain("cargada");
    expect(g.a5).toContain("cargada");
    expect(g.b5).not.toContain("pushjerk");
    expect(errores).toEqual([]);
  });

  test("Rendimiento: las 4 familias de potencia rotan por semana sin sumar ejercicios, y sin hombro apto no hay split jerk", async ({ page }) => {
    const errores = vigilarErrores(page);
    const ver = async (fms?: Record<string, unknown>) => {
      await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 }), ...(fms ? [{ path: "a/u1/tests", id: "fms", data: fms }] : [])] });
      await page.goto("/go");
      await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
      if (fms) await expect.poll(() => page.evaluate("!!(S.fms && S.fms.clear)")).toBe(true);
      return (await page.evaluate(`(() => { const ids = (d, s) => rows(d, s).map((i) => i.id);
        const it = rows('A', 2).find((i) => i.id === 'powerskip');
        return { a1: ids('A',1), a2: ids('A',2), a3: ids('A',3), a4: ids('A',4), a6: ids('A',6), a7: ids('A',7), a8: ids('A',8), b2: ids('B',2), b3: ids('B',3), b6: ids('B',6),
          c3: ids('C',3), ps2: it ? pres(2, 'A', it) : null } })()`)) as Record<string, any>;
    };
    const p = await ver();
    expect(p.a2).toEqual(expect.arrayContaining(["powerskip", "stepupkd"]));
    expect(p.a3).toEqual(expect.arrayContaining(["saltorodillas", "stepuprap", "stepupbarra", "salidapelota"]));
    expect(p.a6).toEqual(expect.arrayContaining(["vallas", "sentadobanco", "estocadarodilla", "salidadecision"]));
    expect(p.a7).toContain("cajonacajon");
    expect(p.a7).toContain("puenteexp");
    expect(p.a7).not.toContain("arranque1p");
    expect(p.b2).toContain("salidabanda");
    expect(p.b3).toContain("discorodilla");
    expect(p.b6).toContain("splitjerk");
    expect(p.c3).toContain("saltolatbanco");
    // Mismo número de ejercicios que la semana sin variantes; descarga y tests no cambian.
    expect(p.a2.length).toBe(p.a1.length);
    for (const s of [p.a4, p.a8]) { expect(s).toContain("cajon"); expect(s).toContain("puenteexp"); }
    expect(p.ps2).toContain("3×20 m");
    const h = await ver({ r: {}, clear: { ext: "no", flex: "no", hombro_d: "si", hombro_i: "no" }, t: 1 });
    expect(h.b6).not.toContain("splitjerk");
    expect(h.b6).toContain("pushpress");
    expect(errores).toEqual([]);
  });

  test("plan personal: un extra con ini va al comienzo, después de los tejidos, y los de la biblioteca nueva aparecen", async ({ page }) => {
    const errores = vigilarErrores(page);
    const p = Array(8).fill("Derecha 5×45 s");
    const plan = { extra: { A: [{ id: "isocuad1", b: "1x", ini: true, p }, { id: "extrodilla", b: "4A", p: Array(8).fill("Derecha 3×12") }] } };
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 2, plan })] });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    const ids = (await page.evaluate("rows('A', 5).map(x => x.id)")) as string[];
    expect(ids[0]).toMatch(/^tejido/);
    expect(ids[1]).toBe("isocuad1");
    expect(ids.indexOf("extrodilla")).toBe(ids.indexOf("regen") - 1);
    expect(await page.evaluate("['isocuad1','extrodilla','puenteiso','nordicasist'].every(k => ALT[k] && ALT[k].pasos.length)")).toBe(true);
    expect(errores).toEqual([]);
  });

  test("las flexiones muestran el video en el suelo en Rendimiento y en la pared en Activo", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect.poll(() => page.evaluate("esRend()")).toBe(true);
    expect(await page.evaluate("vidDe('gflex', EX.gflex)")).toBe("flexiones");
    await page.evaluate("ATL[UI.atleta] = { ...ATL[UI.atleta], programa: 'global' }");
    expect(await page.evaluate("vidDe('gflex', EX.gflex)")).toBe("flex-pared-2");
    expect(await page.evaluate("(UI.sem = 4, vidDe('gflex', EX.gflex))")).toBe("flex-banco");
    expect(await page.evaluate("(UI.sem = 7, vidDe('gflex', EX.gflex))")).toBe("flex-suelo");
    expect(await page.evaluate("(UI.sem = 5, vidDe('gsilla', EX.gsilla))")).toBe("sentadilla-goblet");
    expect(errores).toEqual([]);
  });

  test("Fundamentos: animaciones en estilo holograma y a la velocidad del tempo 3-1-1", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "base", frecuencia: 2, nivel: 1 })] });
    await page.goto("/go");
    await page.getByText(/Ver la sesión completa/).first().click();
    await expect(page.locator("article.ex").first()).toBeVisible();
    // Sin maniquí en el lanzamiento: solo aparece en ejercicios sin video ni fotos, y en Fundamentos con estilo holograma.
    await expect(page.locator(".media.mq:not(.holo)")).toHaveCount(0);
    await page.evaluate("cargaManiqui()");
    await expect.poll(() => page.evaluate("!!(window.MQ_EJ && MQ_EJ['xsent1@1'])")).toBe(true);
    // Sentadilla a una pierna: 3 s bajando, 1 s abajo, 1 s subiendo. Remo: 1 s tirando, 2 s de pausa, 2 s volviendo.
    expect(await page.evaluate("MQ_EJ['xsent1@1'].k.slice(2).map(k => k[0])")).toEqual([3, 1, 1]);
    expect(await page.evaluate("MQ_EJ['xtiron@1'].k.slice(2).map(k => k[0])")).toEqual([1, 2, 2]);
    // El remo de Activo y Core no cambia de velocidad.
    expect(await page.evaluate("MQ_EJ.gremob.k.slice(2).map(k => k[0])")).toEqual([0.9, 0.6, 2]);
    expect(errores).toEqual([]);
  });

  test("la evaluación dice que viene con el plan, el plazo de revisión y ofrece la presencial por WhatsApp", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { quien: { rol: "coach", atleta: null, email: "coach@sakros.cl" }, docs: [atleta("u2", { programa: "rend", nombre: "Beto" })] });
    await page.goto("/go");
    await page.locator("#atleta-sel").selectOption("u2");
    await page.getByRole("tab", { name: "Tests" }).click();
    const card = page.locator(".fmscard");
    await expect(card).toContainText("incluida en tu plan");
    await expect(card).toContainText("48 horas a 7 días");
    await expect(card).toContainText("$25.000");
    const wa = card.getByRole("link", { name: "Reservar por WhatsApp" });
    await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/56945399692\?text=.*kinesiolog/);
    expect(await page.locator("main").innerText()).not.toMatch(/en 48 horas|próximas 48 horas/);
    expect(errores).toEqual([]);
  });

  test("Entrenamiento: grupo de WhatsApp con Joaquín y tope semanal de análisis de técnica", async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.route("**/api/go/tecnica", (r) => r.fulfill({ json: { max: 3, usadas: 3 } }));
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, nombre: "Ana" })] });
    await page.goto("/go");
    await expect(page.getByRole("link", { name: "Entrar al grupo de WhatsApp" })).toHaveAttribute("href", "https://chat.whatsapp.com/KT5uhodKmYGDQZlFwhqUqx");
    await expect(page.getByText(/Una consulta semanal con Joaquín en el grupo de WhatsApp/)).toBeVisible();
    await page.getByText(/Ver la sesión completa/).first().click();
    const tec = page.locator("details.tec").first();
    await tec.locator("summary").click();
    await expect(tec).toContainText("Ya usaste tus 3 análisis de esta semana");
    await expect(tec.getByRole("button", { name: /Subir un video/ })).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test("atleta piloto: no ve el tope de análisis de técnica", async ({ page }) => {
    await page.route("**/api/go/tecnica", (r) => r.fulfill({ json: { ilimitado: true } }));
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, piloto: true })] });
    await page.goto("/go");
    await page.getByText(/Ver la sesión completa/).first().click();
    const tec = page.locator("details.tec").first();
    await tec.locator("summary").click();
    await expect(tec.getByRole("button", { name: /Subir un video/ })).toBeVisible();
    await expect(tec).not.toContainText("análisis de esta semana");
  });

  test("técnica de un levantamiento: el teléfono mide velocidad y balance y los manda con los cuadros", async ({ page }) => {
    test.setTimeout(90_000);
    const errores = vigilarErrores(page);
    const pedidos: Record<string, unknown>[] = [];
    // El seguimiento real (MediaPipe) se simula: aquí se prueba cómo la app lo usa y lo muestra.
    await page.addInitScript(() => {
      (window as unknown as { Biomec: unknown }).Biomec = {
        tipoDe: () => "sentadilla",
        analizar: async (_f: unknown, _id: string, prog: (p: number) => void) => {
          prog(0.5);
          return { v: 1, tipo: "sentadilla", punto: "cadera", vista: "perfil", fps: 28, cobertura: 97,
            reps: [{ amp: 0.42, dur: 0.9, vm: 0.52, vp: 0.88, ap: 4.1, rodilla: 78, tronco: 38, balanceAP: 6 }, { amp: 0.4, dur: 1.1, vm: 0.41, vp: 0.7, ap: 3.2, rodilla: 81, tronco: 41, balanceAP: 9 }],
            serie: { perdidaVel: 21 }, curva: [0, -0.4, -0.2, 0.5, 0.8, 0.1, 0, -0.4, 0.6, 0.7, 0], dtCurva: 0.1 };
        },
      };
    });
    await page.route("**/api/go/tecnica", async (r) => {
      if (r.request().method() !== "POST") return r.fulfill({ json: { ilimitado: true } });
      pedidos.push(r.request().postDataJSON());
      return r.fulfill({ json: { bien: ["Buena profundidad."], corregir: [], clave: "Sube igual de rápido en todas.", seguridad: "", confianza: "media", regrabar: "", lectura: "Tu segunda repetición fue más lenta." } });
    });
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, piloto: true })] });
    await page.goto("/go");
    await page.getByText(/Ver la sesión completa/).first().click();
    const ids = await page.evaluate(() => (0, eval)("BIO_IDS") as string[]);
    const nombres = await page.evaluate((ids) => ids.map((i) => ((0, eval)("EX") as Record<string, { n: string }>)[i]?.n).filter(Boolean), ids);
    const titulo = page.locator("article.ex h4", { hasText: new RegExp("^(" + nombres.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")$") }).first();
    // El bloque de técnica más cercano a ese título (en una superserie hay uno por ejercicio).
    const tec = titulo.locator("xpath=ancestor::*[.//details[contains(@class,'tec')]][1]").locator("details.tec").first();
    await tec.scrollIntoViewIfNeeded();
    await tec.locator("summary").click();
    await expect(tec).toContainText("Graba una serie de perfil");
    await tec.locator("input[type=file]").setInputFiles("tests/e2e/fixtures/prueba.webm");
    await expect(tec).toContainText("Qué dicen los números: Tu segunda repetición fue más lenta.", { timeout: 40_000 });
    expect(pedidos).toHaveLength(1);
    const bio = pedidos[0].bio as { reps: unknown[] };
    expect(bio.reps).toHaveLength(2);
    expect((pedidos[0].cuadros as unknown[]).length).toBe(10);
    await expect(tec.locator(".biotab tbody tr")).toHaveCount(2);
    await expect(tec.locator(".biotab")).toContainText("0,52 m/s");
    await expect(tec).toContainText("La velocidad cae 21 %");
    await expect(tec.locator("svg.biograf polyline")).toHaveCount(1);
    expect(errores).toEqual([]);
  });

  test("saltos con video: altura por tiempo de vuelo y distancia con la estatura (datos simulados)", async ({ page }) => {
    await page.goto("/go/terminos.html");
    await page.addScriptTag({ url: "/go/biomec.js" });
    const r = await page.evaluate(() => {
      // Persona de pie (nariz 0,2 · talones 0,9 del alto), 30 cuadros/s, un salto entre 1,0 y 1,5 s.
      const cuadro = (t: number, dx: number, dy: number) => {
        const p: number[][] = Array.from({ length: 33 }, () => [0.3 + dx, 0.5 + dy, 1]);
        const set = (i: number, x: number, y: number) => { p[i] = [x + dx, y + dy, 1]; };
        set(0, 0.3, 0.2); set(23, 0.3, 0.5); set(24, 0.3, 0.5); set(25, 0.3, 0.7); set(26, 0.3, 0.7);
        set(27, 0.3, 0.88); set(28, 0.3, 0.88); set(29, 0.285, 0.9); set(30, 0.285, 0.9); set(31, 0.315, 0.9); set(32, 0.315, 0.9);
        return { t, p, m: Array.from({ length: 33 }, () => [0, 0, 0]) };
      };
      const serie = (distX: number) => {
        const cs = [];
        for (let i = 0; i <= 90; i++) {
          const t = i / 30, u = (t - 1) / 0.5, vuela = u > 0 && u < 1;
          const dy = vuela ? -0.6 * u * (1 - u) : 0; // los pies suben y bajan
          const dx = t <= 1 ? 0 : t >= 1.5 ? distX : distX * u;
          cs.push(cuadro(t, dx, dy));
        }
        return { w: 2000, h: 1000, dur: 3, cuadros: cs };
      };
      const B = (window as unknown as { Biomec: { saltos: (s: unknown, t: string, e?: number) => { mejor: number; intentos: unknown[] } } }).Biomec;
      // Horizontal: 1,80 m de estatura → talón-nariz (0,7 del alto = 700 px) = 1,584 m. Del despegue (punta) a la caída (talón): 0,4 del ancho = 800 px.
      return { v: B.saltos(serie(0), "vertical"), h: B.saltos(serie(0.43), "horizontal", 180) };
    });
    // Vuelo de 0,5 s → g·t²/8 = 30,7 cm (tolerancia por los cuadros).
    expect(r.v.intentos).toHaveLength(1);
    expect(r.v.mejor).toBeGreaterThan(27);
    expect(r.v.mejor).toBeLessThan(34);
    // 800 px × 1,584 m / 700 px = 181 cm.
    expect(r.h.mejor).toBeGreaterThan(171);
    expect(r.h.mejor).toBeLessThan(191);
  });

  test("tests: medir el salto vertical con video y anotarlo en la semana 0", async ({ page }) => {
    const errores = vigilarErrores(page);
    await page.addInitScript(() => {
      (window as unknown as { Biomec: unknown }).Biomec = {
        analizarSalto: async (_f: unknown, tipo: string, _e: unknown, prog: (p: number) => void) => {
          prog(0.5);
          return tipo === "vertical" ? { tipo, fps: 60, intentos: [{ t: 1, vuelo: 0.48, cm: 28.2 }, { t: 4, vuelo: 0.5, cm: 30.7 }], mejor: 30.7 } : { error: "sin-vuelo" };
        },
      };
    });
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Tests" }).click();
    const comp = page.locator("#tests-comp");
    if (await comp.count()) await comp.locator("> summary").click();
    const card = page.locator("#saltos-video");
    const cmj = card.locator("details.tec").first();
    await cmj.locator("summary").click();
    await cmj.locator("input[type=file]").setInputFiles("tests/e2e/fixtures/prueba.webm");
    await expect(cmj).toContainText("Mejor intento: 30,7 cm");
    await expect(cmj).toContainText("Intento 1: 28,2 cm");
    await cmj.getByRole("button", { name: "Anotar en semana 0" }).click();
    await expect(page.locator("#t0-cmj")).toHaveValue("30,7");
    const hor = card.locator("details.tec").nth(1);
    await hor.locator("summary").click();
    await hor.locator("input[type=file]").setInputFiles("tests/e2e/fixtures/prueba.webm");
    await expect(hor).toContainText("No encontré el salto");
    expect(errores).toEqual([]);
  });

  test("Prep no ofrece el grupo de WhatsApp con Joaquín", async ({ page }) => {
    await montarGo(page, { docs: [atleta("u1", { programa: "prep", frecuencia: 2 })] });
    await page.goto("/go");
    await expect(page.locator("main section").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Entrar al grupo de WhatsApp" })).toHaveCount(0);
  });

  test("pago: precio beta, Prep y pago anual con 2 meses gratis", async ({ page }) => {
    const errores = vigilarErrores(page);
    const pedidos: unknown[] = [];
    await page.route("**/api/go/suscripcion", (r) => {
      pedidos.push(JSON.parse(r.request().postData() || "{}"));
      return r.fulfill({ status: 409, json: { error: "prueba" } });
    });
    await montarGo(page, {
      docs: [atleta("u1", { programa: "rend", frecuencia: 3 })],
      acceso: {
        rol: "cliente", activo: false, plan: "entrenamiento", terminosV: "2026-11",
        venta: { activo: true, precio: 20000, precioPrep: 12990, precioAnual: 200000, precioPrepAnual: 129900, beta: true },
      },
    });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await page.evaluate("UI.tab='paywall';render()");
    const main = page.locator("main");
    await expect(main).toContainText("Sakros Go está en beta");
    await expect(main).toContainText("$20.000");
    await expect(main).toContainText("precio beta");
    await expect(main).toContainText("$12.990");
    await expect(main).toContainText("$200.000 al año (equivale a $16.667 al mes; 2 meses gratis)");
    await expect(main).toContainText("$129.900 al año");
    await page.getByRole("button", { name: "Pagar 1 año · $200.000" }).click();
    await expect.poll(() => pedidos.length).toBe(1);
    expect(pedidos[0]).toEqual({ plan: "entrenamiento", periodo: "anual" });
    expect(errores).toEqual([]);
  });

  test("Comunidad Sakros: Prep viene incluido y lo planificado se paga a precio de miembro", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, {
      docs: [atleta("u1", { programa: "rend", frecuencia: 3 })],
      acceso: {
        rol: "cliente", activo: true, plan: "prep", origen: "comunidad", miembroComunidad: true, terminosV: "2026-11",
        hasta: new Date(Date.now() + 20 * 86400000).toISOString(),
        venta: { activo: true, precio: 12500, precioPrep: 12990 },
      },
    });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await page.evaluate("UI.tab='paywall';render()");
    const main = page.locator("main");
    await expect(main).toContainText("Prep incluido en la Comunidad Sakros");
    await expect(main).toContainText("Prep viene incluido en tu Comunidad Sakros");
    await expect(main).toContainText("$12.500");
    // No se le vende Prep ni se le pide cancelar una renovación que no existe.
    await expect(main.getByRole("button", { name: /Suscribirme a Prep/ })).toHaveCount(0);
    await expect(main).not.toContainText("cancela la renovación");
    await main.getByRole("button", { name: "Usar Prep, incluido en mi Comunidad" }).click();
    await expect.poll(() => (fake.docs.get("atletas|u1")?.data as { programa?: string } | undefined)?.programa).toBe("prep");
    expect(errores).toEqual([]);
  });

  test("pago: el código de una alianza (VOLEYAM) muestra el descuento del primer mes y viaja al pagar", async ({ page }) => {
    const errores = vigilarErrores(page);
    const pedidos: unknown[] = [];
    await page.route("**/api/go/suscripcion", (r) => {
      pedidos.push(JSON.parse(r.request().postData() || "{}"));
      return r.fulfill({ status: 409, json: { error: "prueba" } });
    });
    await montarGo(page, {
      docs: [atleta("u1", { programa: "rend", frecuencia: 3 })],
      acceso: {
        rol: "cliente", activo: false, plan: "entrenamiento", terminosV: "2026-11",
        venta: { activo: true, precio: 20990, precioPrep: 9990, precioAnual: 209990, precioPrepAnual: 99990, promo: { codigo: "VOLEYAM", descuento: 10, meses: 1, nombre: "Voley AM" } },
      },
    });
    await page.route("**/api/go/acceso?*", (r) => r.fallback({ url: r.request().url().split("?")[0] }));
    await page.goto("/go?c=voleyam");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await page.evaluate("UI.tab='paywall';render()");
    const main = page.locator("main");
    await expect(main).toContainText("Código VOLEYAM · Voley AM: 10 % de descuento en tu primer mes");
    await expect(main).toContainText("$18.890 el primer mes");
    await expect(main).toContainText("Después, $20.990 al mes");
    await expect(main).toContainText("$8.990 el primer mes");
    await page.getByRole("button", { name: /Suscribirme a Entrenamiento/ }).click();
    await expect.poll(() => pedidos.length).toBe(1);
    expect(pedidos[0]).toEqual({ plan: "entrenamiento", periodo: "mes", codigo: "VOLEYAM" });
    expect(errores).toEqual([]);
  });

  test("prueba gratis: sin evaluación de movilidad y control, preparación de movilidad general", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, {
      docs: [atleta("u1", { programa: "rend", frecuencia: 3 })],
      acceso: { rol: "cliente", activo: false, plan: "entrenamiento", terminosV: "2026-11", venta: { activo: false } },
    });
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await expect.poll(() => page.evaluate("fmsGen()")).toBe(true);
    await page.getByRole("tab", { name: "Tests" }).click();
    const card = page.locator(".fmscard");
    await expect(card).toContainText("viene incluida en los planes Prep y Entrenamiento");
    await expect(card).toContainText("movilidad general");
    await expect(card.getByRole("button", { name: /Hacer mi evaluación/ })).toHaveCount(0);
    await page.evaluate("UI.tab='fms';render()");
    await expect(page.locator(".fmscard")).toHaveCount(0);
    expect(errores).toEqual([]);
  });

  test("el cliente ve sus límites de uso en el Coach y en los términos", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.route("**/api/go/claude", (r) =>
      r.request().method() === "GET" ? r.fulfill({ json: { ilimitado: false, mensajesDia: 40, usoMes: 85 } }) : r.fallback(),
    );
    await page.goto("/go");
    await expect(page.getByText(/Hoy toca/).first()).toBeVisible();
    await page.getByRole("tab", { name: "Coach" }).click();
    const lim = page.locator("details.limdet").first();
    await lim.locator("summary").click();
    await expect(lim).toContainText("hasta 40 mensajes al día");
    await expect(lim).toContainText("3 por semana");
    await expect(lim).toContainText("1 por semana");
    await expect(lim).toContainText("Este mes llevas el 85 % de tu uso de IA.");
    expect(errores).toEqual([]);
  });

  test("Hoy muestra «Adaptado a tu hombro», la flexión de Fundamentos nivel 1 va en la pared y no aparece EXOS", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "global", frecuencia: 2, triaje: { les: ["hombro"], t: 1 } })] });
    await page.goto("/go");
    await expect(page.locator(".adaptado")).toContainText("Adaptado a tu hombro");
    await page.evaluate("ATL[UI.atleta] = { ...ATL[UI.atleta], programa: 'base', nivel: 1 }");
    expect(await page.evaluate("vidDe('xempuje', EX.xempuje)")).toBe("flex-pared-2");
    await page.evaluate("ATL[UI.atleta] = { ...ATL[UI.atleta], nivel: 3 }");
    expect(await page.evaluate("vidDe('xempuje', EX.xempuje)")).toBe("flexiones");
    expect(await page.evaluate("document.documentElement.outerHTML.includes('EXOS')")).toBe(false);
    expect(errores).toEqual([]);
  });

  test("la sesión no muestra «null» y el video cabe en la pantalla", async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 800 } });
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.getByRole("button", { name: /Empezar/ }).first().click();
    await page.getByRole("button", { name: "Saltar" }).first().click().catch(() => {});
    for (let i = 0; i < 6; i++) {
      const nulos = await page.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, c = 0; while ((n = w.nextNode())) if (n.textContent!.trim() === "null") c++; return c; });
      expect(nulos).toBe(0);
      const alto = await page.evaluate(() => { const m = document.querySelector(".media.play") as HTMLElement | null; return m ? m.getBoundingClientRect().height : 0; });
      expect(alto).toBeLessThanOrEqual(800 * 0.6);
      await page.getByRole("button", { name: /Hecho, siguiente/ }).click();
    }
    expect(errores).toEqual([]);
  });

  test("la ruta de errores rechaza envíos vacíos o inválidos", async ({ request }) => {
    expect((await request.post("/api/go/errores", { data: "" })).status()).toBe(400);
    expect((await request.post("/api/go/errores", { data: { mensaje: "" } })).status()).toBe(400);
    expect((await request.post("/api/go/errores", { headers: { "content-type": "application/json" }, data: "{no es json" })).status()).toBe(400);
  });

  test("en el celular la pantalla de hoy cabe sin desplazamiento lateral @mobile", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend" })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await expect(page.getByRole("button", { name: "Empezar" })).toBeVisible();
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(ancho).toBeLessThanOrEqual(1);
    expect(errores).toEqual([]);
  });

  test("Rendimiento: con una barra la superserie no lleva dos barras; sin polea, el chop va con elástico", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    const ids = () => page.evaluate(() => (window as unknown as { rows: (d: string, s: number) => { id: string }[] }).rows("A", 2).map((r) => r.id));
    expect(await ids()).toEqual(expect.arrayContaining(["sentadilla", "kremomanc", "kchop"]));
    expect(await ids()).not.toContain("kremobarra");
    // Una serie menos en lo que tenía 4 o más (semana 1: sentadilla 4×5 → 3×5).
    const sent = await page.evaluate(() => (window as unknown as { rows: (d: string, s: number) => { id: string; p: string[] }[] }).rows("A", 1).find((r) => r.id === "sentadilla")!.p[0]);
    expect(sent).toBe("3×5 · 100 kg");
    // Pilar: una vuelta más y un solo puente, bilateral al comienzo y a una pierna después.
    const pil = await page.evaluate(() => (window as unknown as { rows: (d: string, s: number) => { id: string; p: string[] }[] }).rows("A", 1).find((r) => r.id === "pilarA")!.p);
    expect(pil[0]).toBe("2 vueltas · puente bilateral");
    expect(pil[3]).toBe("1 vuelta · puente bilateral");
    expect(pil[4]).toBe("2 vueltas · puente a una pierna");
    await page.getByRole("tab", { name: "Hoy" }).click();
    const card = page.locator("#card-equipo");
    await card.getByRole("button", { name: "2 o más" }).click();
    await card.getByRole("button", { name: "Polea", exact: true }).click();
    await expect(card.getByRole("button", { name: "Polea", exact: true })).not.toHaveAttribute("aria-pressed", "true");
    expect(await ids()).toEqual(expect.arrayContaining(["kremobarra", "kchopband"]));
    expect(errores).toEqual([]);
  });

  test("Rendimiento: pilar progresivo cada 2 semanas y pared 1 vez por semana desde la semana 5", async ({ page }) => {
    const errores: string[] = [];
    page.on("pageerror", (e) => errores.push(e.message));
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 2 })] });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    const r = await page.evaluate(() => {
      const w = window as unknown as { rows: (d: string, s: number) => { id: string; p: string[] }[]; UI: { sem: number } };
      const pasosEj = (0, eval)("pasosEj") as (id: string, s: number) => string[];
      const vidNivel = (0, eval)("vidNivel") as (id: string) => string | null;
      const out: Record<string, unknown> = {};
      for (const s of [1, 3, 5, 7]) {
        (0, eval)("UI").sem = s;
        out["A" + s] = w.rows("A", s).map((x) => x.id);
        out["B" + s] = w.rows("B", s).map((x) => x.id);
        out["pasos" + s] = pasosEj("pilarA", s).join(" ");
        out["vid" + s] = vidNivel("pilarA");
      }
      return out;
    });
    // Semanas 1–4: pared en los dos días; desde la 5, solo el primero.
    expect(r.A1).toContain("mdpcorte");
    expect(r.B1).toContain("mdpcruce");
    expect(r.B1).toContain("pilarB");
    expect(r.A5).toContain("mdpcorte");
    expect(r.B5).not.toContain("mdpcruce");
    expect(r.B5).not.toContain("pilarB");
    expect(r.B5).toContain("pilarA");
    // El oso reemplaza a la plancha frontal desde la semana 3; el Pallof se queda y desde la 5 pasa a de pie.
    expect(r.pasos1).toContain("Plancha frontal");
    expect(r.pasos1).toContain("Pallof press");
    expect(r.pasos3).toContain("Pallof press");
    expect(r.pasos3).not.toContain("Plancha frontal");
    expect(r.pasos3).toContain("Oso");
    expect(r.pasos5).toContain("Pallof con un pie en el cajón");
    expect(r.pasos7).toContain("Pallof con la banda sobre la cabeza");
    expect([r.vid1, r.vid3, r.vid5, r.vid7]).toEqual(["pilar-r1", "pilar-r2", "pilar-r3", "pilar-r4"]);
    expect(errores).toEqual([]);
  });

  test("sesión: los kilos y el RPE se guardan al escribir, aunque toque otro botón", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    await page.getByRole("button", { name: "Empezar" }).click();
    await page.getByRole("button", { name: "Saltar" }).click(); // pregunta de cómo llega hoy
    const kg = page.locator('input[id^="pk-"]').first();
    for (let i = 0; i < 20 && !(await kg.count()); i++) await page.getByRole("button", { name: "Saltar" }).click();
    const id = (await kg.getAttribute("id"))!.slice(3);
    await kg.fill("85");
    await page.locator("#pr-" + id).fill("8");
    await page.getByRole("button", { name: "60 s" }).click(); // vuelve a dibujar la pantalla
    await expect(page.locator("#pk-" + id)).toHaveValue("85");
    await expect(page.locator("#pr-" + id)).toHaveValue("8");
    await expect.poll(() => fake.escrituras.some((e) => e.path === "a/u1/registro" && e.data.kg === "85" && e.data.rpe === "8" && !e.data.hecho)).toBe(true);
    expect(errores).toEqual([]);
  });

  test("carga reducida por la espalda: el atleta ve el peso ya rebajado", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, {
      docs: [
        atleta("u1", { programa: "rend", frecuencia: 3, cargas: { cargada: 80 }, plan: { menosKg: { sentadilla: 30, cargada: 30, frontal: 20 } } }),
        { path: "a/u1/registro", id: "1A-sentadilla", data: { ej: "sentadilla", dia: "A", semana: 1, kg: "100", hecho: true, t: 5 } },
      ],
    });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    const p = (await page.evaluate(`(() => { const g = (s, d, id) => { const it = rows(d, s).find((i) => i.id === id); return it ? pres(s, d, it) : null };
      return { sen: g(1,'A','sentadilla'), car: g(1,'A','cargada'), sinCarga: g(1,'B','muerto') } })()`)) as Record<string, string>;
    expect(p.sen).toContain("≈70 kg (−30 % de tus 100 kg)");
    expect(p.car).toContain("(−30 %)");
    expect(p.car).not.toContain("80 kg");
    expect(p.sinCarga).not.toContain("−");
    expect(errores).toEqual([]);
  });

  test("una sesión ya hecha no se deshace si después cambia un ejercicio del plan", async ({ page }) => {
    const errores = vigilarErrores(page);
    const hecho = (id: string) => ({ path: "a/u1/registro", id, data: { ej: id.split("-")[1], dia: id[1], semana: +id[0], hecho: true, t: 1 } });
    const cerrada = (id: string) => ({ path: "a/u1/sesiones", id, data: { semana: +id[0], dia: id[1], fecha: "16/11", min: "80", rpe: "8", t: 1 } });
    await montarGo(page, {
      docs: [
        atleta("u1", { programa: "rend", sexo: "H", frecuencia: 3 }),
        // Semana 1 cerrada; la 2A se hizo con remo con barra, que hoy el plan cambia por remo con mancuerna.
        hecho("1A-sentadilla"), cerrada("1A"), hecho("1B-frontal"), cerrada("1B"), hecho("1C-hipthrust"), cerrada("1C"),
        hecho("2A-sentadilla"), hecho("2A-kremobarra"), cerrada("2A"),
      ],
    });
    await page.goto("/go");
    await expect(page.locator("#sync")).toHaveText("Sincronizado");
    expect(await page.evaluate("JSON.stringify((({s,d}) => ({s,d}))(nextSes()))")).toBe('{"s":2,"d":"B"}');
    await page.getByRole("tab", { name: "Hoy" }).click();
    await expect(page.getByText("Hoy toca: Día B")).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("equipo: sin barra ni cajón, la app recomienda qué conseguir para seguir después de las 8 semanas", async ({ page }) => {
    const errores = vigilarErrores(page);
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, equipo: { tiene: ["mancuernas", "bandas"], polea: false } })] });
    await page.goto("/go");
    await page.getByRole("tab", { name: "Hoy" }).click();
    const rec = page.locator("#card-equipo .conseguir");
    await expect(rec).toContainText("Para seguir después de las 8 semanas");
    await expect(rec).toContainText("Barra olímpica y discos");
    await expect(rec).not.toContainText("Mancuernas");
    // Al marcar la barra, deja de recomendarse.
    await page.locator("#card-equipo").getByRole("button", { name: "Barra olímpica y discos" }).click();
    await expect(page.locator("#card-equipo .conseguir")).not.toContainText("Barra olímpica");
    expect(errores).toEqual([]);
  });
  test("competencia: «Compito mañana» cambia la sesión de hoy por la del día previo, con clean", async ({ page }) => {
    const errores = vigilarErrores(page);
    const fake = await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3 })] });
    await page.goto("/go");
    await page.getByRole("button", { name: "Compito mañana" }).click();
    await page.getByRole("button", { name: "Antes de las 13:00" }).click();
    await expect(page.getByRole("heading", { name: "Hoy toca: Día previo a competir" })).toBeVisible();
    const hoy = page.locator("section.hero");
    // Metodología de la app: rodillo, movilidad, pilar y activación primero; luego reacción, potencia y regeneración.
    await expect(hoy.locator("ol li").first()).toContainText("Tejido blando");
    await expect(hoy).toContainText("Clean (levantamiento desde colgado)");
    await expect(hoy).toContainText("Respuesta a una señal");
    await expect(hoy).not.toContainText(/Sprint|Salidas/);
    const comp = fake.doc("atletas", "u1")?.comp as { fecha: string; tarde: boolean } | undefined;
    // La app (y el navegador de las pruebas) usa la hora de Chile, no la del servidor de CI.
    const m = new Date(`${fechaChile()}T12:00:00Z`); m.setUTCDate(m.getUTCDate() + 1);
    expect(comp?.fecha).toBe(m.toISOString().slice(0, 10));
    expect(comp?.tarde).toBe(false);
    await hoy.getByRole("button", { name: "Empezar: Día previo a competir" }).click();
    await expect(page.getByText("Ejercicio 1 de", { exact: false }).or(page.getByRole("heading", { name: /antes de empezar|cómo llegas/i })).first()).toBeVisible();
    expect(errores).toEqual([]);
  });

  test("competencia: el día del partido de tarde muestra la activación de la mañana y el calentamiento", async ({ page }) => {
    const errores = vigilarErrores(page);
    const f = fechaChile();
    await montarGo(page, { docs: [atleta("u1", { programa: "rend", frecuencia: 3, comp: { fecha: f, tarde: true }, equipo: { barra: false, kettlebell: true } })] });
    await page.goto("/go");
    await expect(page.getByRole("heading", { name: "¡Éxito hoy!" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Activación de la mañana/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Calentamiento antes de competir/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Empezar: Activación de la mañana" })).toBeVisible();
    // Sin barra no aparece el jump shrug.
    await expect(page.locator("section.hero")).not.toContainText("Jump shrug");
    await page.getByRole("button", { name: "Ya no compito hoy" }).click();
    await expect(page.getByText(/Hoy toca: Día/).first()).toBeVisible();
    expect(errores).toEqual([]);
  });
});
