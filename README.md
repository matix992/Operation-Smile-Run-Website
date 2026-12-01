# Resultados · Carrera Benéfica Operación Sonrisa CCS 2026

Sitio de resultados de la carrera benéfica del **Club Estudiantil Operación Sonrisa CCS** (Cochabamba, 29 de noviembre de 2026), a beneficio de la Fundación Operación Sonrisa Bolivia.

Busca a un atleta por nombre o dorsal, ve su resultado, sus posiciones (general, por género y por categoría), la premiación, descarga su certificado y comparte el resultado por WhatsApp.

> El sitio anterior (página promocional previa a la carrera, con textos de ejemplo) se conserva sin cambios en `legacy/prerace-site/`.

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
| `/resultados?distancia=5k&genero=femenino&categoria=mayores&q=&page=1&por=50` | Clasificación con filtros en la URL, orden por columnas y paginación |
| `/resultados/{entryId}` | Resultado individual (estático, URL estable) + imagen Open Graph propia |
| `/premiacion?distancia=5k&genero=&categoria=` | Podios generales y por categoría |
| `/evento`, `/contacto`, `/privacidad` | Información, correcciones, privacidad |
| `/api/certificado/{entryId}?formato=png\|pdf` | Certificado personalizado (A4 apaisado) |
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

## Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL absoluta de producción (canonical, Open Graph, sitemap, enlace de verificación del certificado). **Obligatoria en producción.** |
| `CONTACT_DELIVERY` | `none` (por defecto: el formulario se oculta), `webhook` o `file` |
| `CONTACT_WEBHOOK_URL` / `CONTACT_WEBHOOK_SECRET` | Destino de las solicitudes (Make, Zapier, n8n, Slack…) y secreto opcional (cabecera `X-Webhook-Secret`) |
| `CONTACT_FORM_SECRET` | Firma del token anti-spam del formulario. Use una cadena aleatoria larga. |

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
- **Podios:** 3 por grupo (`podiumSize`). Sin regla que lo prohíba, una persona puede figurar en la general y en su categoría (`allowMultipleAwards`).
- **Estado:** podios marcados como «pendientes de confirmación» (`awards.status = "provisional"`) y resultados como «pendientes de confirmación oficial» (`EVENT.publicationStatus`). Cambie ambos a `confirmed` / `official` solo con confirmación escrita.
- Si un podio calculado no coincide con la hoja oficial por categorías, se **retiene** automáticamente.

## Privacidad

- Nunca se publican fechas de nacimiento, documentos, teléfonos, correos ni datos médicos; las planillas originales no se despliegan.
- **Menores de edad:** la categoría Juvenil (15–19) puede incluir menores. Mientras `PRIVACY.minorsPublicationAuthorized` sea `false`, se muestra solo primer nombre + iniciales, sin club, sin vista previa social personalizada, sin certificado descargable y sin indexación. El nombre completo no existe en el conjunto público ni en el índice de búsqueda.
- Las páginas individuales tienen `noindex` y no aparecen en el sitemap mientras `indexAthletePages` sea `false`.

## Certificados

`lib/certificates/certificate.tsx` genera el PNG (1754×1240, A4 apaisado a 150 ppp) con `next/og` y el PDF con `pdf-lib`. Usa las fuentes Fira Sans (licencia OFL, en `assets/fonts/`) y los logotipos de `public/branding/` sin deformarlos ni recolorearlos. Solo se emiten para atletas identificados, públicos y con estado «Finalizó».

## Despliegue (Vercel recomendado)

1. Importe el repositorio en Vercel (detecta Next.js; no requiere configuración adicional).
2. Defina `NEXT_PUBLIC_SITE_URL`, `CONTACT_FORM_SECRET` y, si habilita el formulario, `CONTACT_DELIVERY=webhook` + `CONTACT_WEBHOOK_URL`.
3. Despliegue. Las cabeceras de seguridad (CSP, HSTS, X-Frame-Options, etc.) y las redirecciones están en `next.config.ts`.

`data/public/results.json` debe estar en el repositorio; `data/raw/` y `data/private/` nunca deben subirse.

## Limitaciones conocidas

- **1.5K:** no se recibió archivo de resultados. La distancia aparece como «resultados aún no publicados».
- **Sin parciales:** la planilla no tiene puntos de control; la sección de parciales no se muestra (el validador está listo para cuando existan).
- **Contacto:** no hay canales verificados en `EVENT.contact` ni un destino configurado; el formulario permanece oculto hasta configurar `CONTACT_DELIVERY`.
- **Patrocinadores:** no se recibió una lista confirmada; no se muestra sección de patrocinio.
- El límite de frecuencia del formulario es en memoria (por instancia); se complementa con honeypot y token firmado.
