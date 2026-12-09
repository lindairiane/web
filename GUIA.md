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

Guárdalo en favoritos. Dale a **Escribir sin clave**.

**2.** Rellena arriba: **título**, **fecha** (sale la de hoy) y **categoría**.

**3.** Escribe en la hoja grande.

Para poner algo en **negrita** o en *cursiva*: seleccionas el texto y le das al
botón. Igual con **enlace**.

Si pegas texto de WhatsApp, de un Word o de una web, entra limpio: se queda solo
lo que dice, sin los colores ni las letras raras de donde venga.

**4.** Para meter una foto: botón **foto**, la eliges y se coloca sola.

Puedes meter todas las que quieras. Se preparan solas para que la web no pese
(también las del iPhone): no hace falta que las reduzcas antes.

**5.** Botón **Guardar**. Se bajan a tu carpeta de Descargas la entrada y sus
fotos, ya con su nombre puesto: no les cambies el nombre.

Si el navegador pregunta si deja descargar varios archivos, dile que sí.

**6.** Botón **Subirlos a la web**. Se abre GitHub, ya en la carpeta buena
(la primera vez, entra con tu cuenta). Arrastra ahí **todos** los archivos que
acabas de guardar, juntos, y dale al botón verde **Commit changes**.

Desde el móvil: en vez de arrastrar, **choose your files** y los eliges.

**7.** En un par de minutos está en la web. Si actualizas y no está, espera un
poco más y vuelve a actualizar.

### Con clave, un paso menos

Si tienes una clave de publicación (te la hacemos juntas), en vez de **Escribir
sin clave** la pegas y das a **Entrar**. Entonces sale el botón **Publicar**,
que hace los pasos 5 y 6 él solo. Sin clave se llega a lo mismo.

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

**Con clave: «Ya hay una entrada con ese título y esa fecha»** → o la escribiste
antes, o le has puesto el mismo título que a otra del mismo día. Si dices que sí,
reemplaza la anterior.

**Con clave: «No se ha podido publicar»** o **se ha caducado la clave** → no
cierres la pestaña: dale a **Guardar** y súbela como en el paso 6.

---

## Corregir o borrar algo ya publicado

Las entradas están en GitHub, en `posts/`, cada una en la carpeta de su
categoría y con la fecha delante del nombre.

- **Corregir**: abres la entrada, el **lápiz** arriba a la derecha, cambias el
  texto (lo que hay entre `<p>` y `</p>` es cada párrafo) y **Commit changes**.
- **Borrar**: abres la entrada, los **tres puntos** arriba a la derecha →
  **Delete file** → **Commit changes**. Sus fotos son los archivos con el mismo
  nombre y `-1`, `-2`… al final: bórralas igual.

Nada se pierde del todo: si te equivocas, Manu lo recupera.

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
