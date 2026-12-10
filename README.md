# Resultados · Carrera Benéfica Operación Sonrisa CCS 2026

Sitio de resultados de la carrera benéfica del **Club Estudiantil Operación Sonrisa CCS** (Cochabamba, 29 de noviembre de 2026), a beneficio de la Fundación Operación Sonrisa Bolivia.

Busca a un atleta por nombre o dorsal, ve su resultado, sus posiciones (general, por género y por categoría), la premiación, descarga su certificado (PDF A4) y su historia de Instagram, y comparte el resultado.

> El sitio anterior (página promocional previa a la carrera, con textos de ejemplo) se conserva sin cambios en `legacy/prerace-site/`.

## Diseño: OPS RUN 26'

Todo el sitio sigue el sistema de diseño de `design-system/` (tokens, componentes `ops-`, titulares dobles, textos en español). Lea `CLAUDE.md` y `design-system/README.md` antes de cambiar cualquier página.

- Estilos: `design-system/tokens/tokens.css` → `design-system/components/ops-run.css` → `styles/app.css` (solo tokens).
- Componentes: `components/ops/` (copias tipadas de `ops-run.jsx`) y `components/layout/` (Container, Section, Grid, cabecera, pie).
- Datos de ejemplo para diseño: `npm run data:sample` genera `data/sample/results.json` (40 corredores ficticios, 5K y 1.5K, No finalizó/Descalificado/No largó y parciales). Se cargan solo con `RESULTS_DATASET=sample npm run dev` y el sitio muestra «Datos de ejemplo».
- Revisión visual: `node scripts/qa.mjs http://localhost:3000 / /resultados …` revisa desbordes, errores de consola, un solo h1, Open Graph, áreas táctiles de 44 px y el uso del amarillo a 375/768/1280/1440 px en los temas Noche y Crema, y guarda capturas en `qa-shots/`.

---

## Arquitectura

| Capa | Dónde | Qué hace |
|---|---|---|
| Fuentes originales (privadas) | `data/raw/` (ignorado por git) | Planillas de cronometraje tal como se recibieron. Nunca se modifican. |
| Manifiesto | `data/sources.json` | Qué archivo y qué hojas se importan para cada distancia. |
| Importación | `lib/ingest/` | Lector XLSX (detecta fórmulas, `#N/A`, hojas ocultas), detección de encabezados por alias, normalización. |
| Identificadores | `data/entry-ids.json` | ID inmutable por atleta (`5k-xxxxxx`). Las URL compartidas no cambian al corregir datos. |
| Validación | `lib/validation/` | Duplicados, tiempos inválidos, categorías desconocidas, orden oficial vs. tiempos, control cruzado con la hoja por categorías. |
| Motor de clasificación | `lib/ranking/engine.ts` | Única fuente de posiciones (general, género, categoría), ritmo y velocidad. |
| Motor de premiación | `lib/awards/engine.ts` | Podios configurables (cantidad, empates, doble premio). |
| Privacidad | `lib/privacy/publish.ts` | Genera el conjunto público. Los nombres restringidos nunca entran en él. |
| Datos públicos | `data/public/results.json` | Lo **único** que lee el sitio. Versionado en `data/versions/`. |
| Sitio | `app/`, `components/`, `styles/` | Next.js 15 (App Router), React 19, TypeScript. Páginas estáticas + rutas de servidor para certificados, exportaciones y contacto. |

Todas las páginas, exportaciones, certificados y vistas previas sociales leen el mismo conjunto de datos y el mismo motor de clasificación.

### Rutas

| Ruta | Contenido |
|---|---|
| `/` | Portada: buscador, primeros cinco, podios generales, el evento, organizadores |
| `/resultados?distancia=5k&genero=damas&categoria=mayor&parcial=&q=&page=1` | Clasificación con filtros en la URL y paginación (se aceptan también los enlaces antiguos `femenino`/`mayores`) |
| `/resultados/{entryId}` | Ficha del corredor (estática, URL estable) + imagen Open Graph (el dorsal con el resultado) |
| `/resultados/{dorsal}` | Redirige a la ficha del corredor |
| `/premiacion?distancia=5k&genero=damas` | Podios generales y por categoría (sin doble premio) |
| `/la-causa`, `/evento`, `/auspiciadores`, `/contacto`, `/privacidad` | La causa, el evento, auspiciadores, correcciones, privacidad |
| `/api/certificado/{entryId}?formato=pdf\|png[&descargar=1]` (también `/resultados/{entryId}/certificado`) | Certificado A4 horizontal: PDF vectorial (por defecto) o su vista previa PNG 1685×1191 |
| `/api/historia/{entryId}[?descargar=1]` (también `/resultados/{entryId}/historia`) | Historia de Instagram, PNG 1080×1920 |
| `/api/exportar?formato=csv\|pdf&…` | Exportación de la vista actual o completa |
| `/api/contacto` | Solicitudes de contacto y corrección (validación, honeypot, token firmado, límite de frecuencia) |
| `/api/indice-busqueda` | Índice de búsqueda estático (solo nombres públicos/abreviados) |

---

## Desarrollo

Requisitos: Node.js 20.9 o superior.

```bash
npm install
cp .env.example .env.local      # ajuste las variables
npm run dev                     # http://localhost:3000
```

| Comando | Qué hace |
|---|---|
| `npm run build` / `npm start` | Compilación y servidor de producción |
| `npm run typecheck` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Pruebas unitarias e integración (Vitest) |
| `npm run test:e2e` | Pruebas de navegador (Playwright, escritorio y móvil). Usa el Google Chrome instalado; requiere `npm run build` antes. |
| `npm run data:import` | Importa y valida; deja una propuesta de publicación |
| `npm run data:publish` | Publica la propuesta (con respaldo de la versión anterior) |
| `npm run data:rollback [archivo]` | Lista o restaura versiones publicadas |
| `npm run data:audit-exports` | Audita certificados e historias del conjunto publicado (informe sin nombres en `data/reports/export-audit.md`) |

## Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL absoluta de producción (canonical, Open Graph, sitemap, enlace de verificación del certificado). **Obligatoria en producción.** En Vercel, si falta, se usa el dominio de producción (`VERCEL_PROJECT_PRODUCTION_URL`); fuera de Vercel la compilación avisa y las URL apuntarían a `http://localhost:3000`. |
| `CONTACT_DELIVERY` | `none` (por defecto: el formulario se oculta), `webhook` o `file` |
| `CONTACT_WEBHOOK_URL` / `CONTACT_WEBHOOK_SECRET` | Destino de las solicitudes (Make, Zapier, n8n, Slack…) y secreto opcional (cabecera `X-Webhook-Secret`) |
| `CONTACT_FORM_SECRET` | Firma del token anti-spam del formulario. Use una cadena aleatoria larga. **En producción, sin este secreto el formulario queda desactivado** aunque `CONTACT_DELIVERY` esté configurado (el secreto de desarrollo es público). |

`file` guarda cada solicitud en `data/private/requests/` y solo sirve en local o en un servidor propio (no en Vercel).

---

## Datos: importar, validar y publicar

1. Copie la planilla en `data/raw/<distancia>/` y regístrela en `data/sources.json` (hoja principal + hojas de control).
2. `npm run data:import` — muestra totales, errores y la **vista previa de cambios** frente a lo publicado. Escribe:
   - `data/reports/validation-report.md` (sin nombres, se puede versionar)
   - `data/private/reports/validation-report.md` (con nombres, privado)
3. Revise el informe. Si hay errores bloqueantes, `data:publish` se niega a publicar (o use `--withhold-blocked` para retener solo esos registros).
4. `npm run data:publish -- --note "motivo"` — respalda la versión anterior en `data/versions/` y anota el cambio en `data/versions/CHANGELOG.md`.
5. Vuelva a compilar y desplegar.

La importación es idempotente: el mismo archivo produce exactamente la misma versión (comprobado en las pruebas).

### Correcciones

Las solicitudes del sitio **nunca** cambian resultados. Una persona de la organización revisa y, si corresponde, agrega a `data/corrections.json`:

```json
{
  "id": "2026-12-03-01",
  "entryId": "5k-uw3s3d",
  "field": "fullName",
  "newValue": "Nombre Corregido",
  "reason": "Solicitud de la atleta con documento",
  "approvedBy": "Nombre de quien aprueba",
  "date": "2026-12-03T10:00:00Z"
}
```

Campos admitidos: `fullName`, `bibNumber`, `competitionDivision`, `categoryId`, `club`, `resultStatus`, `gunTimeMs`, `chipTimeMs` (tiempos en milisegundos). Luego `data:import` → revisar → `data:publish` → desplegar. Clasificaciones, podios, certificados, exportaciones y estadísticas se recalculan solos; el `entryId` (y la URL) no cambia.

Si una planilla corregida cambia un dorsal en origen, agregue un alias en `data/entry-ids.json` (`"aliases": { "5k:999": "5k:275" }`) para conservar la URL.

---

## Reglas de clasificación y premiación (configurables en `config/event.ts`)

- **Base de clasificación:** el orden oficial de la planilla (columna «Puesto»). Ese orden **no** coincide exactamente con ninguna columna de tiempo (30 pares invertidos respecto del tiempo general y 22 respecto del chip), por lo que se conserva tal cual y se documenta. Cambie `rankingBasis` a `"gun"` o `"chip"` si la organización confirma otra base.
- **Tiempo oficial:** «Tiempo Gral.» (tiempo general, desde la señal de salida). El tiempo chip se muestra aparte.
- **Empates** (solo con base por tiempo): mismo milisegundo = misma posición (1, 2, 2, 4). Nunca se usan valores redondeados.
- **Categorías:** Juvenil (15 a 19), Mayores (20 a 35), Master (35 o más), cada una por separado para mujeres y hombres, tal como en la planilla.
- **Podios:** 3 por grupo (`podiumSize`). Sin doble premio (`allowMultipleAwards: false`, del brief de diseño): quien sube al podio general no repite en su categoría y sube el siguiente. El control cruzado compara la planilla por categorías con la clasificación, no con el podio. En 1.5K los podios son solo por categoría (Niños, Damas y Varones).
- **Estado:** podios marcados como «pendientes de confirmación» (`awards.status = "provisional"`) y resultados como «pendientes de confirmación oficial» (`EVENT.publicationStatus`). Cambie ambos a `confirmed` / `official` solo con confirmación escrita.
- Si un podio calculado no coincide con la hoja oficial por categorías, se **retiene** automáticamente.

## Privacidad

- Nunca se publican fechas de nacimiento, documentos, teléfonos, correos ni datos médicos; las planillas originales no se despliegan.
- **Menores de edad:** la categoría Juvenil (15–19) puede incluir menores. Mientras `PRIVACY.minorsPublicationAuthorized` sea `false`, se muestra solo primer nombre + iniciales, sin club, sin vista previa social personalizada y sin indexación. Con `PRIVACY.minorsExportsWithInitials: true` (activado el 2026-12-09) descargan certificado e historia que muestran solo primer nombre e iniciales, igual que la página pública. El nombre completo no existe en el conjunto público ni en el índice de búsqueda.
- Las páginas individuales tienen `noindex` y no aparecen en el sitemap mientras `indexAthletePages` sea `false`.

## Certificados e historias de Instagram

En la ficha de cada corredor, la sección **«Tu logro, para siempre»** ofrece:

- **Tu certificado:** PDF A4 horizontal (297 × 210 mm, una página, vectorial, fuentes incrustadas), «Certificado de participación» o «Certificado de podio» con la insignia 1°/2°/3° (oro, plata, bronce). Vista previa y vista ampliada.
- **Comparte tu logro:** historia de Instagram de 1080 × 1920 (PNG opaco), con el recorrido de la distancia, el dorsal, el tiempo, el ritmo y los puestos. Se comparte con el menú nativo del dispositivo (Web Share API con archivos, solo donde `navigator.canShare({ files })` lo permite) o se descarga; si el navegador no permite compartir archivos se muestran los pasos para subirla a mano y un enlace a Instagram.

**Diseño:** `EXAMPLES/` es la referencia visual. `lib/certificates/certificate-a4.ts` y `story.ts` calculan el diseño (primitivas con posiciones absolutas, medidas con fontkit); `render-pdf.ts` (pdf-lib) y `render-satori.tsx` (`next/og`) los dibujan, así que PDF y PNG coinciden. Dorsal: `bib.ts` (1 a 4 dígitos); insignia: `badge.ts`. Fuentes OFL en `assets/fonts/` (Barlow Condensed, Instrument Serif, Montserrat). Logotipos y recorrido 5K: trazos vectoriales en `lib/brand/artwork.ts`, generados con `scripts/brand/trace_artwork.py` (no editar a mano).

**Datos:** `lib/exports/model.ts` arma y valida (zod) los datos de cada exporte a partir del conjunto publicado; nada viene del navegador. Reglas:

- Solo corredores con estado «Finalizó», públicos y con resultado completo. «No largó», «No finalizó», «Descalificado», pendientes, anónimos y menores (salvo autorización) ven un mensaje en lugar de los botones.
- El podio sale de la **premiación publicada** (con la regla sin doble premio), no del puesto de categoría: quien ganó la general no recibe además el podio de su categoría. Los podios retenidos no se imprimen.
- «Resultado provisional» aparece mientras `EVENT.publicationStatus` no sea `official` o el podio no esté confirmado.
- «Llegada» es la hora de reloj (largada + tiempo de pistola); si falta un dato, se omite.
- Nombres de archivo: `Certificado_OPSRUN26_Dorsal-132.pdf`, `Certificado_Podio_1_OPSRUN26_Dorsal-275.pdf`, `Historia_OPSRUN26_Dorsal-132.png`, `Historia_Podio_N_OPSRUN26_Dorsal-…png` (solo el dorsal, nunca el nombre).

**Caché:** clave `evento:participante:versión del dataset:huella del resultado:versión de plantilla:formato` (LRU en memoria) y `ETag`; con `?v={huella}` la respuesta es inmutable. Cada respuesta lleva `X-Export-Entry` y `X-Export-Fingerprint`, y la página descarta cualquier archivo que no sea del corredor y la versión que muestra. Al corregir un resultado cambia la huella y se regeneran los archivos. Cambiar el diseño exige subir `EXPORT_TEMPLATE_VERSION`.

**Auditoría:** `npm run data:audit-exports` revisa todo el conjunto publicado (variantes por distancia, motivos de exclusión, empates, diferencias entre puesto y premio, datos faltantes) y escribe `data/reports/export-audit.md` sin nombres. Termina con error si un finalizador publicado no puede exportarse por datos incompletos.

**Auditoría completa (antes de anunciar las descargas):**

1. `npm run audit:results` — conciliación **independiente** con la planilla oficial: vuelve a leer el XLSX con un lector propio (Python, sin dependencias ni código de la app), recalcula tiempos, ritmo, puestos general / por género / por categoría, totales y podios (con la regla configurada y con «puesto de categoría 1–3») y los compara registro por registro con `data/public/results.json`. Escribe en `audit/` (excluida de Git): `results_reconciliation.csv`, `podium_verification.csv`, `unresolved_records.csv` y `results_summary.json`, solo con dorsales e IDs. Termina con error si un valor publicado no coincide con la planilla.
2. `npm run build && npx next start -p 3100` y, en otra terminal, `npm run audit:exports` (opciones: `--base <url>`, `--concurrency 4`, `--save`). Pide a las **rutas reales** el PDF, la vista previa y la historia de **cada** corredor elegible y valida los archivos: PDF de una página A4 horizontal con el texto del corredor (nombre, tiempo, ritmo, puestos y totales, dorsal, categoría, insignia, aviso provisional) y sin nombres ajenos; PNG de 1080 × 1920 opaco; nombres de archivo y cabeceras. Los no elegibles deben recibir 403. Escribe `audit/export_coverage.csv` y `.json`; con `--save`, los archivos en `audit/exports/`. Termina con error si un solo corredor falla.

**Pruebas:** `npx vitest run tests/unit/exports-model.test.ts` (reglas), `tests/integration/certificate.test.ts` (diseño de todos los corredores elegibles dentro de la página; PDF y PNG reales) y `tests/integration/exports-render.test.ts` (variantes de muestra: `EXPORT_OUT=<carpeta>` guarda los archivos para revisarlos).

La imagen para compartir de cada ficha (Open Graph, 1200×630) sigue siendo el dorsal con el resultado (`lib/certificates/scene.ts`).

## Despliegue (Vercel recomendado)

1. Importe el repositorio en Vercel (detecta Next.js; no requiere configuración adicional).
2. Defina `NEXT_PUBLIC_SITE_URL`, `CONTACT_FORM_SECRET` y, si habilita el formulario, `CONTACT_DELIVERY=webhook` + `CONTACT_WEBHOOK_URL`.
3. Despliegue. Las cabeceras de seguridad (CSP, HSTS, X-Frame-Options, etc.) y las redirecciones están en `next.config.ts`.

`data/public/results.json` debe estar en el repositorio; `data/raw/` y `data/private/` nunca deben subirse.

## Limitaciones conocidas

- **1.5K:** no se recibió archivo de resultados. La distancia aparece como «resultados aún no publicados».
- **Sin parciales:** la planilla no tiene puntos de control; la sección de parciales no se muestra (el validador está listo para cuando existan).
- **Contacto:** no hay canales verificados en `EVENT.contact` ni un destino configurado; el formulario permanece oculto hasta configurar `CONTACT_DELIVERY`.
- **Auspiciadores:** la lista viene de las publicaciones de Instagram (`SPONSORS` en `config/event.ts`); se muestran como texto hasta recibir los logotipos oficiales en `public/brand/`.
- **Cifras de la causa:** porcentaje donado, Bs recaudados y cirugías (`CAUSE` en `config/event.ts`) no se muestran hasta que la organización los confirme.
- **Fotos:** espacios neutros con el tratamiento duotono hasta recibir fotos (sin rostros de niños sin consentimiento escrito).
- El límite de frecuencia del formulario es en memoria (por instancia); se complementa con honeypot y token firmado.
- **Recorrido 1.5K:** no hay un recorrido oficial legible. La historia del 1.5K usa un panel sin mapa (cuadrícula, salida/meta y la distancia), nunca el recorrido del 5K. El recorrido 5K se trazó de la referencia de `EXAMPLES/` (coincide con la publicación «el RECORRIDO»).
- **Logotipos PEP y Macor:** solo existen en `EXAMPLES/`, de donde se trazaron (resolución limitada). Reemplazar por los archivos oficiales cuando lleguen y regenerar `lib/brand/artwork.ts`.
- **Instagram:** la web no puede abrir el editor de historias de Instagram con la imagen ya cargada (Meta solo lo admite desde apps nativas con un App ID). El sitio usa el menú de compartir del dispositivo, la descarga y un enlace simple a Instagram. Que Instagram aparezca en ese menú depende del dispositivo.
- **Regla de premiación (pendiente de la organización):** con `allowMultipleAwards: false` (sin doble premio) los podios de Juvenil Varones, Mayor Damas, Master Damas y Master Varones no coinciden con los puestos 1–3 de categoría, y el certificado puede mostrar, por ejemplo, «1° Master Damas» junto a «categoría 2 de 17». Si la organización premia por puesto de categoría, poner `allowMultipleAwards: true` en `config/event.ts`, `npm run data:import`, `npm run data:publish -- --note "…"` y volver a auditar (`audit:results`, `audit:exports`).
- **Revisión de datos de la planilla:** ver `audit/unresolved_records.csv` (dorsales 1 y 4 sin atleta; tiempo chip del dorsal 275 calculado con una fórmula; sexo registrado del dorsal 252, que recibe un podio de Mayor Damas; columna Puesto que no sigue el orden de tiempo, sin efecto en los podios).
- **Menores en podio:** 8 ganadores de podio son menores; su certificado de podio e historia muestran solo primer nombre e iniciales (`PRIVACY.minorsExportsWithInitials`).
- **Dorsales 1 y 4:** sin atleta en la planilla, por lo que no tienen certificado ni historia hasta que la organización indique quién corrió.
