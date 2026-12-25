"""Portable theme entry. Use the Python interpreter bundled with this release."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from launch import run

if __name__ == "__main__":
    run()
