"""Finish an offline release from a freshly built portable folder."""

import hashlib
import sys
import zipfile
from pathlib import Path


def digest(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def package(root):
    assert root.name == "Mabel-Starwindow" and (root / "Mabel.exe").is_file()
    files = sorted(file for file in root.rglob("*") if file.is_file())
    for file in files:
        assert file.resolve().is_relative_to(root)
        if file.suffix.lower() in {".log", ".lnk", ".toml", ".pyc", ".bak", ".pdb"}:
            raise ValueError(file.name)
    manifest = root / "SHA256SUMS.txt"
    with manifest.open("x", encoding="ascii", newline="\n") as out:
        for file in files:
            out.write(f"{digest(file)}  {file.relative_to(root).as_posix()}\n")
    files.append(manifest)
    output = root.parent / "Mabel-Starwindow-Windows-x64.zip"
    with zipfile.ZipFile(output, "x", compression=zipfile.ZIP_DEFLATED, compresslevel=7) as z:
        for file in files:
            z.write(file, file.relative_to(root.parent).as_posix())
    with zipfile.ZipFile(output) as z:
        if z.testzip() is not None or len(z.namelist()) != len(files):
            raise ValueError("ZIP integrity check failed")
    summary = f"{digest(output)}  {output.name}\n"
    output.with_suffix(".zip.sha256").write_text(summary, encoding="ascii", newline="\n")
    print(f"{len(files)} files / {output.stat().st_size} bytes")
    print(summary)


if __name__ == "__main__":
    package(Path(sys.argv[1]).resolve())
