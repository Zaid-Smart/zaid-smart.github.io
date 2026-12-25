/* =====================================================================
   ZaidSmart · comportamiento común a todas las páginas
   Se carga con <script src="…/assets/site.js"></script> ANTES del script de la página.
   Hace: menú que se vuelve sólido al bajar, el año del pie (#year), el botón «Copiar correo»
   (#copiar), los enlaces a[data-asunto], que los enlaces a una sección caigan en su sitio y el paso suave de una página a otra.
   Deja disponible CORREO para los scripts de cada página.
   ===================================================================== */
const CORREO = "zaidsmart.dev@gmail.com";
(() => {
  /* menú (como mucho una vez por imagen) */
  const nav = document.getElementById("nav");
  let pendiente = false;
  const pintar = () => { pendiente = false; if (nav) nav.classList.toggle("solid", scrollY > 24); };
  const onScroll = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* cada página, en su sitio. Al terminar de cargar (y otra vez con las letras puestas) se recoloca, salvo que ya se haya tocado:
     - enlace a una sección (…#comparar): el navegador salta nada más abrir y, si luego cambia la altura de lo de arriba, se queda desviado
     - volver atrás o recargar: con mala cobertura, Safari se coloca antes de que la página tenga su altura y cae lejos de donde estabas */
  const nv = performance.getEntriesByType && performance.getEntriesByType("navigation")[0], iba = history.state && history.state.y, seccion = location.hash.slice(1);
  let quieta = 0, colocando = false;      /* mientras se coloca no se apunta nada: en un móvil lento la página se paraba a medias y olvidaba adónde iba */
  const alCargar = colocar => {
    let tocada = false; colocando = true;
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(t => addEventListener(t, () => { tocada = true; colocando = false; }, { once: true, passive: true }));
    const ya = () => { if (!tocada) colocar(); };
    const fin = () => requestAnimationFrame(() => { ya(); colocando = false; clearTimeout(quieta); quieta = setTimeout(apuntar, 220); });
    addEventListener("load", () => { setTimeout(ya, 40); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fin); else setTimeout(fin, 60); });
  };
  if (nv && nv.type !== "navigate") { if (typeof iba === "number") alCargar(() => { if (Math.abs(scrollY - iba) > 80) scrollTo({ top: iba, behavior: "instant" }); }); }
  else if (seccion) alCargar(() => { const e = document.getElementById(seccion.startsWith("p-") ? "proyectos" : seccion); if (e) e.scrollIntoView({ behavior: "instant" }); });
  /* al quedarse quieta la página, el historial del navegador apunta por dónde ibas; y si te has alejado de la sección del enlace, la dirección suelta su #sección
     (si no, al volver Safari salta a ella). Los #p-… de la portada se quedan: dicen qué proyecto está abierto */
  let yendo = 0;      /* al tocar un enlace la página baja sola: hasta que llega (o se toca la pantalla) la dirección se deja como está */
  const voy = () => { yendo = performance.now() + 2500; };
  addEventListener("hashchange", voy); addEventListener("click", e => { if (e.target.closest && e.target.closest('a[href^="#"]')) voy(); });
  ["wheel", "touchstart"].forEach(t => addEventListener(t, () => { yendo = 0; }, { passive: true }));
  const apuntar = () => {
    if (colocando) return;
    const id = location.hash.slice(1), e = id && !id.startsWith("p-") && document.getElementById(id), y = e ? e.getBoundingClientRect().top : 0;
    /* la última sección no puede subir hasta arriba: con la página abajo del todo, también se está en ella */
    const lejos = y < -120 || (y > innerHeight * .45 && scrollY + innerHeight < document.documentElement.scrollHeight - 4);
    if (lejos && performance.now() < yendo) { clearTimeout(quieta); quieta = setTimeout(apuntar, 260); return; }
    try { history.replaceState({ ...history.state, y: Math.round(scrollY) }, "", lejos ? location.pathname + location.search : location.href); } catch {}
  };
  addEventListener("scroll", () => { clearTimeout(quieta); quieta = setTimeout(apuntar, 220); }, { passive: true });

  /* de una página a otra (si el navegador sabe): el teléfono que se está viendo viaja hasta el de la página nueva */
  const telefono = () => [...document.querySelectorAll(".phone")].find(p => { const r = p.getBoundingClientRect(); return r.width && r.top < innerHeight * .8 && r.bottom > innerHeight * .2; });
  const nombrar = e => {
    if (!e.viewTransition) return;
    const t = telefono(); if (!t) return;
    t.style.viewTransitionName = "telefono";
    e.viewTransition.finished.then(() => { t.style.viewTransitionName = ""; }, () => {});
  };
  addEventListener("pageswap", nombrar); addEventListener("pagereveal", nombrar);

  /* enlaces de correo: <a data-asunto="Quiero probar X" data-cuerpo="Hola…"> se rellenan solos con el correo de ZaidSmart */
  document.querySelectorAll("a[data-asunto]").forEach(a => {
    const cuerpo = (a.dataset.cuerpo || "").replace(/\\n/g, "\r\n");
    a.href = `mailto:${CORREO}?subject=${encodeURIComponent(a.dataset.asunto)}&body=${encodeURIComponent(cuerpo)}`;
  });

  /* año del pie y copiar correo */
  const year = document.getElementById("year"); if (year) year.textContent = new Date().getFullYear();
  const copiar = document.getElementById("copiar");
  if (copiar) {
    const texto = copiar.textContent;
    copiar.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(CORREO); copiar.textContent = "¡Copiado!"; }
      catch { copiar.textContent = CORREO; }
      setTimeout(() => { copiar.textContent = texto; }, 2200);
    });
  }
})();
