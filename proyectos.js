/* =====================================================================
   ZaidSmart · LISTA DE PROYECTOS  (este es el único archivo que hace falta tocar
   para añadir un proyecto a la portada)

   Cómo añadir uno:
     1. Copia un bloque { ... } de abajo (con su coma al final) y cambia sus datos.
     2. Pon sus imágenes o vídeos en  capturas/<nombre-del-proyecto>/
     3. Si tiene web propia, crea su carpeta (por ejemplo  miproyecto/index.html)
        y pon  web: ["Abrir la web de MiProyecto", "miproyecto/index.html"]
     4. Sube a GitHub: proyectos.js, la carpeta capturas/ y la carpeta del proyecto.
   «Próximamente» va siempre el último.

   Cada proyecto sale como una pestaña, y su panel se abre sin salir de la web.
   El orden de esta lista es el orden de las pestañas.

   nombre      → nombre del proyecto (sale en la pestaña)
   linea       → "A" (Apps), "W" (Webs) o "IA" (Asistentes con IA)
   resumen     → frase corta (si no pones "texto", se usa esta en el panel)
   estado      → "EN DESARROLLO", "EN SERVICIO", "EN PREPARACIÓN"…
   colores     → (opcional) [fondo, letras] del panel y de su pestaña. Si no lo pones, sale el de su línea:
                 Apps, menta; Webs, violeta; Asistentes con IA, ámbar
   fondo       → (opcional) imagen que llena el panel por detrás en pantallas grandes, por ejemplo "zaidmove/plano.svg"
   fondoMovil  → (opcional) color liso del panel en el móvil cuando hay "fondo"
   proximamente→ (opcional) true si el proyecto aún no existe: en «Qué hacemos» no sale
                 enlace (pone «Próximamente») y el panel no muestra la línea
   cta         → (opcional) texto del enlace en «Qué hacemos» (si no, «Ver <nombre> →»)
   web         → (opcional) [texto, dirección] de la web propia del proyecto, por ejemplo
                 ["Abrir la web de ZaidMove", "zaidmove/index.html"]. Pone un botón en el panel y hace
                 que el enlace de «Qué hacemos» lleve allí en vez de abrir la pestaña.
                 Pon siempre el archivo (…/index.html), no solo la carpeta: así también
                 funciona al abrir la página con doble clic en tu ordenador.
   destacado   → (opcional) true en UN proyecto: es el que sale en la etiqueta de la portada
                 (si no pones ninguno, sale el primero)
   texto       → (opcional) descripción larga del panel
   funciones   → (opcional) lista de [título, descripción, pantalla, icono]
                 "pantalla" es opcional: el número (0, 1, 2…) de la pantalla del móvil
                 que se abre al tocar esa función
                 "icono" es opcional: "bus", "andar", "reloj" o "map"
                 (si no pones ninguno, sale un puntito). Para añadir otro icono, ponlo en
                 el bloque <symbol> del principio de index.html con el id  i-<nombre>.
   tecnologias → (opcional) lista de nombres (sale como «Hecha con A, B y C.»)
   medidor     → (opcional) true: enseña lo que ha pesado y tardado esta página en el aparato de quien mira
   visual      → (opcional) dibujo del panel: "demo" (móvil con la app real, usa "pantallas"),
                 "web" o "pronto"
   pantallas   → (para visual "demo") lista de pantallas del móvil. Cada una lleva:
                 titulo, alt (descripción para lectores de pantalla), nota (pie de foto) y UNA de:
                   img     → una captura, por ejemplo "capturas/zaidmove/parada.webp"
                   frames  → lista de imágenes que se reproducen en bucle (movimiento)
                   video   → un vídeo .mp4 (se reproduce solo, sin sonido y en bucle);
                             poster = imagen mientras carga; inicio y fin = segundos para recortarlo
                 dur → milisegundos que se queda antes de pasar a la siguiente
   imagen      → (opcional) una sola captura de móvil en vez de "visual"
   enlace      → (opcional) [texto, destino] para un enlace al final del panel
   ===================================================================== */
const PROYECTOS = [
  {
    nombre: "ZaidMove",
    linea: "A",
    resumen: "Transporte público en tiempo real",
    estado: "EN DESARROLLO",
    colores: ["#f4f1ea", "#0e1b26"],
    fondo: "zaidmove/plano.svg",
    fondoMovil: "#35e0a5",
    web: ["Abrir la web de ZaidMove", "zaidmove/index.html"],
    enlace: ["Compáralo con el PDF y con Rotabus", "zaidmove/index.html#comparar"],
    destacado: true,
    texto: "Mira cuándo pasa tu bus, sigue en directo los que comparten otros pasajeros y avisa si hay un desvío. Para mirar no pide cuenta.",
    funciones: [
      ["Buses en directo", "Quien va a bordo comparte dónde va y quien espera lo ve en el mapa.", 0, "bus"],
      ["Cómo llegar", "Elige un destino y te propone el viaje: andar, bus y minutos.", 1, "andar"],
      ["Horarios oficiales", "Primera y última salida y cada cuánto pasa cada línea.", 2, "reloj"],
      ["Tu parada", "Qué líneas pasan y cuánto falta.", 3, "map"],
    ],
    tecnologias: ["Kotlin", "Firebase", "MapLibre", "OpenStreetMap"],
    visual: "demo",
    pantallas: [
      { titulo: "En el mapa", video: "capturas/zaidmove/bus.mp4", poster: "capturas/zaidmove/bus-poster.webp",
        inicio: 0, fin: 15.3, dur: 15800,
        nota: "Grabación de la app. El bus es simulado.",
        alt: "Mapa de ZaidMove con un autobús de la línea L1 avanzando por la calle" },
      { titulo: "Cómo llegar", video: "capturas/zaidmove/buscar.mp4", poster: "capturas/zaidmove/buscar-poster.webp",
        inicio: 0.3, fin: 14.6, dur: 14300,
        nota: "Grabación de la app.",
        alt: "Se escribe «paseo» en el buscador, se elige el Centro Comercial El Paseo y la app propone cuatro viajes con su línea, los minutos andando y dónde bajar" },
      { titulo: "Horarios", video: "capturas/zaidmove/lineas.mp4", poster: "capturas/zaidmove/lineas-poster.webp",
        inicio: 0.3, fin: 21.2, dur: 21000,
        nota: "Grabación de la app.",
        alt: "La lista de las siete líneas de El Puerto y la ficha de la línea L3 con su horario y sus paradas" },
      { titulo: "Tu parada", img: "capturas/zaidmove/parada.webp",
        nota: "Captura de la app.",
        alt: "Ficha de la parada Valdés - Hospital con sus líneas y cada cuánto pasan" },
    ],
  },
  {
    nombre: "Esta web",
    linea: "W",
    resumen: "La página que estás viendo",
    estado: "EN SERVICIO",
    cta: "Ver esta web",
    texto: "La página que estás viendo. Hecha a mano, sin librerías, para que abra rápido en cualquier pantalla.",
    medidor: true,
    visual: "web",
  },
  {
    nombre: "Próximamente",
    linea: "IA",
    resumen: "Nuevas ideas en preparación",
    estado: "EN PREPARACIÓN",
    proximamente: true,
    texto: "Estamos preparando la siguiente idea. Cuando esté lista, aparecerá aquí.",
    visual: "pronto",
    enlace: ["¿Tienes una idea tú? Cuéntanosla", "#contacto"],
  },
];
