# Traspaso: la web a Linda

Para cuando Linda venga a Barcelona. Una hora con calma; la parte de verdad
(que escriba ella una entrada) son 10 minutos.

**Dónde está todo hoy** (2026-12-09):

| | |
|---|---|
| Nuestra copia | `meowrhino/lindaporn` → `meowrhino.github.io/lindaporn/`, con `noindex` |
| La de Linda | `lindairiane/web` (cuenta creada el 2026-08-30), la **misma historia** que la nuestra, al día (`36020c5` + este traspaso) |
| Lo que se ve | `lindaporn.com`: Workers Builds lee `lindairiane/web` y publica cada push en ~4 min |
| El editor | `lindaporn.com/escribir/`, con **contraseña**: el Worker publica en `lindairiane/web` (`REPO` de `wrangler.jsonc`) con un token que ella no ve. **Faltan los dos secrets** (paso 3) |
| El correo del formulario | **sin hacer**: `lindaporn.com` no tiene MX, así que el formulario abre el `mailto:` |
| `lindairiane.com` | ya no tiene DNS: el WordPress y su correo están caídos |

Este fichero está en **los dos repos** porque aún no sabemos cuál se queda.
Se marca en el que se quede de archivo (el nuestro) y, al acabar, se borra del
suyo (paso 7).

## Cómo va a escribir

Con una **contraseña** (manu, 2026-12-09: un token de GitHub que luego nadie
sabe dónde encontrar no tiene sentido; es menos seguro, y se acepta). En
`/escribir/` entra con la contraseña → escribe → **Publicar**. El Worker la
comprueba (secret `PASSWORD`, cookie de 180 días, diez intentos por minuto) y
hace el commit en su repo con un token **suyo** guardado como secret
(`GITHUB_TOKEN`): ella no lo ve ni tiene que guardarlo.

De reserva, como en El mundo de las Jordis: **Guardar** (se bajan la entrada y
sus fotos, ya nombradas) → **Subirlos a la web** (abre GitHub en
`posts/<categoría>/`) → arrastrar → **Commit changes**.

## 0. Al quedar (un mensaje)

- [ ] Que traiga **el móvil** (es donde va a escribir) y, si puede, el portátil.
- [ ] Que sepa entrar en **el correo de su cuenta de GitHub** (`lindairiane`): si no se acuerda de la contraseña, se recupera desde ahí.
- [ ] VS Code y git **no hacen falta**: todo va por el navegador.

## 1. ¿Qué repo se queda?

Decidirlo lo primero, con ella:

- **A. `lindairiane/web` es suyo** (sabe entrar en la cuenta, o la recupera con su correo). Lo normal.
  - [ ] Que entre en github.com con su móvil y vea `lindairiane/web`.
  - [ ] Si **el correo de la cuenta no es suyo** (la hicimos nosotros): Settings → Emails → añadir el suyo, verificarlo y ponerlo de *Primary*; y Settings → Password, una que solo sepa ella.
- **B. Se hace una cuenta nueva** (no quiere la `lindairiane`, o no hay forma de entrar).
  - [ ] Crea la cuenta **ella**, con su correo y su móvil. Su usuario: `<usuario>`.
  - [ ] En su cuenta, **New repository** → `web`, vacío (sin README ni licencia). Privado vale: publica Cloudflare.
  - [ ] En nuestra copia, `"repo": "<usuario>/web"` en `data/site.json` y `"REPO": "<usuario>/web"` en `wrangler.jsonc`; commit.
  - [ ] Paso 2 con su repo, y en Cloudflare → Worker `lindairiane` → Settings → **Builds** → desconectar `lindairiane/web` y conectar `<usuario>/web`, rama `main`.

## 2. Su copia, sin historial

La receta pide que su copia no lleve nuestra historia (pruebas, rutas viejas,
nuestras notas). En **B** es el primer push; en **A** se rehace `lindairiane/web`
encima, solo si ella **no ha subido nada** todavía:

- [ ] Comprobar que su último commit es nuestro:
      `gh api repos/lindairiane/web/commits -q '.[0].commit.message'`. Si es suyo, se para y se trae lo suyo antes.
- [ ] Desde nuestra copia, al día:
      ```bash
      rm -rf /tmp/linda && mkdir /tmp/linda && git archive HEAD | tar -x -C /tmp/linda
      cd /tmp/linda && rm -rf CLAUDE.md TRASPASO.md manus .claude
      git init -b main && git add -A && git commit -m "La web de Linda"
      git push --force https://github.com/<su-repo>.git main
      ```
      (`--force` solo en A, porque reemplaza la historia; en B, sin él.)
- [ ] Workers Builds publica solo: a los ~4 min, `lindaporn.com` sigue igual.
      Si falla por Node: Settings → Build → Variables, `NODE_VERSION` = `22`.

## 3. Cloudflare

- [ ] ¿De quién es la cuenta de Cloudflare donde vive el Worker `lindairiane` y la zona `lindaporn.com`? Si es suya, que nos deje de **Members** (Administrator); si es nuestra, decidir si se la pasamos.

**Los dos secrets de `/escribir/`** (sin ellos, Publicar dice que avise a Manu):

- [ ] **El token**, en **su** GitHub (un token nuestro no llega a un repo de otra cuenta): Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate. Nombre `lindaporn-escribir`; caducidad **No expiration** (si no deja, un año y apuntarlo en el calendario); **Only select repositories** → su repo; Permissions → **Contents: Read and write**. Nada más.
- [ ] Cloudflare → Workers → `lindairiane` → Settings → **Variables and Secrets** → Add → tipo **Secret**: `GITHUB_TOKEN` = ese token. No se apunta en ningún otro sitio: si se pierde, se hace otro y se pega aquí.
- [ ] Otro **Secret**: `PASSWORD` = **la contraseña que elija ella** (que la escriba ella). Para cambiarla, se edita aquí; cerrar sesión en todos sus dispositivos viene solo.
- [ ] Deploy (el panel lo pide al guardar un secret).
- [ ] **El correo del formulario** (no está hecho): `lindaporn.com` → Email → **Email Routing** → habilitar (pone sus MX y SPF; la zona no tiene ninguno, no rompe nada).
- [ ] Destination addresses → `lindairianescort@gmail.com` → que **lo verifique** desde el correo que le llega.
- [ ] Opcional: catch-all `*@lindaporn.com` → su Gmail.

## 4. Que nos deje entrar

- [ ] En su repo: Settings → Collaborators → `meowrhino`, con **Write**.

## 5. Probar con ella delante, en **su** móvil

Siguiendo solo [GUIA.md](GUIA.md):

- [ ] `lindaporn.com/escribir/` → «Añadir a pantalla de inicio» → entra con su contraseña.
- [ ] Una entrada de prueba con **una foto de su galería** (del iPhone, HEIC: que la convierta bien) → **Publicar**.
- [ ] La bolita en verde en su repo y la entrada en la web, con su foto.
- [ ] El plan B una vez: **Guardar** → **Subirlos a la web** → elegir los archivos → **Commit changes** (que vea que sabe llegar a GitHub).
- [ ] **Borrarlas** ella, desde GitHub (tres puntos → Delete file), las entradas y sus fotos.
- [ ] El formulario de contacto: que le llegue el correo (si no, `npx wrangler tail` dice por qué; casi siempre la dirección sin verificar).

## 6. Comprobar en su dominio

- [ ] La portada, `/servicios/`, `/bdsm/`, una galería, el blog y una entrada vieja (`/2018/11/03/el-arte-del-bdsm/`).
- [ ] `view-source:` sin `noindex`; `/robots.txt` con `Allow`; `/sitemap.xml` con `lindaporn.com`.
- [ ] Compartir una entrada por WhatsApp: sale su foto.
- [ ] La firma `web: meowrhino.studio` al pie.
- [ ] **Search Console con su cuenta de Google**: dar de alta `lindaporn.com` (TXT en Cloudflare) y enviar `sitemap.xml`.
- [ ] `lindairiane.com`: preguntarle si lo ha dejado caer a propósito. Si lo recupera, un 301 de `lindairiane.com/*` a `lindaporn.com/*` (las direcciones de las entradas son las mismas) se lleva el posicionamiento de 2015.

## 7. Cerrar

- [ ] En su copia, solo `GUIA.md` y `README.md` de los nuestros: fuera `TRASPASO.md`, `CLAUDE.md`, `manus/` y `.claude/`, si siguen (en A sin el paso 2, se quitan aquí en un commit).
- [ ] Nuestra copia queda de archivo. Sus entradas se traen a mano de vez en cuando (`git pull` de su repo); un cambio nuestro de código, como parche sin nuestras notas (receta, "la entrega").
- [ ] Fila de lindaporn en `JAMstack/inventario.md` al día: su repo, su cuenta de Cloudflare y cómo escribe.

## Lo que conviene que decida ella

- **`/nota-legal/` tiene una sola palabra: «Linda».** Era así en el WordPress. Habría que redactarla.
- **`/cookies/`** es el texto genérico del plugin viejo y menciona Google Analytics, que ya no se usa.
- Seis fotos de entradas antiguas ya no estaban en el WordPress. Si aparecen en un backup, se recuperan (README).
