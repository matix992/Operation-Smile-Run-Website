# Informe de validación de datos

Generado: 2026-11-29T14:57:31Z · Versión de datos públicos: `90d36bc7784d`

> Versión pública: los atletas se identifican por dorsal y entryId.

## Resumen

| Distancia | Filas en origen | Importadas | Identificadas | Sin identificar | Llegadas clasificadas | Estado desconocido | Hora de partida (planilla) |
|---|---|---|---|---|---|---|---|
| 5k | 146 | 146 | 144 | 2 | 146 | 0 | 07:07:04 |

- Distancias sin archivo de resultados: 1.5k
- Errores bloqueantes: **0** · Advertencias: **20** · Notas: 64
- Identificadores nuevos asignados en esta importación: 0
- Correcciones aplicadas: 0
- Publicación: 107 públicas, 37 restringidas (categorías con posibles menores), 2 sin identificar

### Archivos de origen
- `data/raw/5k/CARRERA BENEFICA RESULTADOS.xlsx` — sha256 `3d820ca518859c64951cf19778830e9156b8c49034c43333fa64f630633dec46`

## Errores bloqueantes
Ninguno.

## Registros que requieren revisión manual
- **FORMULA_VALUE** El tiempo chip del dorsal 275 proviene de una fórmula (=+G9-L10) en G8, no de un registro de cronometraje. _(dorsal 275 · 5k-2rn6ee · Resultados generales fila 8)_
- **CHIP_GT_GUN** Tiempo chip (19:14,566) mayor que el tiempo general (17:56,000) para el dorsal 275. El tiempo chip se retiene hasta su verificación. _(dorsal 275 · 5k-2rn6ee · Resultados generales fila 8)_
- **UNMATCHED_TIMING_RECORD** El dorsal 1 tiene tiempo registrado pero no tiene atleta asociado. Se publica como "Atleta sin identificar" hasta su verificación. _(dorsal 1 · 5k-4bykz5 · Resultados generales fila 66)_
- **UNMATCHED_TIMING_RECORD** El dorsal 4 tiene tiempo registrado pero no tiene atleta asociado (la planilla muestra #N/A). Se publica como "Atleta sin identificar" hasta su verificación. _(dorsal 4 · 5k-8qgwg9 · Resultados generales fila 128)_
- **RANK_ORDER_VS_TIME** El orden oficial (columna Puesto) no coincide con el orden por tiempo general en 30 pares consecutivos. Se conserva el orden oficial; la base de clasificación debe confirmarse con el cronometrador.
- **RANK_ORDER_VS_TIME** El orden oficial (columna Puesto) no coincide con el orden por tiempo chip en 22 pares consecutivos. Se conserva el orden oficial; la base de clasificación debe confirmarse con el cronometrador.
- **CROSSCHECK_MISMATCH** "Por categorías" difiere de la clasificación general para el dorsal 275: tiempo chip (17:09,566 frente a retenido). Se publica el valor de la clasificación general. _(dorsal 275 · 5k-2rn6ee · Por categorías fila 31)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 5.º; calculado: 6.º (dorsal 184). _(dorsal 184 · 5k-8yjume · Por categorías fila 53)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 6.º; calculado: 7.º (dorsal 186). _(dorsal 186 · 5k-dxne8y · Por categorías fila 54)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 7.º; calculado: 8.º (dorsal 182). _(dorsal 182 · 5k-42q5jc · Por categorías fila 55)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 8.º; calculado: 9.º (dorsal 193). _(dorsal 193 · 5k-ycujxs · Por categorías fila 56)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 9.º; calculado: 10.º (dorsal 188). _(dorsal 188 · 5k-gacwjz · Por categorías fila 57)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 10.º; calculado: 11.º (dorsal 195). _(dorsal 195 · 5k-c98wky · Por categorías fila 58)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 11.º; calculado: 12.º (dorsal 194). _(dorsal 194 · 5k-eh9rdu · Por categorías fila 59)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 12.º; calculado: 13.º (dorsal 190). _(dorsal 190 · 5k-8dn8ra · Por categorías fila 60)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 13.º; calculado: 14.º (dorsal 196). _(dorsal 196 · 5k-yaxxzx · Por categorías fila 61)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 14.º; calculado: 15.º (dorsal 245). _(dorsal 245 · 5k-shfaxv · Por categorías fila 62)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 15.º; calculado: 16.º (dorsal 181). _(dorsal 181 · 5k-w3hnwr · Por categorías fila 63)_
- **CATEGORY_RANK_MISMATCH** Puesto por categoría en "Por categorías": 16.º; calculado: 17.º (dorsal 191). _(dorsal 191 · 5k-jdm6qj · Por categorías fila 64)_
- **CROSSCHECK_MISSING** El dorsal 198 está en la clasificación general pero no figura en "Por categorías". Su puesto por categoría se calcula desde la clasificación general (5.º). _(dorsal 198 · 5k-ve7gy3)_

## Podios: comparación con la planilla oficial por categorías
- General Femenino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 73 llegadas
- General Masculino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 71 llegadas
- Juvenil Femenino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 21 llegadas
- Juvenil Masculino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 16 llegadas
- Mayores Femenino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 35 llegadas
- Mayores Masculino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 39 llegadas
- Master Femenino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 17 llegadas
- Master Masculino (5k): coincide / sin registro oficial que contradiga · 3 puestos de podio de 16 llegadas

## Notas detalladas
- **NAME_WHITESPACE** Espacios sobrantes en el nombre del dorsal 86 normalizados. _(dorsal 86 · 5k-yqzk3y · Resultados generales fila 22)_
- **NAME_WHITESPACE** Espacios sobrantes en el nombre del dorsal 117 normalizados. _(dorsal 117 · 5k-shkhpz · Resultados generales fila 79)_
- **NAME_WHITESPACE** Espacios sobrantes en el nombre del dorsal 83 normalizados. _(dorsal 83 · 5k-jdnywm · Resultados generales fila 106)_
- **NAME_WHITESPACE** Espacios sobrantes en el nombre del dorsal 61 normalizados. _(dorsal 61 · 5k-cf5qwb · Resultados generales fila 107)_
- **NAME_WHITESPACE** Espacios sobrantes en el nombre del dorsal 167 normalizados. _(dorsal 167 · 5k-5mcs4b · Resultados generales fila 109)_
- **NAME_WHITESPACE** Espacios sobrantes en el nombre del dorsal 295 normalizados. _(dorsal 295 · 5k-yja6fm · Resultados generales fila 137)_
- **RANK_ORDER_PAIR** Puesto 12 (dorsal 85) tiene tiempo general 22:23 y el puesto 13 (dorsal 257) 22:16 (diferencia 7.4 s). _(dorsal 85)_
- **RANK_ORDER_PAIR** Puesto 24 (dorsal 106) tiene tiempo general 24:42 y el puesto 25 (dorsal 98) 24:42 (diferencia 0.4 s). _(dorsal 106)_
- **RANK_ORDER_PAIR** Puesto 26 (dorsal 266) tiene tiempo general 25:00 y el puesto 27 (dorsal 286) 24:54 (diferencia 5.9 s). _(dorsal 266)_
- **RANK_ORDER_PAIR** Puesto 30 (dorsal 252) tiene tiempo general 25:36 y el puesto 31 (dorsal 187) 25:27 (diferencia 9.2 s). _(dorsal 252)_
- **RANK_ORDER_PAIR** Puesto 32 (dorsal 128) tiene tiempo general 25:42 y el puesto 33 (dorsal 270) 25:38 (diferencia 4.0 s). _(dorsal 128)_
- **RANK_ORDER_PAIR** Puesto 35 (dorsal 88) tiene tiempo general 26:06 y el puesto 36 (dorsal 178) 26:00 (diferencia 6.7 s). _(dorsal 88)_
- **RANK_ORDER_PAIR** Puesto 51 (dorsal 282) tiene tiempo general 27:34 y el puesto 52 (dorsal 256) 27:31 (diferencia 2.6 s). _(dorsal 282)_
- **RANK_ORDER_PAIR** Puesto 56 (dorsal 58) tiene tiempo general 27:56 y el puesto 57 (dorsal 148) 27:51 (diferencia 5.9 s). _(dorsal 58)_
- **RANK_ORDER_PAIR** Puesto 61 (dorsal 136) tiene tiempo general 28:12 y el puesto 62 (dorsal 110) 28:12 (diferencia 0.4 s). _(dorsal 136)_
- **RANK_ORDER_PAIR** Puesto 69 (dorsal 171) tiene tiempo general 29:17 y el puesto 70 (dorsal 89) 29:15 (diferencia 1.5 s). _(dorsal 171)_
- **RANK_ORDER_PAIR** Puesto 71 (dorsal 113) tiene tiempo general 29:24 y el puesto 72 (dorsal 117) 29:18 (diferencia 5.9 s). _(dorsal 113)_
- **RANK_ORDER_PAIR** Puesto 74 (dorsal 141) tiene tiempo general 30:04 y el puesto 75 (dorsal 150) 29:46 (diferencia 18.4 s). _(dorsal 141)_
- **RANK_ORDER_PAIR** Puesto 77 (dorsal 280) tiene tiempo general 30:18 y el puesto 78 (dorsal 143) 30:06 (diferencia 11.7 s). _(dorsal 280)_
- **RANK_ORDER_PAIR** Puesto 87 (dorsal 281) tiene tiempo general 31:47 y el puesto 88 (dorsal 290) 31:45 (diferencia 1.7 s). _(dorsal 281)_
- **RANK_ORDER_PAIR** Puesto 88 (dorsal 290) tiene tiempo general 31:45 y el puesto 89 (dorsal 262) 31:32 (diferencia 13.8 s). _(dorsal 290)_
- **RANK_ORDER_PAIR** Puesto 90 (dorsal 132) tiene tiempo general 31:53 y el puesto 91 (dorsal 182) 31:50 (diferencia 3.4 s). _(dorsal 132)_
- **RANK_ORDER_PAIR** Puesto 92 (dorsal 119) tiene tiempo general 32:47 y el puesto 93 (dorsal 259) 32:12 (diferencia 35.1 s). _(dorsal 119)_
- **RANK_ORDER_PAIR** Puesto 94 (dorsal 147) tiene tiempo general 32:16 y el puesto 95 (dorsal 97) 32:10 (diferencia 6.7 s). _(dorsal 147)_
- **RANK_ORDER_PAIR** Puesto 95 (dorsal 97) tiene tiempo general 32:10 y el puesto 96 (dorsal 92) 31:54 (diferencia 15.9 s). _(dorsal 97)_
- **RANK_ORDER_PAIR** Puesto 97 (dorsal 193) tiene tiempo general 32:36 y el puesto 98 (dorsal 104) 32:19 (diferencia 17.5 s). _(dorsal 193)_
- **RANK_ORDER_PAIR** Puesto 99 (dorsal 83) tiene tiempo general 32:38 y el puesto 100 (dorsal 61) 31:56 (diferencia 42.2 s). _(dorsal 83)_
- **RANK_ORDER_PAIR** Puesto 102 (dorsal 167) tiene tiempo general 33:02 y el puesto 103 (dorsal 274) 32:59 (diferencia 3.3 s). _(dorsal 167)_
- **RANK_ORDER_PAIR** Puesto 103 (dorsal 274) tiene tiempo general 32:59 y el puesto 104 (dorsal 90) 32:58 (diferencia 1.2 s). _(dorsal 274)_
- **RANK_ORDER_PAIR** Puesto 107 (dorsal 188) tiene tiempo general 33:26 y el puesto 108 (dorsal 261) 33:17 (diferencia 8.4 s). _(dorsal 188)_
- **RANK_ORDER_PAIR** Puesto 111 (dorsal 298) tiene tiempo general 33:36 y el puesto 112 (dorsal 285) 33:34 (diferencia 2.2 s). _(dorsal 298)_
- **RANK_ORDER_PAIR** Puesto 124 (dorsal 279) tiene tiempo general 36:44 y el puesto 125 (dorsal 130) 36:32 (diferencia 12.0 s). _(dorsal 279)_
- **RANK_ORDER_PAIR** Puesto 129 (dorsal 255) tiene tiempo general 37:50 y el puesto 130 (dorsal 295) 37:28 (diferencia 21.7 s). _(dorsal 255)_
- **RANK_ORDER_PAIR** Puesto 133 (dorsal 63) tiene tiempo general 39:00 y el puesto 134 (dorsal 62) 38:59 (diferencia 0.4 s). _(dorsal 63)_
- **RANK_ORDER_PAIR** Puesto 136 (dorsal 107) tiene tiempo general 39:37 y el puesto 137 (dorsal 247) 39:37 (diferencia 0.0 s). _(dorsal 107)_
- **RANK_ORDER_PAIR** Puesto 144 (dorsal 191) tiene tiempo general 45:37 y el puesto 145 (dorsal 149) 45:30 (diferencia 7.3 s). _(dorsal 191)_
- **RANK_ORDER_PAIR** Puesto 69 (dorsal 171) tiene tiempo chip 29:15 y el puesto 70 (dorsal 89) 29:06 (diferencia 8.5 s). _(dorsal 171)_
- **RANK_ORDER_PAIR** Puesto 71 (dorsal 113) tiene tiempo chip 29:19 y el puesto 72 (dorsal 117) 29:13 (diferencia 5.9 s). _(dorsal 113)_
- **RANK_ORDER_PAIR** Puesto 74 (dorsal 141) tiene tiempo chip 30:04 y el puesto 75 (dorsal 150) 29:44 (diferencia 20.4 s). _(dorsal 141)_
- **RANK_ORDER_PAIR** Puesto 77 (dorsal 280) tiene tiempo chip 30:18 y el puesto 78 (dorsal 143) 30:02 (diferencia 15.7 s). _(dorsal 280)_
- **RANK_ORDER_PAIR** Puesto 87 (dorsal 281) tiene tiempo chip 31:46 y el puesto 88 (dorsal 290) 31:41 (diferencia 4.7 s). _(dorsal 281)_
- **RANK_ORDER_PAIR** Puesto 88 (dorsal 290) tiene tiempo chip 31:41 y el puesto 89 (dorsal 262) 31:30 (diferencia 11.8 s). _(dorsal 290)_
- **RANK_ORDER_PAIR** Puesto 90 (dorsal 132) tiene tiempo chip 31:49 y el puesto 91 (dorsal 182) 31:45 (diferencia 4.4 s). _(dorsal 132)_
- **RANK_ORDER_PAIR** Puesto 92 (dorsal 119) tiene tiempo chip 32:44 y el puesto 93 (dorsal 259) 32:07 (diferencia 37.1 s). _(dorsal 119)_
- **RANK_ORDER_PAIR** Puesto 93 (dorsal 259) tiene tiempo chip 32:07 y el puesto 94 (dorsal 147) 32:04 (diferencia 2.9 s). _(dorsal 259)_
- **RANK_ORDER_PAIR** Puesto 95 (dorsal 97) tiene tiempo chip 32:10 y el puesto 96 (dorsal 92) 31:47 (diferencia 22.9 s). _(dorsal 97)_
- **RANK_ORDER_PAIR** Puesto 97 (dorsal 193) tiene tiempo chip 32:36 y el puesto 98 (dorsal 104) 32:07 (diferencia 29.5 s). _(dorsal 193)_
- **RANK_ORDER_PAIR** Puesto 99 (dorsal 83) tiene tiempo chip 32:28 y el puesto 100 (dorsal 61) 31:51 (diferencia 37.2 s). _(dorsal 83)_
- **RANK_ORDER_PAIR** Puesto 101 (dorsal 84) tiene tiempo chip 32:52 y el puesto 102 (dorsal 167) 32:50 (diferencia 1.8 s). _(dorsal 84)_
- **RANK_ORDER_PAIR** Puesto 102 (dorsal 167) tiene tiempo chip 32:50 y el puesto 103 (dorsal 274) 32:49 (diferencia 1.3 s). _(dorsal 167)_
- **RANK_ORDER_PAIR** Puesto 103 (dorsal 274) tiene tiempo chip 32:49 y el puesto 104 (dorsal 90) 32:49 (diferencia 0.2 s). _(dorsal 274)_
- **RANK_ORDER_PAIR** Puesto 107 (dorsal 188) tiene tiempo chip 33:24 y el puesto 108 (dorsal 261) 33:11 (diferencia 12.4 s). _(dorsal 188)_
- **RANK_ORDER_PAIR** Puesto 109 (dorsal 195) tiene tiempo chip 33:21 y el puesto 110 (dorsal 133) 33:17 (diferencia 3.9 s). _(dorsal 195)_
- **RANK_ORDER_PAIR** Puesto 111 (dorsal 298) tiene tiempo chip 33:30 y el puesto 112 (dorsal 285) 33:28 (diferencia 2.2 s). _(dorsal 298)_
- **RANK_ORDER_PAIR** Puesto 124 (dorsal 279) tiene tiempo chip 36:44 y el puesto 125 (dorsal 130) 36:32 (diferencia 12.0 s). _(dorsal 279)_
- **RANK_ORDER_PAIR** Puesto 129 (dorsal 255) tiene tiempo chip 37:50 y el puesto 130 (dorsal 295) 37:28 (diferencia 21.7 s). _(dorsal 255)_
- **RANK_ORDER_PAIR** Puesto 143 (dorsal 299) tiene tiempo chip 45:34 y el puesto 144 (dorsal 191) 45:31 (diferencia 3.2 s). _(dorsal 299)_
- **RANK_ORDER_PAIR** Puesto 144 (dorsal 191) tiene tiempo chip 45:31 y el puesto 145 (dorsal 149) 45:30 (diferencia 1.3 s). _(dorsal 191)_
- **AWARD_MATCH** Podio Juvenil Femenino: coincide con "Por categorías". _(cronosports-5k)_
- **AWARD_MATCH** Podio Juvenil Masculino: coincide con "Por categorías". _(cronosports-5k)_
- **AWARD_MATCH** Podio Master Femenino: coincide con "Por categorías". _(cronosports-5k)_
- **AWARD_MATCH** Podio Master Masculino: coincide con "Por categorías". _(cronosports-5k)_
- **AWARD_MATCH** Podio Mayores Femenino: coincide con "Por categorías". _(cronosports-5k)_
- **AWARD_MATCH** Podio Mayores Masculino: coincide con "Por categorías". _(cronosports-5k)_
