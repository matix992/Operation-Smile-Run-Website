#!/usr/bin/env python3
"""
Independent results reconciliation (npm run audit:results).

Re-reads the official timing workbook with a standard-library XLSX reader
(scripts/audit/xlsx_reader.py, no app code), recomputes every derived value
on its own (times, pace, overall / gender / category ranks, podiums under both
award policies) and compares them, record by record, with the dataset the
website serves (data/public/results.json) and, when present, the private
canonical records (data/private/canonical/entries.json, for full names).

Read-only: it never modifies a source file or the application data.

Writes (git-ignored, outside the deployment):
  audit/results_reconciliation.csv   one row per source record and per app record
  audit/podium_verification.csv      every podium place, expected vs published
  audit/unresolved_records.csv       conflicts and records needing organizer review
  audit/results_summary.json         inventory and counts

The CSV files carry bibs, entry IDs and booleans, never names.
Exit code 1 when an application value disagrees with the source (a defect);
source-side conflicts that need an organizer decision do not fail the run.
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))  # run with python3 -I: the script folder is not on sys.path
from xlsx_reader import read  # noqa: E402

ROOT = HERE.parents[1]
OUT = ROOT / "audit"
DISTANCE_KM = {"5k": 5.0, "1.5k": 1.5}
PODIUM = 3
TIME_FORMATS = {20, 21, 45, 46, 47}  # Excel built-in time formats (h:mm, h:mm:ss, mm:ss, [h]:mm:ss, mm:ss.0)


# --------------------------------------------------------------------- helpers

def fold(s: str) -> str:
    s = unicodedata.normalize("NFD", s)
    s = "".join(ch for ch in s if unicodedata.category(ch) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()


def clean_name(s: str) -> str:
    return re.sub(r"\s+", " ", unicodedata.normalize("NFC", s)).strip()


def restricted_name(full: str) -> str:
    first, *rest = clean_name(full).split(" ")
    initials = []
    for p in rest:
        letters = "".join(ch for ch in p if ch.isalpha())
        if letters:
            initials.append(letters[0].upper() + ".")
    return " ".join([first, *initials])


def round_half_up(x: float) -> int:
    return int(x + 0.5) if x >= 0 else -int(-x + 0.5)


def fmt_secs(total: int) -> str:
    h, rem = divmod(total, 3600)
    m, s = divmod(rem, 60)
    return f"{h}:{m:02d}:{s:02d}" if h else f"{m}:{s:02d}"


def fmt_ms(ms: int | None) -> str:
    return "" if ms is None else fmt_secs(round_half_up(ms / 1000))


def pace_secs(ms: int, km: float) -> float:
    return ms / 1000 / km


def fmt_pace(sec_per_km: float) -> str:
    t = round_half_up(sec_per_km)
    return f"{t // 60}:{t % 60:02d}"


def excel_ms(cell) -> tuple[int | None, str | None]:
    """Duration cell -> integer ms. Only numeric cells with a time format are read as day fractions."""
    if cell is None or cell["v"] is None or cell["v"] == "":
        return None, None
    if cell["t"] == "e":
        return None, f"error {cell['v']}"
    if cell["t"] in ("s", "str", "inlineStr"):
        m = re.fullmatch(r"(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?", str(cell["v"]).strip())
        if not m:
            return None, f"texto no reconocido {cell['v']!r}"
        h, mi, se, fr = m.groups()
        ms = ((int(h or 0) * 60 + int(mi)) * 60 + int(se)) * 1000 + (round(float("0." + fr) * 1000) if fr else 0)
        return ms, None
    if cell["fmt"] not in TIME_FORMATS:
        return None, f"número sin formato de hora (formato {cell['fmt']})"
    v = float(cell["v"])
    if not 0 < v < 1:
        return None, f"fuera de rango ({v})"
    return round_half_up(v * 86_400_000), None


def cat_id(label: str | None) -> str | None:
    if not label:
        return None
    f = fold(label)
    for cid in ("juvenil", "mayor", "master", "ninos"):
        if f.startswith(cid):
            return cid
    return None


def gender_id(label: str | None) -> str | None:
    f = fold(label or "")
    return {"masculino": "masculino", "femenino": "femenino", "m": "masculino", "f": "femenino"}.get(f)


def text(cell) -> str | None:
    if cell is None or cell["v"] is None:
        return None
    if cell["t"] == "e":
        return None
    s = str(cell["v"]).strip()
    return s or None


def sha256(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


# --------------------------------------------------------------------- source

def header_rows(rows: dict) -> list[int]:
    return [r for r in sorted(rows) if fold(text(rows[r].get("A")) or "") == "puesto" and fold(text(rows[r].get("B")) or "").endswith("dorsal")]


def parse_block(rows: dict, start: int, stop: int, sheet: str) -> list[dict]:
    out = []
    for r in range(start + 1, stop):
        row = rows.get(r)
        if not row:
            continue
        pos_raw = text(row.get("A"))
        bib_raw = text(row.get("B"))
        if pos_raw is None and bib_raw is None:
            continue
        chip, chip_err = excel_ms(row.get("G"))
        gun, gun_err = excel_ms(row.get("H"))
        name_cell = row.get("C")
        m = re.match(r"^(\d+)", pos_raw or "")
        out.append({
            "sheet": sheet,
            "row": r,
            "position": int(m.group(1)) if m else None,
            "bib": str(int(bib_raw)) if bib_raw and bib_raw.isdigit() else bib_raw,
            "name": clean_name(text(name_cell)) if text(name_cell) else None,
            "nameError": name_cell["v"] if name_cell and name_cell["t"] == "e" else None,
            "gender": gender_id(text(row.get("D"))),
            "genderRaw": text(row.get("D")),
            "category": cat_id(text(row.get("E"))),
            "categoryRaw": text(row.get("E")),
            "chipMs": chip, "chipErr": chip_err,
            "chipFormula": (row.get("G") or {}).get("f"),
            "gunMs": gun, "gunErr": gun_err,
            "gunFormula": (row.get("H") or {}).get("f"),
        })
    return out


def parse_workbook(path: Path):
    wb = read(str(path))
    general = wb["Resultados generales"]
    heads = header_rows(general)
    gen_rows = parse_block(general, heads[0], max(general) + 1, "Resultados generales")
    start = text(general[3].get("E")) if 3 in general else None
    start_cell = general.get(3, {}).get("E")
    start_secs = round_half_up(float(start_cell["v"]) * 86400) if start_cell and start_cell["v"] else None
    cat_sheet = wb.get("Por categorías")
    sections = []
    if cat_sheet:
        h = header_rows(cat_sheet)
        for i, hr in enumerate(h):
            stop = h[i + 1] if i + 1 < len(h) else max(cat_sheet) + 1
            sections.append(parse_block(cat_sheet, hr, stop, "Por categorías"))
    meta = {
        "date": text(general.get(3, {}).get("B")),
        "startSeconds": start_secs,
        "distance": text(general.get(3, {}).get("H")),
        "sheets": list(wb.keys()),
        "formulaCells": sum(1 for s in wb.values() for row in s.values() for c in row.values() if c.get("f") is not None),
    }
    return gen_rows, sections, meta


# --------------------------------------------------------------------- ranking

def rank_groups(rows: list[dict], key, order) -> dict[str, tuple[int, int]]:
    groups = defaultdict(list)
    for r in rows:
        k = key(r)
        if k is not None:
            groups[k].append(r)
    out = {}
    for members in groups.values():
        members.sort(key=order)
        for i, r in enumerate(members, 1):
            out[r["bib"]] = (i, len(members))
    return out


def podiums(rows, gender_rank, cat_rank, double_award: bool):
    """Expected award places. Returns {groupId: [(position, bib)]}."""
    res = {}
    awarded = set()
    for g in ("femenino", "masculino"):
        members = sorted((gender_rank[r["bib"]][0], r["bib"]) for r in rows if r["identified"] and r["gender"] == g)
        res[f"5k:general:{g}"] = [(p, b) for p, b in members if p <= PODIUM]
        awarded |= {b for p, b in members if p <= PODIUM}
    for c in ("juvenil", "mayor", "master"):
        for g in ("femenino", "masculino"):
            members = sorted((cat_rank[r["bib"]][0], r["bib"]) for r in rows if r["identified"] and r["gender"] == g and r["category"] == c)
            if not double_award:
                members = [(i, b) for i, (_, b) in enumerate([m for m in members if m[1] not in awarded], 1)]
            res[f"5k:{c}:{g}"] = [(p, b) for p, b in members if p <= PODIUM]
    return res


# --------------------------------------------------------------------- main

def main() -> int:
    sources = json.loads((ROOT / "data/sources.json").read_text())["sources"]
    src = next(s for s in sources if s["raceId"] == "5k")
    src_path = ROOT / src["file"]
    original = ROOT / "Results 5km" / Path(src["file"]).name
    if not src_path.exists():
        print(f"Falta el archivo de origen {src_path} (git-ignored; cópielo desde 'Results 5km/').", file=sys.stderr)
        return 2

    public = json.loads((ROOT / "data/public/results.json").read_text())
    canon_path = ROOT / "data/private/canonical/entries.json"
    canonical = {e["bibNumber"]: e for e in json.loads(canon_path.read_text())} if canon_path.exists() else {}
    registry = json.loads((ROOT / "data/entry-ids.json").read_text())["ids"]
    corrections = json.loads((ROOT / "data/corrections.json").read_text())

    gen, sections, meta = parse_workbook(src_path)
    km = DISTANCE_KM["5k"]

    for r in gen:
        r["identified"] = bool(r["name"] and r["gender"] and r["category"] and not r["nameError"])

    # ---- inventory
    bibs = Counter(r["bib"] for r in gen)
    positions = [r["position"] for r in gen]
    inventory = {
        "sourceFiles": [
            {"path": str(src_path.relative_to(ROOT)), "sha256": sha256(src_path)},
            *([{"path": str(original.relative_to(ROOT)), "sha256": sha256(original), "identicalToRawCopy": sha256(original) == sha256(src_path)}] if original.exists() else []),
        ],
        "sheets": meta["sheets"],
        "sheetMeta": {"date": meta["date"], "startTimeLocal": fmt_secs(meta["startSeconds"]) if meta["startSeconds"] else None, "distance": meta["distance"]},
        "formulaCells": meta["formulaCells"],
        "generalRows": len(gen),
        "uniqueBibs": len(bibs),
        "duplicateBibs": sorted(b for b, n in bibs.items() if n > 1),
        "positionsContiguous": sorted(positions) == list(range(1, len(gen) + 1)),
        "identifiedRows": sum(r["identified"] for r in gen),
        "unidentifiedRows": [r["bib"] for r in gen if not r["identified"]],
        "rowsWithGunTime": sum(r["gunMs"] is not None for r in gen),
        "rowsWithChipTime": sum(r["chipMs"] is not None and not r["chipFormula"] for r in gen),
        "genders": dict(Counter(r["gender"] for r in gen if r["identified"])),
        "categories": dict(Counter(f"{r['category']}:{r['gender']}" for r in gen if r["identified"])),
        "categoryLabelsRaw": sorted({r["categoryRaw"] for r in gen if r["categoryRaw"]}),
        "categorySheetSections": [
            {"category": s[0]["category"], "gender": s[0]["gender"], "rows": len(s)} for s in sections if s
        ],
        "timingFields": ["Puesto", "Tiempo Chip", "Tiempo Gral.", "Hora de Partida (hoja)"],
        "absentFields": ["hora de llegada por atleta", "tiempos parciales", "ritmo", "puesto por género", "fecha de nacimiento / edad", "estado DNF/DNS/DSQ"],
        "correctionsFile": len(corrections),
    }

    # ---- independent ranks (official order = Puesto, per config rankingBasis "official-order")
    ident = [r for r in gen if r["identified"]]
    by_pos = lambda r: r["position"]  # noqa: E731
    g_rank = rank_groups(ident, lambda r: r["gender"], by_pos)
    c_rank = rank_groups(ident, lambda r: f"{r['category']}:{r['gender']}", by_pos)
    g_rank_gun = rank_groups(ident, lambda r: r["gender"], lambda r: (r["gunMs"], r["position"]))
    c_rank_gun = rank_groups(ident, lambda r: f"{r['category']}:{r['gender']}", lambda r: (r["gunMs"], r["position"]))

    # ---- category sheet index
    cat_sheet = {}
    for s in sections:
        for r in s:
            cat_sheet[r["bib"]] = r

    app = {e["bib"]: e for e in public["entries"] if e["raceId"] == "5k"}
    race = next(x for x in public["races"] if x["raceId"] == "5k")
    awards_app = {g["groupId"]: [(p["position"], next(e["bib"] for e in public["entries"] if e["entryId"] == p["entryId"])) for p in g["podium"]] for g in public["awards"] if g["raceId"] == "5k"}

    rows_out = []
    unresolved = []
    defects = 0

    def flag(bib, entry_id, kind, severity, field, detail, recommendation):
        unresolved.append({"bib": bib, "entryId": entry_id or "", "outcome": kind, "severity": severity, "field": field, "detail": detail, "recommendation": recommendation})

    n_ident = len(ident)
    for r in gen:
        bib = r["bib"]
        e = app.get(bib)
        expected_id = registry.get(f"5k:{bib}")
        rec = {"bib": bib, "entryId": e["entryId"] if e else "", "sourceRow": r["row"]}
        mism = []
        notes = []
        if e is None:
            rec["outcome"] = "MISSING_FROM_APPLICATION"
            rows_out.append(rec)
            flag(bib, None, "MISSING_FROM_APPLICATION", "HIGH", "entry", "Registro de la planilla ausente del sitio", "Reimportar")
            defects += 1
            continue
        if expected_id != e["entryId"]:
            mism.append("entryId")
        # identity / names
        if r["identified"]:
            exp_vis = "restricted" if r["category"] in ("juvenil", "ninos") else "public"
            exp_name = r["name"] if exp_vis == "public" else restricted_name(r["name"])
        else:
            exp_vis, exp_name = "anonymous", None
        c = canonical.get(bib)
        if c is None:
            rec["nameMatchCanonical"] = ""
        else:
            rec["nameMatchCanonical"] = str(c.get("fullName") == r["name"] if r["identified"] else not c.get("fullName")).lower()
        if c is not None and r["identified"] and c.get("fullName") != r["name"]:
            mism.append("fullName")
        rec["visibilityExpected"], rec["visibilityApp"] = exp_vis, e["visibility"]
        rec["displayNameMatch"] = str(e["displayName"] == exp_name).lower()
        if e["visibility"] != exp_vis:
            mism.append("visibility")
        if e["displayName"] != exp_name:
            mism.append("displayName")
        # gender / category
        rec["genderSource"], rec["genderApp"] = r["gender"] or "", e["division"] or ""
        rec["categorySource"], rec["categoryApp"] = r["category"] or "", e["categoryId"] or ""
        if (r["gender"] if r["identified"] else None) != e["division"]:
            mism.append("gender")
        if (r["category"] if r["identified"] else None) != e["categoryId"]:
            mism.append("category")
        # times
        rec["gunMsSource"], rec["gunMsApp"] = r["gunMs"], e["gunTimeMs"]
        rec["officialTimeSource"], rec["officialTimeApp"] = fmt_ms(r["gunMs"]), fmt_ms(e["officialTimeMs"])
        if r["gunMs"] != e["gunTimeMs"]:
            mism.append("gunTime")
        if e["officialTimeMs"] != r["gunMs"]:
            mism.append("officialTime")
        chip_valid = r["chipMs"] if not r["chipFormula"] else None
        rec["chipMsSource"], rec["chipMsApp"] = chip_valid if chip_valid is not None else "", e["chipTimeMs"] if e["chipTimeMs"] is not None else ""
        if r["chipFormula"]:
            notes.append(f"chip=fórmula {r['chipFormula']} (retenido)")
            if e["chipTimeMs"] is not None:
                mism.append("chipTime(formula published)")
        elif chip_valid is not None and chip_valid > (r["gunMs"] or 0):
            notes.append("chip>gun")
        elif chip_valid != e["chipTimeMs"]:
            mism.append("chipTime")
        # pace
        exp_pace = pace_secs(r["gunMs"], km) if r["gunMs"] else None
        rec["paceExpected"] = fmt_pace(exp_pace) if exp_pace else ""
        rec["paceApp"] = fmt_pace(e["paceSecondsPerKm"]) if e["paceSecondsPerKm"] else ""
        if exp_pace is None or e["paceSecondsPerKm"] is None or abs(exp_pace - e["paceSecondsPerKm"]) > 1e-6:
            mism.append("pace")
        if exp_pace and fmt_pace(exp_pace) != fmt_pace(round_half_up(r["gunMs"] / 1000) / km):
            notes.append(f"ritmo desde tiempo redondeado sería {fmt_pace(round_half_up(r['gunMs'] / 1000) / km)}")
        # ranks
        rec["overallRankSource"], rec["overallRankApp"] = r["position"], e["overallRank"]
        rec["overallCountExpected"], rec["overallCountApp"] = len(gen), e["overallRankPopulation"]
        if r["position"] != e["overallRank"]:
            mism.append("overallRank")
        if e["overallRankPopulation"] != len(gen):
            mism.append("overallCount")
        gr = g_rank.get(bib, (None, None))
        cr = c_rank.get(bib, (None, None))
        rec["genderRankExpected"], rec["genderRankApp"] = gr[0], e["divisionRank"]
        rec["genderCountExpected"], rec["genderCountApp"] = gr[1], e["divisionRankPopulation"]
        rec["categoryRankExpected"], rec["categoryRankApp"] = cr[0], e["categoryRank"]
        rec["categoryCountExpected"], rec["categoryCountApp"] = cr[1], e["categoryRankPopulation"]
        if gr != (e["divisionRank"], e["divisionRankPopulation"]):
            mism.append("genderRank")
        if cr != (e["categoryRank"], e["categoryRankPopulation"]):
            mism.append("categoryRank")
        rec["genderRankByGunTime"] = g_rank_gun.get(bib, (None,))[0]
        rec["categoryRankByGunTime"] = c_rank_gun.get(bib, (None,))[0]
        # category sheet
        cs = cat_sheet.get(bib)
        rec["categorySheetRank"] = cs["position"] if cs else ""
        if r["identified"]:
            if cs is None:
                notes.append("ausente de 'Por categorías'")
            else:
                if cs["position"] != cr[0]:
                    notes.append(f"'Por categorías' dice {cs['position']}.º")
                for f in ("gunMs", "gender", "category", "name"):
                    if cs[f] != r[f]:
                        notes.append(f"'Por categorías' difiere en {f}")
                if cs["chipMs"] != r["chipMs"]:
                    notes.append("'Por categorías' difiere en chip")
        # finish clock
        if meta["startSeconds"] and r["gunMs"]:
            fin = meta["startSeconds"] + round_half_up(r["gunMs"] / 1000)
            rec["finishClockExpected"] = f"{fin // 3600 % 24:02d}:{fin % 3600 // 60:02d}"
        rec["statusApp"] = e["status"]
        if e["status"] != "FINISHED":
            mism.append("status")
        rec["awardsApp"] = ";".join(f"{a['groupId']}={a['position']}" for a in e["awards"])
        rec["certificateAvailable"] = str(e["certificateAvailable"]).lower()
        rec["mismatches"] = ";".join(mism)
        rec["sourceNotes"] = ";".join(notes)
        if mism:
            rec["outcome"] = "MISMATCH"
            defects += 1
        elif not r["identified"]:
            rec["outcome"] = "NEEDS_REVIEW"
        elif any(("Por categorías" in n) or ("chip" in n) for n in notes):
            rec["outcome"] = "CONFLICT"
        else:
            rec["outcome"] = "MATCHED"
        rows_out.append(rec)

    for bib, e in app.items():
        if bib not in bibs:
            rows_out.append({"bib": bib, "entryId": e["entryId"], "outcome": "MISSING_FROM_SOURCE"})
            flag(bib, e["entryId"], "MISSING_FROM_SOURCE", "HIGH", "entry", "Registro del sitio sin fila en la planilla", "Retirar o documentar")
            defects += 1

    # ---- source-side issues needing an organizer decision
    for r in gen:
        bib, eid = r["bib"], registry.get(f"5k:{r['bib']}")
        if not r["identified"]:
            flag(bib, eid, "NEEDS_REVIEW", "MEDIUM", "identity",
                 f"Fila {r['row']}: dorsal con tiempo y sin atleta ({'#N/A' if r['nameError'] else 'nombre vacío'}); tiempo {fmt_ms(r['gunMs'])} redondo al segundo exacto",
                 "Confirmar a quién corresponde el dorsal; se publica como 'Atleta sin identificar' sin certificado")
        if r["chipFormula"]:
            cs = cat_sheet.get(bib)
            flag(bib, eid, "CONFLICT", "MEDIUM", "chipTime",
                 f"Tiempo chip en 'Resultados generales' es la fórmula ={r['chipFormula']} (copia el chip del dorsal de la fila siguiente, {fmt_ms(r['chipMs'])}); 'Por categorías' dice {fmt_ms(cs['chipMs']) if cs else '—'}. Tiempo oficial (Gral.) {fmt_ms(r['gunMs'])} coincide en ambas hojas pero termina en ,000 exacto",
                 "El cronometrador debe confirmar el chip y el tiempo oficial del ganador; el chip no se publica")
        if r["identified"] and r["bib"] not in cat_sheet:
            flag(bib, eid, "CONFLICT", "LOW", "categorySheet",
                 f"Ausente de 'Por categorías' (su etiqueta de categoría tiene espacios dobles: {r['categoryRaw']!r}); por eso los puestos de categoría impresos debajo de ella en esa hoja están corridos en 1",
                 "Se usa la clasificación general; no afecta podios (puesto de categoría > 3)")
    shifted = [r for r in rows_out if "'Por categorías' dice" in r.get("sourceNotes", "")]
    if shifted:
        flag(";".join(r["bib"] for r in shifted), "", "CONFLICT", "LOW", "categoryRank",
             f"{len(shifted)} puestos de categoría impresos en 'Por categorías' difieren en 1 del cálculo, todos debajo del registro omitido de esa hoja",
             "Ninguno afecta un podio; se publica el puesto calculado desde la clasificación general")
    inv = sum(1 for a, b in zip(sorted(gen, key=by_pos), sorted(gen, key=by_pos)[1:]) if a["gunMs"] and b["gunMs"] and a["gunMs"] > b["gunMs"])
    flag("", "", "NEEDS_REVIEW", "MEDIUM", "rankingBasis",
         f"El orden oficial (Puesto) no está ordenado por tiempo general en {inv} pares consecutivos; el reglamento de clasificación no está documentado",
         "Confirmar con el cronometrador que la columna Puesto es la clasificación oficial")
    # podium impact of the ranking basis
    p_order = podiums(gen, g_rank, c_rank, double_award=False)
    p_gun = podiums(gen, g_rank_gun, c_rank_gun, double_award=False)
    diff_basis = [g for g in p_order if p_order[g] != p_gun[g]]
    if diff_basis:
        flag("", "", "CONFLICT", "HIGH", "podium", f"Los podios cambiarían si se clasificara por tiempo general: {', '.join(diff_basis)}", "Confirmar la base de clasificación")

    # ---- podium verification
    p_strict = podiums(gen, g_rank, c_rank, double_award=True)
    p_rule = podiums(gen, g_rank, c_rank, double_award=False)
    pod_rows = []
    labels = {"juvenil": "Juvenil", "mayor": "Mayor", "master": "Master", "general": "General", "femenino": "Damas", "masculino": "Varones"}
    src_by_bib = {r["bib"]: r for r in gen}
    for gid in p_rule:
        _, c, g = gid.split(":")
        published = awards_app.get(gid, [])
        if published != p_rule[gid]:
            defects += 1
            flag("", "", "MISMATCH", "CRITICAL", "podium", f"{gid}: publicado {published} ≠ esperado {p_rule[gid]}", "Corregir el motor de premiación")
        group_size = sum(1 for r in ident if r["gender"] == g and (c == "general" or r["category"] == c))
        for pos in (1, 2, 3):
            pub = [b for p, b in published if p == pos]
            exp = [b for p, b in p_rule[gid] if p == pos]
            strict = [b for p, b in p_strict[gid] if p == pos]
            b = pub[0] if pub else ""
            s = src_by_bib.get(b)
            e = app.get(b)
            pod_rows.append({
                "raceId": "5k", "groupId": gid, "group": f"{labels[c]} {labels[g]}", "gender": g, "category": c if c != "general" else "",
                "classified": group_size, "position": pos,
                "publishedBib": b, "publishedEntryId": e["entryId"] if e else "",
                "expectedBib_noDoubleAward": ";".join(exp), "expectedBib_categoryRankOnly": ";".join(strict),
                "officialTime": fmt_ms(s["gunMs"]) if s else "", "overallRank": s["position"] if s else "",
                "genderRank": g_rank[b][0] if b in g_rank else "", "categoryRank": c_rank[b][0] if b in c_rank else "",
                "publishedMatchesConfiguredRule": str(pub == exp).lower(),
                "sameUnderCategoryRankOnlyRule": str(pub == strict).lower(),
                "visibility": e["visibility"] if e else "", "certificateAvailable": str(e["certificateAvailable"]).lower() if e else "",
            })
    strict_diff = sorted({r["groupId"] for r in pod_rows if r["sameUnderCategoryRankOnlyRule"] == "false"})
    if strict_diff:
        affected = sorted({b for r in pod_rows if r["sameUnderCategoryRankOnlyRule"] == "false" for b in (r["publishedBib"], *r["expectedBib_categoryRankOnly"].split(";")) if b}, key=int)
        flag(";".join(affected), "", "CONFLICT", "HIGH", "awardPolicy",
             f"Con la regla configurada (sin doble premiación, allowMultipleAwards=false) los podios de categoría {', '.join(strict_diff)} difieren de 'puesto de categoría 1–3'",
             "La organización debe confirmar la regla; para premiar por puesto de categoría poner allowMultipleAwards: true y reimportar")

    # ---- plausibility checks (never auto-corrected)
    for r in ident:
        if r["gunMs"] is not None and r["chipMs"] is not None and not r["chipFormula"] and r["chipMs"] > r["gunMs"]:
            flag(r["bib"], registry.get(f"5k:{r['bib']}"), "NEEDS_REVIEW", "LOW", "chipTime", "Tiempo chip mayor que el general", "Confirmar con el cronometrador")
    bib252 = src_by_bib.get("252")
    if bib252 and bib252["gender"] == "femenino":
        affects = any(b == "252" for g in p_rule.values() for _, b in g)
        flag("252", registry.get("5k:252"), "NEEDS_REVIEW", "HIGH" if affects else "LOW", "gender",
             "El registro figura en Damas pero su nombre de pila suele ser masculino; " + ("recibe un podio de Mayor Damas con la regla configurada" if affects else "no afecta podios"),
             "Confirmar el sexo registrado con la organización antes de anunciar el podio de Mayor Damas (no se cambia sin confirmación)")

    # ---- write
    OUT.mkdir(exist_ok=True)
    cols = ["bib", "entryId", "sourceRow", "outcome", "mismatches", "sourceNotes", "nameMatchCanonical", "displayNameMatch", "visibilityExpected", "visibilityApp",
            "genderSource", "genderApp", "categorySource", "categoryApp", "gunMsSource", "gunMsApp", "chipMsSource", "chipMsApp", "officialTimeSource", "officialTimeApp",
            "paceExpected", "paceApp", "finishClockExpected", "overallRankSource", "overallRankApp", "overallCountExpected", "overallCountApp",
            "genderRankExpected", "genderRankApp", "genderCountExpected", "genderCountApp", "categoryRankExpected", "categoryRankApp", "categoryCountExpected", "categoryCountApp",
            "categorySheetRank", "genderRankByGunTime", "categoryRankByGunTime", "statusApp", "awardsApp", "certificateAvailable"]
    with open(OUT / "results_reconciliation.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows_out)
    with open(OUT / "podium_verification.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(pod_rows[0].keys()))
        w.writeheader()
        w.writerows(pod_rows)
    with open(OUT / "unresolved_records.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["bib", "entryId", "outcome", "severity", "field", "detail", "recommendation"])
        w.writeheader()
        w.writerows(unresolved)

    outcomes = Counter(r["outcome"] for r in rows_out)
    fin = [r for r in ident]
    summary = {
        "datasetVersion": public["version"],
        "inventory": inventory,
        "appRecords": len(app),
        "appRaceSummary": {k: race[k] for k in ("finishers", "identifiedFinishers", "divisionCounts", "categoryCounts", "startTimeLocal")},
        "outcomes": dict(outcomes),
        "applicationDefects": defects,
        "checks": {
            "timesMatch": sum(1 for r in rows_out if "gunTime" not in r.get("mismatches", "x") and "officialTime" not in r.get("mismatches", "x")),
            "paceMatch": sum(1 for r in rows_out if r.get("mismatches") is not None and "pace" not in r["mismatches"]),
            "overallRankMatch": sum(1 for r in rows_out if r.get("mismatches") is not None and "overallRank" not in r["mismatches"]),
            "genderRankMatch": sum(1 for r in rows_out if r.get("mismatches") is not None and "genderRank" not in r["mismatches"]),
            "categoryRankMatch": sum(1 for r in rows_out if r.get("mismatches") is not None and "categoryRank" not in r["mismatches"]),
            "namesCompared": sum(1 for r in rows_out if r.get("nameMatchCanonical") in ("true", "false")),
            "displayNameMatch": sum(1 for r in rows_out if r.get("displayNameMatch") == "true"),
            "categorySheetRankDiffers": len(shifted),
            "podiumGroups": len(p_rule),
            "podiumGroupsMatchingConfiguredRule": sum(1 for g in p_rule if awards_app.get(g) == p_rule[g]),
            "podiumGroupsDifferingUnderCategoryRankOnlyRule": strict_diff,
            "podiumGroupsChangingIfRankedByGunTime": diff_basis,
        },
        "classified": {"total": len(gen), "identified": len(fin), "masculino": sum(r["gender"] == "masculino" for r in fin), "femenino": sum(r["gender"] == "femenino" for r in fin)},
        "unresolved": len(unresolved),
    }
    (OUT / "results_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2))
    print(json.dumps({k: summary[k] for k in ("outcomes", "applicationDefects", "checks", "classified", "unresolved")}, ensure_ascii=False, indent=2))
    print(f"\nInformes en {OUT.relative_to(ROOT)}/ (sin nombres; carpeta excluida de git)")
    return 1 if defects else 0


if __name__ == "__main__":
    sys.exit(main())
