#!/usr/bin/env python3
"""Importa a lista histórica CC0 do HDX para place_proposals.

Uso seguro:
  python3 scripts/import_mz_hdx_facilities.py --file /tmp/mozambique-master-health-facility-list.xlsx
  python3 scripts/import_mz_hdx_facilities.py --file ... --apply

O modo padrão é apenas análise. O script nunca apaga dados e insere propostas
pendentes, que precisam de verificação humana antes de serem publicadas.
Requer openpyxl e as variáveis SUPABASE_URL, SUPABASE_ANON_KEY,
SUPABASE_SERVICE_EMAIL, SUPABASE_SERVICE_PASSWORD e SUPABASE_PROPOSED_BY.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import openpyxl

SOURCE = "sisma_hdx_cc0_2017"
DATASET_URL = "https://data.humdata.org/dataset/mozambique-health-facilities"
SUPABASE_URL = os.environ.get("SUPABASE_URL", "").rstrip("/")
ANON_KEY = os.environ.get("SUPABASE_ANON_KEY", "")
SERVICE_EMAIL = os.environ.get("SUPABASE_SERVICE_EMAIL", "")
SERVICE_PASSWORD = os.environ.get("SUPABASE_SERVICE_PASSWORD", "")
PROPOSED_BY = os.environ.get("SUPABASE_PROPOSED_BY", "")


def require_config() -> None:
    missing = [name for name, value in {
        "SUPABASE_URL": SUPABASE_URL,
        "SUPABASE_ANON_KEY": ANON_KEY,
        "SUPABASE_SERVICE_EMAIL": SERVICE_EMAIL,
        "SUPABASE_SERVICE_PASSWORD": SERVICE_PASSWORD,
        "SUPABASE_PROPOSED_BY": PROPOSED_BY,
    }.items() if not value]
    if missing:
        raise SystemExit("Configuração ausente: " + ", ".join(missing))


def http(method: str, url: str, payload: Any = None, token: str | None = None) -> tuple[int, Any]:
    body = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(url, data=body, method=method)
    request.add_header("apikey", ANON_KEY)
    request.add_header("Content-Type", "application/json")
    if token:
        request.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            raw = response.read().decode()
            return response.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as error:
        raw = error.read().decode()
        try:
            return error.code, json.loads(raw)
        except json.JSONDecodeError:
            return error.code, {"raw": raw}


def login() -> str:
    code, response = http(
        "POST",
        f"{SUPABASE_URL}/auth/v1/token?grant_type=password",
        {"email": SERVICE_EMAIL, "password": SERVICE_PASSWORD},
    )
    if code != 200 or "access_token" not in response:
        raise SystemExit(f"Login falhou ({code}): {json.dumps(response)[:400]}")
    return response["access_token"]


def norm(value: Any) -> str:
    return " ".join(str(value or "").strip().split())


def coordinate(value: Any) -> float | None:
    if value is None or value == "":
        return None
    number = float(value)
    # O XLSX guarda coordenadas em graus multiplicados por 10^13.
    if abs(number) > 180:
        number /= 10**13
    return round(number, 7) if -180 <= number <= 180 else None


def entity_type(classification: str) -> str:
    value = classification.casefold()
    return "hospital" if any(word in value for word in ("hospital", "maternidade")) else "clinic"


def read_rows(path: Path) -> list[dict[str, Any]]:
    workbook = openpyxl.load_workbook(path, read_only=True, data_only=True)
    sheet = workbook["HealthFacilities"]
    records = list(sheet.iter_rows(values_only=True))
    headers = [norm(value) for value in records[0]]
    index = {header: position for position, header in enumerate(headers)}

    required = {"CUUS (Unique code of health unit)", "US (Health unit name)", "CLASSIFICATION", "ADMIN1NAME", "ADMIN2NAMES", "LAT", "LON"}
    missing = required - index.keys()
    if missing:
        raise SystemExit(f"Colunas ausentes no XLSX: {', '.join(sorted(missing))}")

    imported_at = datetime.now(timezone.utc).isoformat()
    result: list[dict[str, Any]] = []
    seen: set[str] = set()
    for row in records[1:]:
        code = norm(row[index["CUUS (Unique code of health unit)"]])
        name = norm(row[index["US (Health unit name)"]])
        if not code or not name or code in seen:
            continue
        seen.add(code)
        classification = norm(row[index["CLASSIFICATION"]])
        province = norm(row[index["ADMIN1NAME"]])
        district = norm(row[index["ADMIN2NAMES"]])
        lat = coordinate(row[index["LAT"]])
        lon = coordinate(row[index["LON"]])
        result.append({
            "source": SOURCE,
            "entity_type": entity_type(classification),
            "name": name,
            "address": ", ".join(part for part in (district, province, "Moçambique") if part),
            "city": district or province or "Moçambique",
            "neighborhood": province or None,
            "description": f"Classificação SIS-MA: {classification}. Registro histórico de 2017; confirmar dados atuais antes de publicar.",
            "latitude": lat,
            "longitude": lon,
            "external_id": code,
            "search_meta": {
                "dataset_url": DATASET_URL,
                "dataset_license": "CC0 / Public Domain",
                "dataset_period": "2017-12-31",
                "imported_at": imported_at,
                "verification_status": "historical_needs_verification",
                "sisma_codes": {
                    "province_code": norm(row[index["CP (Province code)"]]),
                    "district_code": norm(row[index["CD (District code)"]]),
                    "territorial_code": norm(row[index["CT (Territorial Code)"]]),
                    "classification_code": norm(row[index["CC (Health unit classification code)"]]),
                },
            },
            "status": "pending",
            "proposed_by": PROPOSED_BY,
            "country_id": "MZ",
        })
    return result


def existing_codes(token: str) -> set[str]:
    codes: set[str] = set()
    offset = 0
    while True:
        url = f"{SUPABASE_URL}/rest/v1/place_proposals?select=external_id&source=eq.{SOURCE}&limit=1000&offset={offset}"
        code, response = http("GET", url, token=token)
        if code != 200 or not isinstance(response, list):
            raise SystemExit(f"Leitura de propostas falhou ({code}): {json.dumps(response)[:400]}")
        codes.update(item.get("external_id") for item in response if item.get("external_id"))
        if len(response) < 1000:
            return codes
        offset += 1000


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--file", required=True, type=Path)
    parser.add_argument("--apply", action="store_true", help="Inserir propostas; sem esta opção apenas valida e resume")
    args = parser.parse_args()
    if not args.file.exists():
        raise SystemExit(f"Arquivo não encontrado: {args.file}")

    rows = read_rows(args.file)
    print(f"Registros válidos no XLSX: {len(rows)}")
    if not args.apply:
        print("Dry-run: nada foi escrito. Use --apply após revisar a migration e as credenciais via ambiente.")
        return

    require_config()
    token = login()
    known = existing_codes(token)
    fresh = [row for row in rows if row["external_id"] not in known]
    print(f"Já existentes: {len(known)} · Novos: {len(fresh)}")
    for start in range(0, len(fresh), 200):
        batch = fresh[start:start + 200]
        code, response = http("POST", f"{SUPABASE_URL}/rest/v1/place_proposals", batch, token=token)
        if code not in (200, 201):
            raise SystemExit(f"Insert do lote {start // 200 + 1} falhou ({code}): {json.dumps(response)[:500]}")
        print(f"Inserido lote {start + 1}-{start + len(batch)}")
    print("Importação concluída. Todas as propostas permanecem pending para curadoria.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, IndexError) as error:
        print(f"Erro de dados: {error}", file=sys.stderr)
        raise SystemExit(1)
