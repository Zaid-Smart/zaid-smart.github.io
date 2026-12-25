'use strict';
/* =====================================================================
   ZaidSmart · la puerta de los paneles
   Aquí no hay contraseñas ni datos. Quién puede entrar lo decide el servidor (Firebase), y los paneles no están en esta web:
   se los da el servidor a quien tiene permiso, cuando ya ha dejado apuntada su entrada.
   ===================================================================== */
(() => {
  const PROYECTO = 'zaidsmart-paneles', CLAVE = 'AIzaSyDNbzHak18mbRyovFOePyNoFT_YXqsOWGs', CARTERO = 'https://script.google.com/macros/s/AKfycbwPf6p3XlNqF-qj-FJhORc1S63sSP9nnIZ0CzLULpby8zQo-W4I_ASOKdM-vdd0M2T6SA/exec';        // no son secretos: solo dicen a qué proyecto se pregunta y a quién se le piden los correos
  const CORREO = 'zaidsmart.dev@gmail.com', AQUI = location.origin + location.pathname, H = 3600e3;
  const RAIZ = `projects/${PROYECTO}/databases/(default)/documents`, FICHAS = 'https://firestore.googleapis.com/v1/' + RAIZ;
  const $ = (id) => document.getElementById(id), pagina = document.documentElement;
  const de64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const azar = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => x.toString(16).padStart(2, '0')).join('');

  // ---------- hablar con el servidor ----------

  const ERROR = (clase, codigo) => Object.assign(new Error(codigo || clase), { clase, codigo });
  const CLASES = {
    INVALID_LOGIN_CREDENTIALS: 'mal', INVALID_PASSWORD: 'mal', EMAIL_NOT_FOUND: 'mal', INVALID_EMAIL: 'mal', TOO_MANY_ATTEMPTS_TRY_LATER: 'muchos', RESET_PASSWORD_EXCEED_LIMIT: 'muchos', QUOTA_EXCEEDED: 'lleno', RESOURCE_EXHAUSTED: 'lleno',
    USER_DISABLED: 'sin', PERMISSION_DENIED: 'sin', NOT_FOUND: 'nada', UNAUTHENTICATED: 'fuera', TOKEN_EXPIRED: 'fuera', USER_NOT_FOUND: 'fuera', INVALID_REFRESH_TOKEN: 'fuera', INVALID_ID_TOKEN: 'fuera',
    EXPIRED_OOB_CODE: 'enlace', INVALID_OOB_CODE: 'enlace', WEAK_PASSWORD: 'corta', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'corta'
  };
  async function pide(direccion, op) {
    let r, j; try { r = await fetch(direccion, { credentials: 'omit', cache: 'no-store', ...op }); j = await r.json(); } catch { throw ERROR('red'); }
    const e = (Array.isArray(j) ? j[0] : j)?.error; if (r.ok && !e) return j;
    const codigo = String(e?.message || '').split(/[ :]/)[0]; throw ERROR(CLASES[codigo] || CLASES[e?.status] || 'otro', CLASES[codigo] ? codigo : e?.message || String(r.status));
  }
  const manda = (cuerpo, mas) => ({ method: 'POST', headers: { 'Content-Type': 'application/json', ...mas }, body: JSON.stringify(cuerpo) });
  const cuentas = (que, cuerpo) => pide(`https://identitytoolkit.googleapis.com/v1/accounts:${que}?key=${CLAVE}`, manda(cuerpo, { 'X-Firebase-Locale': 'es' }));
  /** El correo con el enlace para poner la contraseña. Al acabar, su botón «Continuar» vuelve aquí. */
  const correoClave = (correo) => { const c = { requestType: 'PASSWORD_RESET', email: correo }; return cuentas('sendOobCode', { ...c, continueUrl: AQUI + '?lista' }).catch((e) => { if (/CONTINUE|DOMAIN/.test(e.codigo)) return cuentas('sendOobCode', c); throw e; }); };
  /** El programa que manda nuestros correos desde el Gmail de ZaidSmart. Si falla, quien lo llama tiene siempre otro camino. */
  async function cartero(que, datos) {
    if (!CARTERO) throw ERROR('otro');
    const r = await fetch(CARTERO, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ que, ...datos }), signal: AbortSignal.timeout(30e3) }).then((x) => x.json());
    if (!r.bien) throw ERROR(r.error || 'otro'); return r;
  }

  // Las fichas de Firestore, a objetos normales y al revés
  const v = (x) => x instanceof Date ? { timestampValue: x.toISOString() } : Array.isArray(x) ? { arrayValue: { values: x.map(v) } } : typeof x === 'boolean' ? { booleanValue: x } : { stringValue: String(x) };
  const deV = (x) => 'timestampValue' in x ? new Date(x.timestampValue) : 'arrayValue' in x ? (x.arrayValue.values || []).map(deV) : 'integerValue' in x ? +x.integerValue : Object.values(x)[0];
  const de = (d) => ({ id: d.name.split('/').pop(), ...Object.fromEntries(Object.entries(d.fields || {}).map(([k, x]) => [k, deV(x)])) });
  /** Un cambio en una ficha. «hora»: el campo que pone el servidor con su reloj. «solo»: los campos que se tocan. */
  const cambio = (ruta, campos, { hora, solo, existe } = {}) => ({
    update: { name: RAIZ + '/' + ruta, fields: Object.fromEntries(Object.entries(campos).map(([k, x]) => [k, v(x)])) }, ...(solo && { updateMask: { fieldPaths: Object.keys(campos) } }),
    ...(existe !== undefined && { currentDocument: { exists: existe } }), ...(hora && { updateTransforms: [{ fieldPath: hora, setToServerValue: 'REQUEST_TIME' }] })
  });

  // ---------- la sesión ----------
  // Se guarda la llave que da el servidor, nunca la contraseña: en la pestaña (12 horas como mucho) o, si se marca, en el aparato (30 días).

  const GUARDA = 'zaidsmart-paneles', CAJONES = [['sessionStorage', 12 * H], ['localStorage', 720 * H]];
  let llave = null, sesion = null, renovando = null;
  function guardada() {
    for (const [c, dura] of CAJONES) try { const g = JSON.parse(window[c].getItem(GUARDA)); if (g && Date.now() - g.desde < dura) return { ...g, cajon: c }; window[c].removeItem(GUARDA); } catch { /* sin almacenamiento: se pide cada vez */ }
    return null;
  }
  function recuerda(s) { sesion = s; try { window[s.cajon].setItem(GUARDA, JSON.stringify({ r: s.r, desde: s.desde })); } catch { /* igual */ } }
  function olvida() { llave = sesion = null; for (const [c] of CAJONES) try { window[c].removeItem(GUARDA); window[c].removeItem(GUARDA + '-dentro'); } catch { /* igual */ } }
  function toma(t) {
    const d = JSON.parse(new TextDecoder().decode(de64(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))));
    llave = { t, hasta: Date.now() + 50 * 60e3, correo: d.email, comprobado: d.email_verified === true };
  }
  async function token() {
    if (llave && Date.now() < llave.hasta) return llave.t;
    renovando ||= pide('https://securetoken.googleapis.com/v1/token?key=' + CLAVE, { method: 'POST', body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: sesion.r }) })
      .then((j) => { toma(j.id_token); if (j.refresh_token && j.refresh_token !== sesion.r) recuerda({ ...sesion, r: j.refresh_token }); }).finally(() => { renovando = null; });
    await renovando; return llave.t;
  }
  const fichas = async (metodo, ruta, cuerpo) => { const quien = { Authorization: 'Bearer ' + await token() }; return pide(FICHAS + ruta, cuerpo ? { ...manda(cuerpo, quien), method: metodo } : { method: metodo, headers: quien }); };
  const escribe = (...cambios) => fichas('POST', ':commit', { writes: cambios });

  /** Fuera: se olvida la llave, se tapa la página y se vacía al irse, para que el botón «atrás» no vuelva a enseñar nada. */
  function sal() { olvida(); pagina.style.display = 'none'; addEventListener('pagehide', () => document.body.replaceChildren()); location.replace(location.pathname); }
  addEventListener('pageshow', (e) => { if (e.persisted && pagina.dataset.dentro && !guardada()) sal(); });

  // ---------- entrar ----------

  const miFicha = () => fichas('GET', '/personas/' + encodeURIComponent(llave.correo)).then(de);

  /** Deja apuntada la entrada. Sin esto, el servidor no da el panel. */
  function apunta(panel) {
    const id = azar(12);
    return escribe(cambio('entradas/' + id, { correo: llave.correo, panel, aparato: matchMedia('(pointer: coarse)').matches ? 'movil' : 'ordenador' }, { hora: 'cuando', existe: false }), cambio('personas/' + llave.correo, { entrada: id }, { hora: 'ultima', solo: true, existe: true }));
  }

  async function trae(panel, otraVez) {
    const m = de(await fichas('GET', '/paneles/' + panel)), partes = await Promise.all(Array.from({ length: m.trozos }, (_, i) => fichas('GET', `/paneles/${panel}/trozos/${m.version}-${i}`))).catch((e) => { if (e.clase === 'nada' && !otraVez) return null; throw e; });
    if (!partes) return trae(panel, true);              // justo ahora se estaba subiendo uno nuevo
    return JSON.parse(await new Response(new Blob(partes.map((p) => de64(p.fields.d.bytesValue))).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }

  async function pasa(nueva) {
    await token();
    const yo = await miFicha().catch((e) => { throw e.clase === 'sin' && llave && !llave.comprobado ? ERROR('comprueba') : e; });
    const suyos = yo.activo ? [...(yo.manda ? ['gestion'] : []), ...yo.paneles] : [], pedido = new URLSearchParams(location.search).get('panel'), panel = suyos.includes(pedido) ? pedido : suyos[0];
    if (!panel) throw ERROR('sin');
    const apuntar = nueva || !(yo.ultima > Date.now() - 11 * H); if (apuntar) await apunta(panel);
    const p = await trae(panel).catch(async (e) => { if (e.clase !== 'sin' || apuntar) throw e; await apunta(panel); return trae(panel); });      // por si el reloj de este aparato va mal
    await monta(p, panel, yo);
  }

  /** Quita la puerta y pone el panel en la misma página. */
  async function monta(p, panel, yo) {
    if (/^#(pedir$|e=)/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    document.querySelectorAll((p.base ? '' : 'link[rel="stylesheet"], ') + 'link[rel="preload"], style, meta[name="theme-color"]').forEach((e) => e.remove());
    document.querySelector('meta[name="viewport"]').content = 'width=device-width, initial-scale=1';
    pagina.className = p.base ? 'dia' : ''; pagina.dataset.dentro = '1'; document.title = p.titulo; try { sessionStorage.setItem(GUARDA + '-dentro', '1'); } catch { /* igual */ }
    const nuevo = (que, mas, ...dentro) => { const e = Object.assign(document.createElement(que), mas); e.append(...dentro); return e; };
    [...p.css, ...(p.base ? [] : ['.zs-acceso{float:right;margin-left:16px}.demo .zs-acceso :is(a,button){display:inline-block;color:inherit;text-decoration:underline;margin:-12px 0 -12px 14px;padding:12px 0;font-weight:600}@media(max-width:860px){.zs-acceso span{display:none}}'
      /* en móviles de 360 px o menos, el botón «×10» del panel se salía por la derecha */
      + '@media(max-width:380px){.barra{padding-left:12px;padding-right:12px}.mandos select{width:88px}}@media(max-width:350px){#reloj{display:none}}'])].forEach((t) => document.head.append(nuevo('style', { textContent: t })));
    document.body.innerHTML = p.cuerpo;
    if (panel === 'gestion') window.ZS = { yo, correo: llave.correo, fichas, escribe, cambio, cuentas, correoClave, cartero: async (que, datos) => cartero(que, { ...datos, llave: await token() }), de, v, RAIZ, AQUI, azar, sal };
    else (document.querySelector('.demo') || document.body).append(nuevo('span', { className: 'zs-acceso' }, nuevo('span', {}, yo.entidad || ''), ...(yo.manda ? [nuevo('a', { href: location.pathname }, 'Gestión')] : []), nuevo('button', { type: 'button', onclick: sal }, 'Salir')));
    if (!p.base && innerWidth <= 860) for (const o of document.querySelectorAll('#hora option')) o.textContent = o.textContent.replace(/^a las | mismo$/g, '');      // en el móvil no cabían: «ahora», «14:15»
    for (const t of p.js) {
      const s = document.createElement('script'), dir = URL.createObjectURL(new Blob([t], { type: 'text/javascript' }));
      await new Promise((bien, mal) => { s.onload = bien; s.onerror = mal; s.src = dir; document.body.append(s); });
      URL.revokeObjectURL(dir);
    }
    setInterval(() => { if (!guardada() && sesion) sal(); }, 30e3);
    // si mientras tanto le quitan el acceso, se cierra solo
    setInterval(() => { if (!document.hidden) miFicha().then((f) => { if (!f.activo) sal(); }, (e) => { if (/^(sin|nada|fuera)$/.test(e.clase)) sal(); }); }, 10 * 60e3);
  }

  // ---------- la página ----------

  const TRIANGULO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/></svg>', VISTO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" d="M4 12.5l5.2 5.2L20 7"/></svg>';
  const DICE = {
    mal: 'El correo o la contraseña no son correctos. Si aún no la has puesto, hazlo aquí abajo.', red: 'Sin conexión. Inténtalo otra vez.', muchos: 'Demasiados intentos. Espera unos minutos o pon otra contraseña.', lleno: 'Ahora mismo no se puede. Prueba más tarde.',
    sin: 'Tu cuenta no tiene acceso. Pídelo aquí abajo.', fuera: 'Por seguridad, entra otra vez.', enlace: 'Ese enlace ya no vale. Pide otro.', usado: 'Ese enlace ya no vale. Si ya pusiste tu contraseña, entra aquí. Si no, pide otro a ZaidSmart.', corta: 'Tiene que ser más larga: 10 letras o más.',
    comprueba: 'Falta comprobar que el correo es tuyo. Te acabamos de mandar un enlace: ábrelo y vuelve a entrar.', viejo: 'Este navegador es antiguo y no puede abrir el panel. Actualízalo o prueba con otro.', otro: 'No se ha podido abrir. Recarga la página e inténtalo otra vez.'
  };
  function dice(donde, texto, campo, bien) {
    document.querySelectorAll('input').forEach((i) => i.removeAttribute('aria-invalid'));
    donde.hidden = !texto; donde.classList.toggle('bien', !!bien); donde.innerHTML = texto ? (bien ? VISTO : TRIANGULO) + '<span></span>' : ''; if (texto) donde.lastChild.textContent = texto;
    if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.focus(); }
  }
  const abriendo = (si) => pagina.classList.toggle('abriendo', si), correoDe = (campo) => campo.value.normalize('NFKC').trim().toLowerCase(), esCorreo = (c) => c.length <= 120 && /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(c);

  async function entra(consigue, nueva) {
    const boton = document.querySelector('#entrar [type="submit"]'), clave = $('clave');
    try {
      if (!window.DecompressionStream) throw ERROR('viejo');
      boton.disabled = true; boton.textContent = 'Comprobando…';
      await consigue(); abriendo(true); await pasa(nueva); clave.value = '';
    } catch (e) {
      let clase = DICE[e.clase] ? e.clase : e.clase === 'nada' ? 'sin' : 'otro'; if (clase === 'otro') console.error(e);
      if (pagina.dataset.dentro) { olvida(); location.reload(); return; }
      if (clase === 'comprueba') await token().then((t) => cuentas('sendOobCode', { requestType: 'VERIFY_EMAIL', idToken: t })).catch((x) => { clase = x.clase === 'muchos' ? 'muchos' : 'otro'; });
      if (clase !== 'red') olvida(); else if (guardada()) addEventListener('online', () => location.reload(), { once: true });      // ya estaba dentro: cuando vuelva la conexión, sigue
      abriendo(false); boton.disabled = false; boton.textContent = 'Entrar';
      dice($('fallo'), DICE[clase], clase === 'mal' ? clave : null); if (clase === 'mal') clave.select();
    }
  }
  const conClave = (correo, clave, cajon) => async () => { const j = await cuentas('signInWithPassword', { email: correo, password: clave, returnSecureToken: true }); toma(j.idToken); recuerda({ r: j.refreshToken, desde: Date.now(), cajon }); };

  function empieza() {
    const entrar = $('entrar'), pedir = $('peticion'), nueva = $('nueva'), usuario = $('usuario'), clave = $('clave'), busca = new URLSearchParams(location.search);

    // Metida dentro de otra web, no se pide la contraseña: podría ser una trampa.
    if (self !== top) { entrar.innerHTML = '<h2>Panel privado.</h2><p><a class="enlace" target="_blank" rel="noopener">Ábrelo en su propia ventana</a></p>'; entrar.querySelector('a').href = location.href; return; }

    const pon = (cual, foco) => {
      for (const f of [entrar, pedir, nueva]) f.hidden = f !== cual;
      if (foco) { history.replaceState(null, '', location.pathname + (cual === pedir ? '#pedir' : '')); cual.querySelector('h2').focus({ preventScroll: true }); }
    };

    entrar.addEventListener('submit', (e) => {
      e.preventDefault(); const c = correoDe(usuario);
      if (!c) return dice($('fallo'), 'Escribe tu correo.', usuario);
      if (!clave.value) return dice($('fallo'), 'Escribe tu contraseña.', clave);
      if (!esCorreo(c)) return dice($('fallo'), 'Escribe tu correo entero, con la @.', usuario);
      dice($('fallo'), ''); entra(conClave(c, clave.value, $('seguir').checked ? 'localStorage' : 'sessionStorage'), true);
    });
    document.querySelectorAll('.ver').forEach((b) => b.addEventListener('click', () => {
      const campo = b.previousElementSibling, oculta = campo.type === 'password'; campo.type = oculta ? 'text' : 'password'; b.textContent = oculta ? 'Ocultar' : 'Ver'; b.setAttribute('aria-label', b.textContent + ' la contraseña');
    }));
    $('olvido').addEventListener('click', async () => {
      const c = correoDe(usuario), b = $('olvido'); if (!esCorreo(c)) return dice($('fallo'), 'Escribe arriba tu correo y vuelve a pulsar.', usuario);
      const antes = b.textContent; b.disabled = true; b.textContent = 'Un momento…'; dice($('fallo'), '');      // nuestro correo tarda unos 4 segundos en salir
      // Primero, nuestro correo. Si no sale, el automático de Google, que suele caer en spam. Si esa cuenta no existe, se dice lo mismo.
      const [mal, spam] = await cartero('olvido', { correo: c }).then(() => ['', 'Si no lo ves, mira en spam.'], (x) => x.clase === 'muchos' ? ['Ya te hemos mandado varios. Mira en spam o espera una hora.'] : correoClave(c).then(() => ['', 'Mira en spam: suele caer ahí.'], (e) => [e.clase === 'mal' ? '' : DICE[e.clase] || DICE.otro, 'Mira en spam: suele caer ahí.']));
      b.textContent = antes; dice($('fallo'), mal || `Si ${c} tiene acceso, le acaba de llegar un correo para poner su contraseña. El enlace dura una hora. ${spam}`, null, !mal);
      setTimeout(() => { b.disabled = false; }, 8000);
    });

    // Pedir acceso: la petición queda guardada para que la vea ZaidSmart, y además sale un correo ya escrito, desde el suyo.
    const datos = () => ({ nombre: $('nombre').value.trim().slice(0, 80), entidad: $('entidad').value.trim().slice(0, 120), correo: correoDe($('correo')) });
    const mensaje = ({ nombre, entidad, correo }) => ({ asunto: 'Acceso al panel de ZaidMove: ' + entidad, cuerpo: ['Hola ZaidSmart,', '', 'Me gustaría entrar en el panel de ZaidMove.', '', 'Nombre: ' + nombre, 'Ayuntamiento o empresa: ' + entidad, 'Correo: ' + correo, '', 'Un saludo.', '', '--', 'Para ZaidSmart: la petición te espera en ' + AQUI].join('\r\n') });
    const enlaces = () => {
      const m = mensaje(datos()), a = encodeURIComponent(m.asunto), c = encodeURIComponent(m.cuerpo);
      $('mandar').href = `mailto:${CORREO}?subject=${a}&body=${c}`; $('gmail').href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CORREO)}&su=${a}&body=${c}`;
    };
    const completo = (e) => {
      const d = datos(), falta = !d.nombre ? ['nombre', 'Escribe tu nombre.'] : !d.entidad ? ['entidad', 'Escribe de qué ayuntamiento o empresa eres.'] : !esCorreo(d.correo) ? ['correo', 'Escribe tu correo oficial.'] : null;
      if (falta) { e.preventDefault(); dice($('falta'), falta[1], $(falta[0])); return null; }
      dice($('falta'), ''); return d;
    };
    pedir.addEventListener('input', () => { enlaces(); $('despues').hidden = true; $('mandar').hidden = false; }); enlaces();
    pedir.addEventListener('submit', (e) => { e.preventDefault(); if (completo(e)) $('mandar').click(); });
    $('mandar').addEventListener('click', (e) => {
      const d = completo(e); if (!d) return;
      pide(`${FICHAS}:commit?key=${CLAVE}`, { ...manda({ writes: [cambio('peticiones/' + d.correo, { nombre: d.nombre, entidad: d.entidad }, { hora: 'cuando', existe: false })] }), keepalive: true }).catch(() => { /* ya la había pedido, o sin conexión: queda el correo */ });
      $('mandar').hidden = true; $('despues').hidden = false; $('despues').querySelector('b').textContent = d.correo; $('despues').focus({ preventScroll: true });
    });
    $('copiar').addEventListener('click', async () => {
      const m = mensaje(datos()), b = $('copiar');
      try { await navigator.clipboard.writeText(`Para: ${CORREO}\r\nAsunto: ${m.asunto}\r\n\r\n${m.cuerpo}`); b.textContent = '¡Copiado!'; } catch { b.textContent = CORREO; }
      setTimeout(() => { b.textContent = 'Copiar mensaje'; }, 2200);
    });
    $('a-pedir').addEventListener('click', () => pon(pedir, true)); $('a-entrar').addEventListener('click', () => pon(entrar, true));

    // Poner la contraseña. Se llega con el enlace que manda ZaidSmart (#e=…) o con el del correo, si se ha olvidado.
    const guardar = nueva.querySelector('[type="submit"]'); let pasos = null;
    /** Abre el formulario cuando ya se sabe de quién es el enlace. «guarda»: cómo se guarda la que elija. «luego»: lo que se hace al entrar. */
    const pideClave = (correo, titulo, texto, guarda, luego = () => {}) => { pasos = { correo, guarda, luego }; nueva.querySelector('h2').textContent = titulo; $('de-quien').textContent = texto; $('suyo').value = correo; guardar.disabled = false; };
    const noVale = (clase) => { history.replaceState(null, '', location.pathname); pon(entrar); dice($('fallo'), DICE[clase] || DICE.otro); };
    nueva.addEventListener('submit', async (e) => {
      e.preventDefault(); const c = $('clave-nueva'); if (!pasos) return; const { correo, guarda, luego } = pasos;
      if (c.value.length < 10) return dice($('mal-nueva'), DICE.corta, c);
      guardar.disabled = true; dice($('mal-nueva'), '');
      try { await guarda(c.value); } catch (x) { guardar.disabled = false; if (x.clase !== 'usado') return dice($('mal-nueva'), DICE[x.clase] || DICE.otro); usuario.value = correo; return noVale('usado'); }
      history.replaceState(null, '', location.pathname); usuario.value = correo; pon(entrar); entra(async () => { await conClave(correo, c.value, 'sessionStorage')(); luego(); }, true);
    });
    /** El enlace de ZaidSmart: lleva a una ficha que solo puede abrir quien lo tiene. Vale unos días y una sola vez. */
    async function invitado(id) {
      pasos = null; guardar.disabled = true; pon(nueva); let i;
      try { if (!/^[0-9a-f]{32}$/.test(id)) throw ERROR('usado'); i = de(await pide(`${FICHAS}/invitaciones/${id}?key=${CLAVE}`)); } catch (e) {
        if (e.clase === 'red') { pon(entrar); addEventListener('online', () => location.reload(), { once: true }); return dice($('fallo'), DICE.red); }
        noVale('usado'); const g = guardada(); if (g) sigue(g); return;      // quien ya la puso y vuelve a tocar el enlace: si seguía dentro, pasa
      }
      pideClave(i.correo, `Hola, ${i.nombre.split(' ')[0]}.`, `Pon tu contraseña. Entrarás con ella y con tu correo, ${i.correo}.`, async (clave) => {
        const j = await cuentas('signInWithPassword', { email: i.correo, password: i.clave, returnSecureToken: true }).catch((e) => { throw e.clase === 'mal' ? ERROR('usado') : e; });
        await cuentas('update', { idToken: j.idToken, password: clave, returnSecureToken: false });
      }, () => { fichas('DELETE', '/invitaciones/' + id).catch(() => { /* ya no vale; la gestión la recoge */ }); });
    }
    const sigue = (g) => { let dentro = false; try { dentro = !!sessionStorage.getItem(GUARDA + '-dentro'); } catch { /* igual */ } entra(async () => { sesion = g; }, !dentro); };
    const segunEnlace = () => { const e = /^#e=(.*)$/.exec(location.hash); if (e) invitado(e[1]); else pon(location.hash === '#pedir' ? pedir : entrar); return !!e; };

    // Los del correo de Google, si llegan hasta aquí: poner la contraseña o comprobar que el correo es suyo
    const codigo = busca.get('oobCode'), modo = codigo && busca.get('mode');
    if (modo) history.replaceState(null, '', location.pathname);
    addEventListener('hashchange', () => { if (!pagina.dataset.dentro) segunEnlace(); });
    if (modo === 'resetPassword') {
      guardar.disabled = true; pon(nueva);
      cuentas('resetPassword', { oobCode: codigo }).then((j) => pideClave(j.email, 'Pon tu contraseña.', j.email, (clave) => cuentas('resetPassword', { oobCode: codigo, newPassword: clave })), (e) => noVale(e.clase));
      return;
    }
    if (segunEnlace()) return;
    if (modo) { cuentas('update', { oobCode: codigo }).then(() => dice($('fallo'), 'Correo comprobado. Ya puedes entrar.', null, true), (e) => dice($('fallo'), DICE[e.clase] || DICE.otro)); return; }
    if (busca.has('lista')) { history.replaceState(null, '', location.pathname); dice($('fallo'), 'Contraseña puesta. Ya puedes entrar.', null, true); return; }

    const g = guardada(); if (g) sigue(g);
  }

  if (guardada() && self === top && !/[?&](oobCode|lista)\b/.test(location.search) && !/^#e=/.test(location.hash)) abriendo(true);              // al recargar estando dentro no se llega a ver el formulario
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empieza); else empieza();
})();
