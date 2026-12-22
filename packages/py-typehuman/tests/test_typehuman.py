import unittest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import typehuman


class TestTypeHumanPythonBridge(unittest.TestCase):
    def test_run_and_graph(self) -> None:
        repo_root = Path(__file__).resolve().parents[3]
        hello = repo_root / "examples" / "hello.th"
        out = typehuman.run(hello)
        self.assertIn("Momentum: 45", out)

        g = typehuman.graph(hello)
        self.assertTrue(g["ok"])
        self.assertTrue(any(n["label"] == "momentum" for n in g["nodes"]))


if __name__ == "__main__":
    unittest.main()
