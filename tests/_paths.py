"""Make studio_mcp (flat modules: `from common import ...`) and backend (`app.services...`) importable from the tests."""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT / "studio_mcp", ROOT / "backend"):
    if str(p) not in sys.path:
        sys.path.insert(0, str(p))
