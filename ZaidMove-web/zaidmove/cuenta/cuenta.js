// Los enlaces de los correos de la cuenta de ZaidMove (verificar el correo y cambiar la contraseña), con el SDK web de Firebase.
// Firebase añade al enlace: mode (qué hacer), oobCode (el código de un solo uso) y apiKey (la clave pública del proyecto).
// No se guarda nada y no se enseña el correo de nadie.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth, applyActionCode, verifyPasswordResetCode, confirmPasswordReset
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';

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

/** Enseña un solo estado (espera, verificado, clave, clave-hecha o error) y deja el foco en su título. */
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
  modo: ['Enlace no válido', 'No podemos abrirlo aquí. Pide otro desde la app.']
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

async function verificarCorreo(auth) {
  try {
    await applyActionCode(auth, code);
    mostrar('verificado');
  } catch (error) {
    fallo(error.code);
  }
}

async function cambiarContrasena(auth) {
  try {
    await verifyPasswordResetCode(auth, code); // el correo de la cuenta no se enseña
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
      await confirmPasswordReset(auth, code, campo.value);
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

function empezar() {
  prepararBotones();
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
  const app = initializeApp({ apiKey });
  const auth = getAuth(app);
  /* PRUEBAS_EMULADOR */
  mostrar('espera');
  if (mode === 'verifyEmail') verificarCorreo(auth);
  else cambiarContrasena(auth);
}

$('reintentar').addEventListener('click', () => location.reload());
empezar();
