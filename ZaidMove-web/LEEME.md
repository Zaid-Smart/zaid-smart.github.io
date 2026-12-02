# Correos de la cuenta de ZaidMove: página propia para los enlaces y plantillas

Los correos de Firebase (verificar el correo y cambiar la contraseña) llevan un enlace. Con estos archivos, ese enlace abre **una página de ZaidMove** (en tu GitHub Pages) en vez de la
página genérica de Firebase. Sin servidor propio: la página usa el SDK web de Firebase y habla directamente con Firebase.

## Qué hay en esta carpeta

| Archivo | Para qué |
|---|---|
| `zaidmove/cuenta/index.html`, `cuenta.css`, `cuenta.js` | La página. Estados: «¡Correo verificado!» con el botón grande «Abrir ZaidMove»; «Nueva contraseña» (un campo, con «Mostrar»); «¡Contraseña cambiada!»; y errores claros: «Enlace caducado», «Enlace ya usado» (o no correcto), «Enlace incompleto», «Sin conexión»… Claro y oscuro con los colores de la app. Sin nombres ni datos personales y sin guardar nada. |
| `plantillas/restablecer-contrasena.html` y `.txt` | El mensaje (con botón) para la plantilla de «Restablecer contraseña», y su versión en texto por si la consola no acepta HTML. |
| `plantillas/asuntos-y-remitente.txt` | El asunto de las dos plantillas y el nombre del remitente. |

## 1. Subir la página a tu web (repo `zaid-smart.github.io`)

1. Copia la carpeta **`zaidmove`** de aquí a la **raíz** del repo `zaid-smart.github.io`. Quedará así: `zaidmove/cuenta/index.html`, `zaidmove/cuenta/cuenta.css` y `zaidmove/cuenta/cuenta.js`.
   (Si ya tienes una carpeta `zaidmove`, copia solo `cuenta` dentro de ella.)
2. Haz commit y push. En uno o dos minutos la página está en **`https://zaid-smart.github.io/zaidmove/cuenta/`**.
3. Ábrela sin nada más: debe decir «Enlace incompleto» (es lo correcto, porque no trae el código del correo).

## 2. Qué cambiar en la consola de Firebase (yo no la toco)

Proyecto de ZaidMove > **Authentication**.

1. **Dominio autorizado.** Pestaña *Settings* (Configuración) > *Authorized domains* (Dominios autorizados) > *Add domain* > `zaid-smart.github.io` > *Add*.
2. **Dirección de la página.** Pestaña *Templates* (Plantillas) > abre cualquiera (por ejemplo, *Email address verification*) con el lápiz > enlace **«Customize action URL»** (Personalizar la URL de acción) > pega
   `https://zaid-smart.github.io/zaidmove/cuenta/` > *Save*. Vale para todas las plantillas: Firebase añade al enlace `?mode=…&oobCode=…&apiKey=…`.
3. **Idioma.** Arriba a la derecha de la plantilla elige **Español** (la app pide los correos en español); lo que cambies se guarda para ese idioma.
4. **Verificación del correo** (*Email address verification*): *Sender name* = `ZaidMove`; *Subject* = `Verifica tu correo en ZaidMove`. Su mensaje no se puede editar (es de Firebase).
5. **Restablecer contraseña** (*Password reset*): *Sender name* = `ZaidMove`; *Subject* = `Cambia tu contraseña de ZaidMove`; *Message*: pega el contenido de `plantillas/restablecer-contrasena.html`.
   No he podido comprobar en la consola si ese cuadro acepta HTML: **manda un correo de prueba**; si llega con las etiquetas a la vista, pega en su lugar `plantillas/restablecer-contrasena.txt`.
   `%LINK%` es el enlace de Firebase: déjalo tal cual. *Reply-to*: la dirección que quieras para las respuestas (déjala vacía si prefieres que no haya).
6. **Probar**: en la app, crea una cuenta con un correo tuyo y abre el enlace del correo: debe salir «¡Correo verificado!» y, desde un móvil Android, el botón «Abrir ZaidMove» abre la app. Después, «¿Olvidaste tu contraseña?» en el acceso, y
   abre el enlace del correo: debe salir «Nueva contraseña». Usa el mismo enlace dos veces para ver «Enlace ya usado».

Si algo falla, vuelve al paso 2 y deja vacía la URL personalizada: los correos vuelven a la página de Firebase.

## Cosas que conviene saber

- **«Abrir ZaidMove»** abre la app en Android por su identificador (`com.example.zaidmove`, al principio de `cuenta.js`: cámbialo ahí si cambia al publicar). En un ordenador no hay botón: dice «Abre ZaidMove en tu móvil».
  Tras verificar, la app se entera al abrirla (ya comprueba la verificación al volver a ella).
- La página **no enseña el correo** de la cuenta ni guarda nada. Solo carga el SDK de Firebase desde `gstatic.com` (versión 10.14.1, en `cuenta.js`; se puede subir a otra más nueva) y habla con los servidores de acceso de Google.
- Se probó con los emuladores de Firebase y Chrome (claro y oscuro, móvil y ordenador): verificar, cambiar la contraseña (y entrar con la nueva), enlace ya usado, enlace incompleto y modo desconocido. **No se probó con el Firebase
  real** ni el botón «Abrir ZaidMove» en un móvil (necesita la página ya publicada) ni la plantilla en un cliente de correo real. «Enlace caducado» y «Sin conexión» salen de los códigos de error de Firebase, pero el emulador no los produce.
- Capturas de la página: `../ZaidMove-capturas/correos-web/`.
- Sigue pendiente, para antes de publicar la app: remitente con **dominio propio** y correos **totalmente propios** (necesitan el plan Blaze de Firebase y un servicio de correo).
