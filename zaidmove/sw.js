/* ZaidMove sin internet.
   Con cobertura, la página es siempre la última publicada. Sin ella (o si tarda más de 4 segundos) sale la que se guardó la última vez.
   Solo se guarda lo que hace falta para ver las salidas: ni vídeos, ni capturas, ni el panel, ni la página de la cuenta.
   Si algún día hay que quitarlo: publicar aquí un sw.js que haga  registration.unregister()  y vacíe las cajas «zm-». */
const CAJA = "zm-1", SITIO = self.registration.scope;
const PAGINA = new URL("index.html", SITIO).href;
const GUARDA = ["index.html", "inicio.webmanifest", "icono-96.webp", "../assets/base.css", "../assets/site.js", "../assets/logo-96.png", "../assets/fonts/sofia-400-900.woff2"].map(u => new URL(u, SITIO).href);
/* las letras y los dibujos no cambian: se cogen de lo guardado sin preguntar (si un día cambia uno, subir el número de CAJA) */
const FIJO = /\.(woff2|webp|png)$/;

self.addEventListener("install", e => e.waitUntil(
  caches.open(CAJA).then(c => c.addAll(GUARDA.map(u => new Request(u, { cache: "no-cache" })))).then(() => self.skipWaiting())));

self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(n => Promise.all(n.filter(x => x.startsWith("zm-") && x !== CAJA).map(x => caches.delete(x)))).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const u = new URL(e.request.url); u.search = u.hash = "";
  const cual = u.href === SITIO ? PAGINA : u.href;
  if (!GUARDA.includes(cual)) return;        /* lo demás va por su camino de siempre */
  e.respondWith((async () => {
    const caja = await caches.open(CAJA), guardado = await caja.match(cual);
    if (guardado && FIJO.test(cual)) return guardado;
    let copia; const red = fetch(e.request).then(r => { if (r.ok) copia = caja.put(cual, r.clone()); return r; });
    e.waitUntil(red.then(() => copia).catch(() => {}));        /* aunque llegue tarde, se guarda para la próxima */
    if (!guardado) return red;
    const r = await Promise.race([red.catch(() => null), new Promise(s => setTimeout(s, 4000, null))]);
    return r && r.ok ? r : guardado;
  })());
});
