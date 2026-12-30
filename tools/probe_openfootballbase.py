#!/usr/bin/env python3
"""Inspect the public OpenFootballBase data release before importing it."""
import json, subprocess, tarfile, tempfile
from pathlib import Path
import duckdb

REPO = "florentfougeres/OpenFootballBase-Data"

def main():
    with tempfile.TemporaryDirectory() as td:
        root = Path(td)
        subprocess.run(["gh", "release", "download", "--repo", REPO,
                        "--pattern", "*-data.tar.gz", "--dir", str(root),
                        "--clobber"], check=True)
        archives = list(root.glob("*.tar.gz"))
        if not archives:
            raise SystemExit("No OpenFootballBase data archive was downloaded.")
        archive = archives[0]
        extract = root / "data"
        extract.mkdir()
        with tarfile.open(archive, "r:gz") as tf:
            tf.extractall(extract, filter="data")
        parquet = sorted(extract.rglob("*.parquet"))
        if not parquet:
            raise SystemExit("Archive contains no Parquet files.")
        con = duckdb.connect()
        groups = {}
        for path in parquet:
            table = path.parent.name
            groups.setdefault(table, []).append(str(path))
        report = {"source": REPO, "archive": archive.name,
                  "archive_bytes": archive.stat().st_size,
                  "parquet_files": len(parquet), "tables": {}}
        for table, files in sorted(groups.items()):
            escaped = [p.replace("'", "''") for p in files]
            paths = "[" + ",".join("'" + p + "'" for p in escaped) + "]"
            view = '"' + table.replace('"', '""') + '"'
            con.execute(f"CREATE OR REPLACE VIEW {view} AS SELECT * FROM read_parquet({paths})")
            cols = con.execute(f"DESCRIBE SELECT * FROM {view}").fetchall()
            count = con.execute(f"SELECT count(*) FROM {view}").fetchone()[0]
            report["tables"][table] = {
                "rows": count,
                "columns": [{"name": c[0], "type": c[1]} for c in cols]
            }
        out = Path("openfootballbase-schema-report.json")
        out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(json.dumps({k: (v if k != "tables" else
              {t: {"rows": x["rows"], "columns": [c["name"] for c in x["columns"]]}
               for t, x in v.items()}) for k, v in report.items()},
              ensure_ascii=False, indent=2))
if __name__ == "__main__":
    main()
