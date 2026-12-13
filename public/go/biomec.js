/* Sakros Go · seguimiento biomecánico en el teléfono.
   MediaPipe Pose Landmarker (Google, Apache-2.0) marca 33 puntos del cuerpo en cada cuadro del video.
   Con esos puntos se mide la velocidad y la aceleración de la barra (las muñecas) o de la cadera, la
   profundidad, el tronco y el balance. El video no sale del teléfono: solo viajan los números.
   Es una medición 2D con una cámara: sirve de referencia para comparar series, no es de laboratorio. */
(function () {
  const VER = '0.10.35';
  const CDN = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@' + VER;
  const MODELO = (m) => 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_' + m + '/float16/1/pose_landmarker_' + m + '.task';
  const HZ = 30;
  const MOD = 'full';

  // Qué se sigue en cada ejercicio. barra: muñecas (la barra va en las manos). cadera: centro de la cadera.
  const TIPO = {
    olimpico: { punto: 'barra', amp: 0.25, nombre: 'levantamiento olímpico' },
    muerto: { punto: 'barra', amp: 0.2, nombre: 'peso muerto' },
    sentadilla: { punto: 'cadera', amp: 0.15, nombre: 'sentadilla' },
    hipthrust: { punto: 'cadera', amp: 0.06, nombre: 'hip thrust' },
  };
  const EJ = {
    cargada: 'olimpico', powerclean: 'olimpico', jumpshrug: 'olimpico', pushpress: 'olimpico',
    muerto: 'muerto', trapbar: 'muerto', kmuertobarra: 'muerto', ktrapbar: 'muerto', rdlbarra: 'muerto', krdl: 'muerto',
    sentadilla: 'sentadilla', frontal: 'sentadilla', ksentbarra: 'sentadilla', kgoblet: 'sentadilla', kgobletp: 'sentadilla', boxsquat: 'sentadilla', xsent: 'sentadilla',
    hipthrust: 'hipthrust', khipthrust: 'hipthrust', khipthrustp: 'hipthrust',
  };

  const _pl = {}; let _ts = 0; // MediaPipe exige marcas de tiempo crecientes entre un video y el siguiente
  function cargar(mod) {
    mod = mod || MOD;
    if (_pl[mod]) return _pl[mod];
    _pl[mod] = (async () => {
      const mp = await import(CDN + '/vision_bundle.mjs');
      const fs = await mp.FilesetResolver.forVisionTasks(CDN + '/wasm');
      const mk = (d) => mp.PoseLandmarker.createFromOptions(fs, {
        baseOptions: { modelAssetPath: MODELO(mod), delegate: d }, runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
      });
      try { return await mk('GPU'); } catch { return await mk('CPU'); }
    })();
    _pl[mod].catch(() => { delete _pl[mod]; });
    return _pl[mod];
  }

  /* Recorre el video reproduciéndolo y marca la pose en cada cuadro que entrega el navegador.
     Devuelve {w,h,dur,cuadros:[{t,p:[[x,y,vis]×33],m:[[x,y,z]×33]}]} (p: 0–1 de la imagen; m: metros). */
  /* Seguimiento de la barra por color: en el primer cuadro con la muñeca visible se toma el color de lo que
     está en la mano (de perfil, el disco o una cinta de color en el extremo de la barra) y luego se sigue el
     centro de esa mancha de color cuadro a cuadro. Con discos negros o grises no hay color que seguir y se
     usa la muñeca. */
  function hsv(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let h = 0;
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, mx ? d / mx : 0, mx];
  }
  function rastreadorDisco(W, H) {
    const cw = 160, ch = Math.max(1, Math.round(160 * H / W));
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const g = cv.getContext('2d', { willReadFrequently: true });
    let ref = null, c = null, prev = null, rad = 0, perdidos = 0, sinColor = 0;
    return function (v, mano) {
      if (sinColor > 20) return null;
      g.drawImage(v, 0, 0, cw, ch);
      const d = g.getImageData(0, 0, cw, ch).data;
      const at = (x, y) => { const i = (y * cw + x) * 4; return hsv(d[i], d[i + 1], d[i + 2]); };
      if (!ref) {
        if (!mano) return null;
        const mx = Math.round(mano[0] * cw), my = Math.round(mano[1] * ch), hs = [], ss = [], vs = [];
        for (let y = my - 3; y <= my + 3; y++) for (let x = mx - 3; x <= mx + 3; x++) if (x >= 0 && y >= 0 && x < cw && y < ch) { const q = at(x, y); hs.push(q[0]); ss.push(q[1]); vs.push(q[2]); }
        const s = med(ss), vv = med(vs);
        if (!(s >= 0.3 && vv >= 0.2)) { sinColor++; return null; }
        ref = { h: med(hs), s, v: vv }; c = [mx, my]; rad = 0;
      }
      // Se busca donde debería estar si sigue a la misma velocidad; si se perdió, en todo el cuadro.
      if (prev && !perdidos) { const p0 = c; c = [c[0] + (c[0] - prev[0]), c[1] + (c[1] - prev[1])]; prev = p0; } else prev = c;
      let R = perdidos > 1 ? Math.max(cw, ch) : Math.max(14, rad * 3.5);
      let n = 0, sx = 0, sy = 0;
      for (let it = 0; it < 3; it++) {
        if (it) R = Math.max(14, (rad || Math.sqrt(n / Math.PI)) * 2);
        n = 0; sx = 0; sy = 0;
        const x0 = Math.max(0, Math.floor(c[0] - R)), x1 = Math.min(cw - 1, Math.ceil(c[0] + R)), y0 = Math.max(0, Math.floor(c[1] - R)), y1 = Math.min(ch - 1, Math.ceil(c[1] + R));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const q = at(x, y), dh = Math.min(Math.abs(q[0] - ref.h), 360 - Math.abs(q[0] - ref.h));
          if (dh <= 16 && q[1] >= ref.s * 0.5 && Math.abs(q[2] - ref.v) <= 0.35) { n++; sx += x; sy += y; }
        }
        if (n < 6) break;
        c = [sx / n, sy / n];
      }
      if (n < 6) { perdidos++; c = prev || c; prev = null; return null; }
      if (perdidos) prev = null;
      perdidos = 0;
      const r = Math.sqrt(n / Math.PI);
      rad = rad ? rad * 0.8 + r * 0.2 : r;
      return [c[0] / cw, c[1] / ch, Math.round(rad / cw * 1000) / 1000];
    };
  }

  async function seguir(file, onProg, opt) {
    const pl = await cargar(opt && opt.modelo);
    const url = URL.createObjectURL(file), v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto';
    v.style.cssText = 'position:fixed;left:0;top:0;width:4px;height:4px;opacity:0.01;pointer-events:none;z-index:-1';
    document.body.appendChild(v);
    try {
      await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('tiempo')), 20000); v.onloadedmetadata = () => { clearTimeout(t); res(); }; v.onerror = () => { clearTimeout(t); rej(new Error('formato')); }; v.src = url; v.load(); });
      if (!v.requestVideoFrameCallback) throw new Error('sin-rvfc');
      const dur = v.duration;
      if (!isFinite(dur) || dur <= 0 || dur > 90) throw new Error('duracion');
      // Se reproduce más lento si el teléfono tarda en marcar cada cuadro, para medir ~24 cuadros por
      // segundo de video, sin pasar de ~60 s de espera.
      const obj = (opt && opt.objetivo) || 24, espera = (opt && opt.espera) || 60;
      const minRate = opt && opt.rate ? opt.rate : Math.min(1, Math.max(0.15, dur / espera));
      v.playbackRate = opt && opt.rate ? opt.rate : 0.5;
      const cuadros = [];
      const base = _ts + 1000;
      let ultimo = base - 1, msTot = 0, nDet = 0;
      const disco = opt && opt.barra ? rastreadorDisco(v.videoWidth, v.videoHeight) : null;
      await new Promise((res, rej) => {
        let fin = false;
        const listo = () => { if (!fin) { fin = true; clearTimeout(tope); res(); } };
        const tope = setTimeout(listo, (dur / v.playbackRate) * 1000 + 15000);
        v.onended = listo; v.onerror = () => { if (!fin) { fin = true; rej(new Error('formato')); } };
        const cb = (now, meta) => {
          if (fin) return;
          const t = meta && typeof meta.mediaTime === 'number' ? meta.mediaTime : v.currentTime;
          const ts = Math.max(ultimo + 1, base + Math.round(t * 1000));
          if (ts > ultimo) {
            ultimo = ts; _ts = ts;
            try {
              const t0 = performance.now();
              const r = pl.detectForVideo(v, ts);
              msTot += performance.now() - t0; nDet++;
              if (nDet % 8 === 0 && !(opt && opt.rate)) v.playbackRate = Math.max(minRate, Math.min(1, 1000 / (msTot / nDet) / obj));
              const p = r && r.landmarks && r.landmarks[0], m = r && r.worldLandmarks && r.worldLandmarks[0];
              if (p && m) {
                const f = { t, p: p.map((q) => [q.x, q.y, q.visibility == null ? 1 : q.visibility]), m: m.map((q) => [q.x, q.y, q.z]) };
                if (disco) { const w = [15, 16].filter((i) => f.p[i][2] >= 0.6).sort((a, b) => f.p[b][2] - f.p[a][2])[0]; const o = disco(v, w != null ? f.p[w] : null); if (o) f.o = o; }
                cuadros.push(f);
              }
            } catch { /* un cuadro que falla no detiene la serie */ }
            if (onProg) onProg(Math.min(0.99, t / dur));
          }
          if (!v.ended) v.requestVideoFrameCallback(cb);
        };
        v.requestVideoFrameCallback(cb);
        v.play().catch(rej);
      });
      return { w: v.videoWidth, h: v.videoHeight, dur, cuadros };
    } finally {
      try { v.pause(); v.removeAttribute('src'); v.load(); } catch {}
      v.remove(); URL.revokeObjectURL(url);
    }
  }

  // ---------- cálculo (puro, sin navegador: se puede probar con datos inventados) ----------
  const L = { hombroI: 11, hombroD: 12, munecaI: 15, munecaD: 16, caderaI: 23, caderaD: 24, rodillaI: 25, rodillaD: 26, tobilloI: 27, tobilloD: 28, pieI: 31, pieD: 32 };
  const d2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const med = (a) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) / 2; return (s[Math.floor(i)] + s[Math.ceil(i)]) / 2; };
  const angulo = (a, b, c) => { // ángulo en b, grados
    const u = [a[0] - b[0], a[1] - b[1]], w = [c[0] - b[0], c[1] - b[1]];
    const cos = (u[0] * w[0] + u[1] * w[1]) / ((Math.hypot(...u) * Math.hypot(...w)) || 1);
    return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
  };
  const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100;

  // Pendiente de una recta ajustada en una ventana centrada (derivada suavizada, tipo Savitzky-Golay).
  function deriv(y, dt, m) {
    const n = y.length, out = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - m), b = Math.min(n - 1, i + m);
      let sx = 0, sy = 0, sxx = 0, sxy = 0, k = 0;
      for (let j = a; j <= b; j++) { const x = (j - i) * dt; sx += x; sy += y[j]; sxx += x * x; sxy += x * y[j]; k++; }
      const den = k * sxx - sx * sx;
      out[i] = den ? (k * sxy - sx * sy) / den : 0;
    }
    return out;
  }

  /* Convierte los cuadros en métricas. tipo: olimpico | muerto | sentadilla | hipthrust. */
  function metricas(seg, tipo) {
    const T = TIPO[tipo];
    if (!T || !seg || !seg.cuadros || seg.cuadros.length < 10) return null;
    const W = seg.w || 1, H = seg.h || 1;
    const px = (q) => [q[0] * W, q[1] * H];
    const vis = (f, i) => f.p[i][2] >= 0.5;
    // Lado más visible (en una vista de perfil, el que está hacia la cámara).
    let vI = 0, vD = 0;
    seg.cuadros.forEach((f) => { vI += f.p[L.caderaI][2] + f.p[L.rodillaI][2] + f.p[L.tobilloI][2]; vD += f.p[L.caderaD][2] + f.p[L.rodillaD][2] + f.p[L.tobilloD][2]; });
    const S = vI >= vD ? { h: L.hombroI, m: L.munecaI, c: L.caderaI, r: L.rodillaI, t: L.tobilloI, p: L.pieI } : { h: L.hombroD, m: L.munecaD, c: L.caderaD, r: L.rodillaD, t: L.tobilloD, p: L.pieD };

    // Escala (metros por píxel): largo del cuerpo en metros (puntos 3D del modelo) / largo en la imagen,
    // en los cuadros donde la pierna se ve más larga (de pie o estirada: sin acortamiento).
    const muestras = [];
    seg.cuadros.forEach((f) => {
      if (![S.h, S.c, S.r, S.t].every((i) => vis(f, i))) return;
      const pxl = d2(px(f.p[S.h]), px(f.p[S.c])) + d2(px(f.p[S.c]), px(f.p[S.r])) + d2(px(f.p[S.r]), px(f.p[S.t]));
      const ml = d3(f.m[S.h], f.m[S.c]) + d3(f.m[S.c], f.m[S.r]) + d3(f.m[S.r], f.m[S.t]);
      if (pxl > 0 && ml > 0) muestras.push([pxl, ml]);
    });
    if (muestras.length < 5) return { error: 'cuerpo', tipo };
    muestras.sort((a, b) => b[0] - a[0]);
    const top = muestras.slice(0, Math.max(3, Math.round(muestras.length * 0.15)));
    const esc = med(top.map((x) => x[1] / x[0]));

    // Vista: de frente los hombros se ven anchos; de perfil, casi juntos.
    const anchos = seg.cuadros.filter((f) => vis(f, L.hombroI) && vis(f, L.hombroD) && vis(f, S.c)).map((f) => d2(px(f.p[L.hombroI]), px(f.p[L.hombroD])) / (d2(px(f.p[S.h]), px(f.p[S.c])) || 1));
    const vista = med(anchos) < 0.45 ? 'perfil' : 'frente';

    // Punto seguido, en metros (y hacia arriba), remuestreado a 30 Hz.
    // Barra: la muñeca más visible en toda la serie (de perfil, la otra queda tapada por el cuerpo o el disco).
    let wI = 0, wD = 0; seg.cuadros.forEach((f) => { wI += f.p[L.munecaI][2]; wD += f.p[L.munecaD][2]; });
    const mun = wI >= wD ? [L.munecaI, L.munecaD] : [L.munecaD, L.munecaI];
    // Si el disco se siguió por color en la mayoría de los cuadros, la barra es el centro del disco.
    const conDisco = T.punto === 'barra' && seg.cuadros.filter((f) => f.o).length >= seg.cuadros.length * 0.6;
    const punto = (f) => {
      if (conDisco) return f.o ? [f.o[0] * W, f.o[1] * H] : null;
      if (T.punto === 'barra') {
        const i = vis(f, mun[0]) ? mun[0] : f.p[mun[1]][2] >= 0.7 ? mun[1] : null;
        return i == null ? null : px(f.p[i]);
      }
      const ok = [L.caderaI, L.caderaD].filter((i) => vis(f, i));
      if (!ok.length) return null;
      const q = ok.map((i) => px(f.p[i]));
      return [q.reduce((s, x) => s + x[0], 0) / q.length, q.reduce((s, x) => s + x[1], 0) / q.length];
    };
    const crudo = seg.cuadros.map((f) => ({ t: f.t, q: punto(f), f })).filter((x) => x.q);
    if (crudo.length < 10) return { error: 'punto', tipo };
    // Mediana de 5 cuadros: quita saltos sueltos del marcador (una muñeca confundida un cuadro).
    const mx5 = crudo.map((c, i) => { const w = crudo.slice(Math.max(0, i - 2), i + 3); return [med(w.map((z) => z.q[0])), med(w.map((z) => z.q[1]))]; });
    crudo.forEach((c, i) => { c.q = mx5[i]; });
    const t0 = crudo[0].t, t1 = crudo[crudo.length - 1].t, dt = 1 / HZ;
    const ts = [], ys = [], xs = [], fr = [];
    let j = 0;
    for (let t = t0; t <= t1 + 1e-9; t += dt) {
      while (j < crudo.length - 2 && crudo[j + 1].t < t) j++;
      const a = crudo[j], b = crudo[Math.min(j + 1, crudo.length - 1)];
      if (b.t - a.t > 0.35 && t > a.t && t < b.t) { ts.push(t); ys.push(NaN); xs.push(NaN); fr.push(null); continue; } // hueco: no se inventa
      const u = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
      ts.push(t); ys.push(-(a.q[1] + (b.q[1] - a.q[1]) * u) * esc); xs.push((a.q[0] + (b.q[0] - a.q[0]) * u) * esc); fr.push(u < 0.5 ? a.f : b.f);
    }
    // Rellena huecos cortos para derivar; las repeticiones con huecos se descartan después.
    for (let i = 0; i < ys.length; i++) if (isNaN(ys[i])) { ys[i] = i ? ys[i - 1] : ys.find((x) => !isNaN(x)); xs[i] = i ? xs[i - 1] : xs.find((x) => !isNaN(x)); }
    // Suavizado: ventana de ±4 cuadros (0,27 s) para la velocidad y otra igual para la aceleración.
    const vy = deriv(ys, dt, 4), ay = deriv(vy, dt, 4);

    // Repeticiones: un tramo de subida desde un mínimo local hasta el máximo siguiente, con recorrido suficiente.
    const rango = Math.max(...ys) - Math.min(...ys);
    const umbral = Math.max(T.amp, rango * 0.35);
    const ext = []; // extremos alternados con histéresis
    let dir = 0, iMin = 0, iMax = 0;
    for (let i = 1; i < ys.length; i++) {
      if (ys[i] < ys[iMin]) iMin = i;
      if (ys[i] > ys[iMax]) iMax = i;
      if (dir >= 0 && ys[iMax] - ys[i] > umbral) { ext.push({ i: iMax, tipo: 'max' }); dir = -1; iMin = i; }
      else if (dir <= 0 && ys[i] - ys[iMin] > umbral) { ext.push({ i: iMin, tipo: 'min' }); dir = 1; iMax = i; }
    }
    if (dir === 1) ext.push({ i: iMax, tipo: 'max' });
    if (dir === -1) ext.push({ i: iMin, tipo: 'min' });

    // Tramos de subida [a: mínimo, b: máximo]. En el olímpico se mide el tirón: desde que la barra arranca
    // hasta que se frena para recibirla.
    const tramos = [];
    for (let k = 0; k < ext.length - 1; k++) if (ext[k].tipo === 'min' && ext[k + 1].tipo === 'max') tramos.push({ a: ext[k].i, b: ext[k + 1].i, prev: k > 0 && ext[k - 1].tipo === 'max' ? ext[k - 1].i : null });
    if (tipo === 'olimpico') {
      // Tirones: picos de velocidad > 0,8 m/s separados por al menos 1,5 s.
      tramos.length = 0;
      const picos = [];
      for (let i = 1; i < vy.length - 1; i++) if (vy[i] > 0.8 && vy[i] >= vy[i - 1] && vy[i] >= vy[i + 1]) {
        const u = picos[picos.length - 1];
        if (u != null && ts[i] - ts[u] < 1.5) { if (vy[i] > vy[u]) picos[picos.length - 1] = i; } else picos.push(i);
      }
      picos.forEach((p) => {
        let a = p; while (a > 0 && vy[a - 1] > 0.02) a--;
        let b = p; while (b < vy.length - 1 && vy[b + 1] > 0.02) b++;
        // Fin del tirón: cuando la barra pierde 3/4 de su velocidad máxima (ahí empieza la recepción).
        let c = p; while (c < b && vy[c] > 0.25 * vy[p]) c++;
        tramos.push({ a, b: Math.max(a + 1, c), prev: null });
      });
    }
    const n = ys.length, reps = [];
    for (const tr of tramos) {
      const a = tr.a, b = tr.b;
      // Inicio/fin de la subida: donde la velocidad supera / vuelve a bajar de 0,05 m/s.
      let s = a, e = b;
      while (s < b && vy[s] < 0.05) s++;
      while (e > s && vy[e] < 0.05) e--;
      if (e - s < 3) continue;
      // Una repetición cortada al principio o al final del video no se mide.
      if (s <= 1 || b >= n - 2) continue;
      const amp = ys[b] - ys[a], dur = ts[e] - ts[s];
      let ip = s; for (let i = s; i <= e; i++) if (vy[i] > vy[ip]) ip = i;
      let ia = s; for (let i = s; i <= ip; i++) if (ay[i] > ay[ia]) ia = i;
      const rep = { amp: r2(amp), dur: r2(dur), vm: r2((ys[e] - ys[s]) / (dur || 1)), vp: r2(vy[ip]), ap: r1(ay[ia]), tvp: r2(ts[ip] - ts[s]), t: r1(ts[s] - t0) };
      // Bajada previa (excéntrica): desde el máximo anterior.
      if (tr.prev != null) rep.baja = r2(ts[a] - ts[tr.prev]);
      // Ángulos en el punto más bajo (perfil): rodilla, cadera y tronco respecto a la vertical.
      const f = fr[a];
      if (vista === 'perfil') {
        const an = [];
        for (let i = Math.max(0, a - 3); i <= Math.min(n - 1, a + 3); i++) {
          const g = fr[i]; if (!g || ![S.h, S.c, S.r, S.t].every((q) => vis(g, q))) continue;
          const H_ = px(g.p[S.h]), C = px(g.p[S.c]), R = px(g.p[S.r]), Tb = px(g.p[S.t]);
          an.push([angulo(C, R, Tb), angulo(H_, C, R), Math.atan2(Math.abs(H_[0] - C[0]), Math.abs(C[1] - H_[1])) * 180 / Math.PI, C[1] - R[1]]);
        }
        if (an.length) {
          rep.rodilla = Math.round(med(an.map((x) => x[0]))); rep.cadera = Math.round(med(an.map((x) => x[1]))); rep.tronco = Math.round(med(an.map((x) => x[2])));
          if (tipo === 'sentadilla') rep.bajoParalelo = med(an.map((x) => x[3])) >= -0.02 * H;
        }
      }
      // Arriba: extensión de cadera (hip thrust y peso muerto).
      if (tipo === 'hipthrust' || tipo === 'muerto') {
        const an = [];
        for (let i = Math.max(0, b - 9); i <= Math.min(n - 1, b + 9); i++) { const g = fr[i]; if (g && [S.h, S.c, S.r].every((q) => vis(g, q))) an.push(angulo(px(g.p[S.h]), px(g.p[S.c]), px(g.p[S.r]))); }
        if (an.length >= 3) { an.sort((x, y) => y - x); rep.caderaArriba = Math.round(an[Math.min(2, an.length - 1)]); }
      }
      // Barra: cuánto se aleja hacia adelante o atrás durante la subida (cm).
      if (T.punto === 'barra') { let mx = 0; for (let i = s; i <= e; i++) mx = Math.max(mx, Math.abs(xs[i] - xs[s])); rep.barraHoriz = Math.round(mx * 100); }
      // Olímpico: máxima extensión de cadera durante el tirón (cerca de 180° = extensión completa).
      if (tipo === 'olimpico') {
        let mx = -1;
        for (let i = s; i <= Math.min(n - 1, e + 6); i++) { const g = fr[i]; if (g && [S.h, S.c, S.r].every((q) => vis(g, q))) mx = Math.max(mx, angulo(px(g.p[S.h]), px(g.p[S.c]), px(g.p[S.r]))); }
        if (mx > 0) rep.caderaExt = Math.round(mx);
      }
      // Balance (perfil): cuánto se mueve la cadera adelante/atrás respecto al medio del pie (cm).
      if (vista === 'perfil') {
        let lo = Infinity, hi = -Infinity;
        for (let i = s; i <= e; i++) { const g = fr[i]; if (!g || !vis(g, S.c) || !vis(g, S.t)) continue; const pie = (px(g.p[S.t])[0] + (vis(g, S.p) ? px(g.p[S.p])[0] : px(g.p[S.t])[0])) / 2; const dx = (px(g.p[S.c])[0] - pie) * esc; lo = Math.min(lo, dx); hi = Math.max(hi, dx); }
        if (isFinite(lo)) rep.balanceAP = Math.round((hi - lo) * 100);
      }
      // De frente: rodillas hacia dentro abajo (distancia entre rodillas / entre tobillos) y desnivel de la cadera.
      if (f && vista === 'frente' && [L.rodillaI, L.rodillaD, L.tobilloI, L.tobilloD, L.caderaI, L.caderaD].every((i) => vis(f, i))) {
        rep.rodillasTobillos = r2(d2(px(f.p[L.rodillaI]), px(f.p[L.rodillaD])) / (d2(px(f.p[L.tobilloI]), px(f.p[L.tobilloD])) || 1));
        rep.desnivelCadera = Math.round(Math.abs(px(f.p[L.caderaI])[1] - px(f.p[L.caderaD])[1]) * esc * 100);
        let lo = Infinity, hi = -Infinity;
        for (let i = s; i <= e; i++) { const g = fr[i]; if (!g || !vis(g, L.caderaI) || !vis(g, L.caderaD) || !vis(g, L.tobilloI) || !vis(g, L.tobilloD)) continue; const dx = ((px(g.p[L.caderaI])[0] + px(g.p[L.caderaD])[0]) - (px(g.p[L.tobilloI])[0] + px(g.p[L.tobilloD])[0])) / 2 * esc; lo = Math.min(lo, dx); hi = Math.max(hi, dx); }
        if (isFinite(lo)) rep.balanceML = Math.round((hi - lo) * 100);
      }
      reps.push(rep);
    }

    // Repeticiones con mucho menos recorrido que las demás (acomodarse, una parcial) no cuentan.
    if (reps.length >= 3) { const ma = med(reps.map((r) => r.amp)); for (let i = reps.length - 1; i >= 0; i--) if (reps[i].amp < 0.6 * ma) reps.splice(i, 1); }
    const vms = reps.map((r) => r.vm);
    const serie = {};
    if (vms.length >= 2) { const mejor = Math.max(...vms); serie.perdidaVel = Math.round((1 - vms[vms.length - 1] / mejor) * 100); }
    const cobertura = Math.round((crudo.length / Math.max(1, seg.cuadros.length)) * 100);
    const fps = r1(seg.cuadros.length / Math.max(0.1, seg.dur || (t1 - t0)));
    // Curva de velocidad para el gráfico (máx. 150 puntos).
    const paso = Math.max(1, Math.ceil(vy.length / 150));
    const curva = []; for (let i = 0; i < vy.length; i += paso) curva.push(r2(vy[i]));
    return { v: 1, tipo, punto: T.punto, objeto: T.punto === 'barra' ? (conDisco ? 'disco' : 'muneca') : 'cadera', vista, fps, cobertura, reps, serie, curva, dtCurva: r2(dt * paso) };
  }

  async function analizar(file, id, onProg) {
    const tipo = EJ[id];
    if (!tipo) return null;
    const seg = await seguir(file, onProg, { barra: TIPO[tipo].punto === 'barra' });
    return metricas(seg, tipo);
  }

  /* ---------- Saltos (tests) ----------
     Vertical: altura por tiempo de vuelo, h = g·t²/8 (el método de las apps de salto). No necesita escala:
     solo saber en qué cuadros los pies están en el aire. Horizontal: distancia de la punta del pie al
     despegar al talón más atrasado al caer, en metros con la estatura (o, sin ella, con la escala del modelo). */
  function saltos(seg, tipo, estatura) {
    if (!seg || !seg.cuadros || seg.cuadros.length < 10) return { error: 'cuerpo' };
    const W = seg.w || 1, H = seg.h || 1, cs = seg.cuadros;
    const v = (f, i) => f.p[i][2] >= 0.5;
    const Y = (f, i) => f.p[i][1] * H, X = (f, i) => f.p[i][0] * W;
    const PIES = [29, 30, 31, 32];
    // Punto más bajo de los pies en cada cuadro (y crece hacia abajo).
    const bajo = cs.map((f) => { const q = PIES.filter((i) => v(f, i)); return q.length >= 2 ? Math.max(...q.map((i) => Y(f, i))) : null; });
    const okb = bajo.filter((x) => x != null);
    if (okb.length < cs.length * 0.6) return { error: 'pies' };
    const pierna = med(cs.filter((f) => v(f, 23) && v(f, 27)).map((f) => d2([X(f, 23), Y(f, 23)], [X(f, 27), Y(f, 27)])));
    if (!(pierna > 0)) return { error: 'cuerpo' };
    // Cada vuelo es un pico de los pies (y mínima). El suelo de despegue y el de caída se buscan a cada lado:
    // se avanza mientras el pie siga bajando. Así no importa si la persona se
    // acerca o se aleja del teléfono y el suelo cambia de altura en la imagen.
    const idx = [], yy = [];
    bajo.forEach((y, i) => { if (y != null) { idx.push(i); yy.push(y); } });
    const umbral = pierna * 0.08, alza = pierna * 0.15, tol = Math.max(2, pierna * 0.01);
    const vuelos = [];
    let k = 1;
    while (k < yy.length - 1) {
      if (!(yy[k] <= yy[k - 1] && yy[k] <= yy[k + 1])) { k++; continue; }
      // Se baja desde el pico mientras el pie siga bajando; cerca del pico se tolera el ruido del marcador.
      const sigue = (q, r) => yy[r] > yy[q] + 0.5 || (yy[q] - yy[k] < alza && yy[r] >= yy[q] - tol);
      let a = k; while (a > 0 && sigue(a, a - 1) && cs[idx[k]].t - cs[idx[a - 1]].t <= 0.8) a--;
      let b = k; while (b < yy.length - 1 && sigue(b, b + 1) && cs[idx[b + 1]].t - cs[idx[k]].t <= 0.8) b++;
      // Pico chico (ruido o la cadencia de caminar): se sigue buscando.
      if (yy[a] - yy[k] < alza || yy[b] - yy[k] < alza) { k++; continue; }
      // Cruce del umbral a cada lado, con interpolación y corrección hasta el suelo con la velocidad del pie.
      const cruza = (lim, i0, i1, paso) => {
        for (let q = i0; q !== i1; q += paso) {
          const y0 = yy[q], y1 = yy[q + paso];
          if ((y0 - lim) * (y1 - lim) <= 0 && y0 !== y1) {
            const u = (y0 - lim) / (y0 - y1), ta = cs[idx[q]].t, tb = cs[idx[q + paso]].t, t = ta + (tb - ta) * u;
            const vel = Math.abs(y1 - y0) / Math.max(1e-3, Math.abs(tb - ta));
            return t - paso * Math.min(0.05, umbral / Math.max(1, vel));
          }
        }
        return null;
      };
      const t0 = cruza(yy[a] - umbral, a, k, 1), t1 = cruza(yy[b] - umbral, b, k, -1);
      if (t0 != null && t1 != null && t1 - t0 >= 0.15) vuelos.push({ i0: idx[a], i1: idx[b], t0, t1 });
      k = b + 1;
    }
    if (!vuelos.length) return { error: 'sin-vuelo' };
    const fps = r1(cs.length / Math.max(0.1, cs[cs.length - 1].t - cs[0].t));
    if (tipo === 'vertical') {
      // Más de 0,9 s «en el aire» no es un salto (subirse a un cajón, o un video en cámara lenta).
      // Menos de 0,25 s (≈ 8 cm) es un paso de carrera o un rebote, no un intento.
      const intentos = vuelos.filter((x) => x.t1 - x.t0 <= 0.9 && x.t1 - x.t0 >= 0.25).map((x) => ({ t: r1(x.t0), vuelo: Math.round((x.t1 - x.t0) * 1000) / 1000, cm: r1(9.81 * (x.t1 - x.t0) ** 2 / 8 * 100) }));
      if (!intentos.length) return { error: 'lenta' };
      const mejor = intentos.reduce((a, b) => (b.cm > a.cm ? b : a));
      return { tipo, fps, intentos, mejor: mejor.cm };
    }
    // Horizontal: escala con la estatura (talón → nariz ≈ 88 % de la estatura) o con los puntos 3D del modelo.
    let esc = null, fuente = 'modelo';
    const pre = cs.slice(0, vuelos[0].i0 + 1);
    if (estatura > 100 && estatura < 230) {
      const hs = pre.filter((f) => v(f, 0) && (v(f, 29) || v(f, 30))).map((f) => Math.max(...[29, 30].filter((i) => v(f, i)).map((i) => Y(f, i))) - Y(f, 0)).sort((a, b) => b - a);
      const top = hs.slice(0, Math.max(3, Math.round(hs.length * 0.2)));
      if (top.length >= 3) { esc = (0.88 * estatura / 100) / med(top); fuente = 'estatura'; }
    }
    if (!esc) {
      const r = [];
      pre.forEach((f) => { [[23, 25, 27], [24, 26, 28]].forEach(([c, k, a]) => { if (v(f, c) && v(f, k) && v(f, a)) { const pxl = d2([X(f, c), Y(f, c)], [X(f, k), Y(f, k)]) + d2([X(f, k), Y(f, k)], [X(f, a), Y(f, a)]); const ml = d3(f.m[c], f.m[k]) + d3(f.m[k], f.m[a]); if (pxl > 0) r.push([pxl, ml]); } }); });
      if (r.length < 3) return { error: 'cuerpo' };
      r.sort((a, b) => b[0] - a[0]);
      esc = med(r.slice(0, Math.max(3, Math.round(r.length * 0.2))).map((x) => x[1] / x[0]));
    }
    const intentos = [];
    vuelos.forEach((x) => {
      const fA = cs[x.i0], fB = cs[x.i1];
      const cad = (f) => (v(f, 23) && v(f, 24) ? (X(f, 23) + X(f, 24)) / 2 : v(f, 23) ? X(f, 23) : v(f, 24) ? X(f, 24) : null);
      const ca = cad(fA), cb = cad(fB);
      if (ca == null || cb == null) return;
      const dir = Math.sign(cb - ca) || 1;
      // Despegue: la punta del pie más adelantada en el último cuadro en el suelo.
      const puntas = [31, 32].filter((i) => v(fA, i)).map((i) => X(fA, i) * dir);
      if (!puntas.length) return;
      const despegue = Math.max(...puntas);
      // Caída: el talón más atrasado cuando ya está estable (0,3 a 0,9 s después de caer).
      const est = cs.filter((f) => f.t >= x.t1 + 0.3 && f.t <= x.t1 + 0.9);
      const talones = (est.length ? est : [fB]).map((f) => { const q = [29, 30].filter((i) => v(f, i)).map((i) => X(f, i) * dir); return q.length ? Math.min(...q) : null; }).filter((z) => z != null);
      if (!talones.length) return;
      const cm = Math.round((med(talones) - despegue) * esc * 100);
      if (cm > 20) intentos.push({ t: r1(x.t0), cm, vuelo: Math.round((x.t1 - x.t0) * 1000) / 1000 });
    });
    if (!intentos.length) return { error: 'sin-vuelo' };
    if (intentos.some((x) => x.vuelo > 1.5)) return { error: 'lenta' };
    const mejor = intentos.reduce((a, b) => (b.cm > a.cm ? b : a));
    return { tipo, fps, intentos, mejor: mejor.cm, escala: fuente };
  }
  async function analizarSalto(file, tipo, estatura, onProg) {
    // Se mide cada cuadro del video (hasta 60 por segundo) aunque tarde un poco más.
    const seg = await seguir(file, onProg, { objetivo: 60, espera: 90 });
    return saltos(seg, tipo, estatura);
  }

  window.Biomec = { tipoDe: (id) => EJ[id] || null, TIPO, cargar, seguir, metricas, analizar, saltos, analizarSalto };
})();
