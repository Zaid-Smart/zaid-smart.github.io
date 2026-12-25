// Los enlaces de los correos de la cuenta de ZaidMove (verificar el correo y cambiar la contraseña), con el SDK web de Firebase.
// Con los correos de siempre, el enlace lleva a la página de Firebase y su botón «Continuar» a esta página sin código: se dice «¡Listo!».
// Con la URL de acción personalizada (si Firebase la deja poner), el enlace llega aquí con: mode (qué hacer), oobCode (el código de un
// solo uso) y apiKey (la clave pública del proyecto).
// Antes de pedir una contraseña se comprueba que esa clave es del proyecto de ZaidMove: ver esDeZaidMove().
// No se guarda nada y no se enseña el correo de nadie. El SDK solo se descarga si hay algo que comprobar con Firebase.
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';

// El identificador de la app en Android: el botón «Abrir ZaidMove» abre la app con él. Cámbialo aquí si cambia al publicarla.
const APP_PACKAGE = 'com.example.zaidmove';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const mode = params.get('mode') || '';
const code = params.get('oobCode') || '';
const apiKey = params.get('apiKey') || '';

const esAndroid = /android/i.test(navigator.userAgent);
// Un enlace «intent:» abre la pantalla principal de la app si está instalada (Chrome lo permite al tocarlo).
const abrirApp = `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${APP_PACKAGE};end`;

/** Enseña un solo estado (espera, listo, verificado, clave, clave-hecha o error) y deja el foco en su título. */
function mostrar(id) {
  document.querySelectorAll('.estado').forEach((estado) => { estado.hidden = estado.id !== id; });
  const titulo = $(id).querySelector('h1');
  if (titulo) titulo.focus({ preventScroll: true });
  if (id === 'clave') $('nueva').focus();
}

// Frases cortas para cada fallo. Firebase usa «invalid-action-code» tanto si el enlace ya se usó como si no es correcto.
const FALLOS = {
  'auth/expired-action-code': ['Enlace caducado', 'Pide otro desde la app.'],
  'auth/invalid-action-code': ['Enlace ya usado', 'O no es correcto. Pide otro desde la app.'],
  'auth/user-disabled': ['Cuenta desactivada', 'Escríbenos si crees que es un error.'],
  'auth/user-not-found': ['No hay cuenta', 'Ya no existe la cuenta de este enlace.'],
  'auth/network-request-failed': ['Sin conexión', 'Comprueba tu conexión e inténtalo otra vez.'],
  'auth/too-many-requests': ['Demasiados intentos', 'Espera un poco e inténtalo otra vez.'],
  incompleto: ['Enlace incompleto', 'Ábrelo otra vez desde el correo.'],
  modo: ['Enlace no válido', 'No se puede abrir. Pide otro en la app.']
};

function fallo(codigo) {
  const [titulo, texto] = FALLOS[codigo] || ['Algo ha ido mal', 'Inténtalo otra vez o pide otro enlace desde la app.'];
  $('error-titulo').textContent = titulo;
  $('error-texto').textContent = texto;
  // Solo tiene sentido reintentar si ha fallado la conexión.
  $('reintentar').hidden = !(codigo === 'auth/network-request-failed' || codigo === 'auth/too-many-requests');
  mostrar('error');
}

function prepararBotones() {
  document.querySelectorAll('.abrir').forEach((boton) => {
    if (esAndroid) {
      boton.href = abrirApp;
    } else {
      // En un ordenador no hay app que abrir: se dice qué hacer.
      boton.hidden = true;
      boton.parentElement.querySelector('.sin-android').hidden = false;
    }
  });
}

// La clave viene en el enlace, y un enlace lo escribe cualquiera: con la de otro proyecto, la contraseña que se escribiera aquí iría a parar a otro.
// Por eso se pregunta a Google de qué proyecto es la clave, y solo vale el de ZaidMove (sus huellas: el número y el identificador del proyecto).
const NUESTRO = ['3fd85f2c3b19c9121fce82fd', '2bdeeb6634a45ee0b6406a91'];

async function esDeZaidMove() {
  const respuesta = await fetch(`https://identitytoolkit.googleapis.com/v1/projects?key=${encodeURIComponent(apiKey)}`, { credentials: 'omit' });
  if (respuesta.status >= 500) throw new Error('sin respuesta');
  if (!respuesta.ok) return false;
  const { projectId = '' } = await respuesta.json();
  const suma = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('zaidmove/cuenta|' + projectId)));
  return NUESTRO.includes([...suma.slice(0, 12)].map((n) => n.toString(16).padStart(2, '0')).join(''));
}

async function verificarCorreo(sdk, auth) {
  try {
    await sdk.applyActionCode(auth, code);
    mostrar('verificado');
  } catch (error) {
    fallo(error.code);
  }
}

async function cambiarContrasena(sdk, auth) {
  try {
    await sdk.verifyPasswordResetCode(auth, code); // el correo de la cuenta no se enseña
  } catch (error) {
    fallo(error.code);
    return;
  }
  mostrar('clave');

  const campo = $('nueva');
  const mensaje = $('fallo');
  const guardar = $('guardar');
  $('ver').addEventListener('click', () => {
    const oculta = campo.type === 'password';
    campo.type = oculta ? 'text' : 'password';
    $('ver').textContent = oculta ? 'Ocultar' : 'Mostrar';
    $('ver').setAttribute('aria-pressed', String(oculta));
  });
  $('formulario').addEventListener('submit', async (evento) => {
    evento.preventDefault();
    mensaje.hidden = true;
    if (campo.value.length < 6) {
      mensaje.textContent = 'Usa 6 caracteres o más.';
      mensaje.hidden = false;
      campo.focus();
      return;
    }
    guardar.disabled = true;
    try {
      await sdk.confirmPasswordReset(auth, code, campo.value);
      campo.value = '';
      mostrar('clave-hecha');
    } catch (error) {
      guardar.disabled = false;
      if (error.code === 'auth/weak-password') {
        mensaje.textContent = 'Es muy fácil de adivinar. Prueba con otra.';
        mensaje.hidden = false;
        campo.focus();
      } else {
        fallo(error.code);
      }
    }
  });
}

async function empezar() {
  prepararBotones();
  // Sin código ni orden: es el botón «Continuar» de la página de Firebase (que ya verificó el correo o cambió la contraseña) o
  // alguien que abre la página sin más. No hay nada que comprobar: se dice que está listo y se ofrece abrir la app.
  if (!mode && !code) {
    mostrar('listo');
    return;
  }
  // Un enlace sin lo que Firebase añade (o con cosas raras) no se intenta.
  const bien = /^[A-Za-z0-9_-]{8,512}$/.test(code) && /^[A-Za-z0-9_-]{20,80}$/.test(apiKey);
  if (!mode || !bien) {
    fallo('incompleto');
    return;
  }
  if (mode !== 'verifyEmail' && mode !== 'resetPassword') {
    fallo('modo');
    return;
  }
  mostrar('espera');
  let sdk;
  let auth;
  try {
    if (!await esDeZaidMove()) {
      fallo('modo');
      return;
    }
    const [{ initializeApp }, firebaseAuth] = await Promise.all([import(`${SDK}firebase-app.js`), import(`${SDK}firebase-auth.js`)]);
    sdk = firebaseAuth;
    auth = sdk.getAuth(initializeApp({ apiKey }));
    /* PRUEBAS_EMULADOR */
  } catch (error) {
    fallo('auth/network-request-failed');
    return;
  }
  if (mode === 'verifyEmail') verificarCorreo(sdk, auth);
  else cambiarContrasena(sdk, auth);
}

$('reintentar').addEventListener('click', () => location.reload());
empezar();
