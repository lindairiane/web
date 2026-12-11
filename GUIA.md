# Cómo escribir en tu web

Tu web ya no es WordPress. Ahora es mucho más rápida y no se puede hackear,
porque no hay nada que hackear: son páginas ya hechas.

Para escribir tienes tu propia página de escribir.

---

## Escribir una entrada

**1.** Entra en:

```
lindaporn.com/escribir/
```

Guárdalo en favoritos (en el móvil, «Añadir a pantalla de inicio»). La primera
vez te pide **tu contraseña**; en ese dispositivo ya no vuelve a pedírtela.

**2.** Rellena arriba: **título**, **fecha** (sale la de hoy) y **categoría**.

**3.** Escribe en la hoja grande.

Para poner algo en **negrita** o en *cursiva*: seleccionas el texto y le das al
botón. Igual con **enlace**.

Si pegas texto de WhatsApp, de un Word o de una web, entra limpio: se queda solo
lo que dice, sin los colores ni las letras raras de donde venga.

**4.** Para meter una foto: botón **foto**, la eliges y se coloca sola.

Puedes meter todas las que quieras. Se preparan solas para que la web no pese
(también las del iPhone): no hace falta que las reduzcas antes.

**5.** Botón **Publicar**.

En unos minutos está en la web. Si actualizas y no está, espera un poco más y
vuelve a actualizar.

### Dejarla a medias: borrador

**Guardar borrador** (al lado de Publicar) la guarda sin sacarla en la web.
Luego la encuentras abajo, en **Tus entradas**, arriba del todo y con la
palabra *borrador*: **corregir** la abre, y desde ahí puedes seguir guardando
el borrador o darle a **Publicar**. Sirve para empezar en el móvil y acabar en
el ordenador.

### Si no te deja publicar: guardar y subir

Pasa si se ha olvidado la contraseña o algo falla. No cierres la pestaña:

**1.** Botón **Guardar**. Se bajan a tu carpeta de Descargas la entrada y sus
fotos, ya con su nombre puesto: no les cambies el nombre. Si el navegador
pregunta si deja descargar varios archivos, dile que sí.

**2.** Botón **Subirlos a la web**. Se abre GitHub, ya en la carpeta buena
(entra con tu cuenta si te lo pide). Arrastra ahí **todos** los archivos que
acabas de guardar, juntos, y dale al botón verde **Commit changes**. Desde el
móvil, en vez de arrastrar, **choose your files**.

Sin contraseña también se puede empezar así: **Escribir sin contraseña**, y al
acabar, estos dos pasos.

---

## Si cierras sin querer

Lo que escribes se va guardando solo en tu dispositivo. Si cierras la pestaña,
se va la luz o te llaman por teléfono, al volver a entrar te lo encuentras
donde lo dejaste.

Las **fotos** son la excepción: esas hay que volver a ponerlas. Por eso, si
sales con fotos puestas sin guardar, el navegador te pregunta si estás segura.

---

## ¿Se ha publicado?

En GitHub, en la página de tu web (`github.com/lindairiane/web`), al lado de lo
último que has subido sale una bolita:

- **amarilla**: se está publicando. Un minuto.
- **verde ✓**: ya está en la web.
- **cruz roja ✗**: no se ha publicado, y la web sigue como estaba. Casi siempre
  es que falta una foto (la has dejado sin subir): súbela a la misma carpeta y
  se arregla sola. Si no, avisa a Manu.

---

## Cosas que pasan a veces

**«La entrada está vacía»** → te has dejado el texto o el título.

**«No he podido usar la foto»** → recarga la página y vuelve a ponerla. Si
sigue sin querer, guárdala como JPG y prueba con esa.

**«Esa no es la contraseña»** → mira mayúsculas y que no se haya colado un
espacio. Tras diez intentos seguidos hay que esperar un minuto.

**«Ya hay una entrada con ese título y esa fecha»** → o la escribiste antes, o le
has puesto el mismo título que a otra del mismo día. Si dices que sí, reemplaza
la anterior: así también se corrige una entrada.

**«No se ha podido publicar»** → no cierres la pestaña: **Guardar** y súbela
(arriba, «Si no te deja publicar»). Si dice que avises a Manu, avísale igual.

**Se te ha olvidado la contraseña** → Manu te pone otra.

---

## Corregir o borrar algo ya publicado

Debajo del editor está **Tus entradas**: las últimas, y un buscador para las
más antiguas (escribe una palabra del título).

- **corregir** la abre en el editor, con su texto y sus fotos. Cambias lo que
  quieras y **Publicar** la guarda encima. El título se puede cambiar; la
  fecha y la categoría no, porque cambiarían su dirección en internet.
- **borrar** pregunta antes y la quita de la web, con sus fotos.

Nada se pierde del todo: si te equivocas, Manu lo recupera.

Una entrada recién publicada tarda unos minutos en salir en la lista.

---

## Cambiar un precio, el teléfono o un texto

Si prefieres, díselo a Manu. Si quieres hacerlo tú, todo está en un solo
fichero: `data/site.json`, en GitHub. Lo abres, le das al lápiz, cambias lo
que haya **entre comillas** y guardas.

| Para cambiar… | Busca |
|---|---|
| el teléfono, el correo, el horario | `"contact"` |
| los precios de Servicios | `"services"` → `"rates"` (cada línea, `"item"` y `"price"`) |
| los precios de BDSM | `"bdsm"` → `"rates"` |
| las fotos de las galerías | `"galleries"` → `"photos"` |
| las fotos del carrusel de la portada | `"hero"` → `"photos"` (una o dos por tema: la grande y la pequeña) |
| lo que sale en Google | `"description"` |

**La regla de oro**: cambia solo lo de dentro de las comillas. Las comas, los
corchetes y las llaves, déjalos como estaban.

Si después de guardar la web no cambia y al lado de tu cambio sale una **cruz
roja**, casi siempre es una coma: una que falta al final de una línea o una de
más antes de un `}`. La web se queda como estaba hasta que se arregla, así que
no se rompe nada. Si no la encuentras, avisa a Manu.

---

## Lo que ya no hace falta

- No hay que actualizar plugins nunca más.
- No hay copias de seguridad que hacer: está todo guardado con su historial.
- No hay `/wp-admin`, ni la contraseña vieja. Esa contraseña **bórrala** de
  donde la tengas apuntada.

---

## Si algo se rompe

Todo lo que publicas queda guardado con fecha, y se puede volver atrás a como
estaba antes en cualquier momento. No hay forma de que borres algo sin arreglo.

Escribe tranquila.
