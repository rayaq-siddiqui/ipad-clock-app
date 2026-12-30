"""Package only the static app; no tooling, repository data, or personal photos."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent.parent
public = root / "public"
output = root / "artifacts" / "still-web.zip"
output.parent.mkdir(exist_ok=True)
files = sorted(p for p in public.rglob("*") if p.is_file())
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for file in files:
        archive.write(file, file.relative_to(public))
with ZipFile(output) as archive:
    assert archive.testzip() is None
    assert "index.html" in archive.namelist()
    assert len(archive.namelist()) == len(files)
print(f"{len(files)} files; {sum(p.stat().st_size for p in files):,} bytes uncompressed")
print(f"{output} ({output.stat().st_size:,} bytes)")
