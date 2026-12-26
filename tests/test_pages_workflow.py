import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORKFLOW = (ROOT / ".github" / "workflows" / "pages.yml").read_text()


class PagesWorkflow(unittest.TestCase):
    """The browser tests run in slices (tests/shard.mjs). A slice left out of the workflow is a test that never runs."""

    def slices(self):
        found = {}
        for file, k, n in re.findall(r"file: ([\w/-]+), shard: (\d+)/(\d+)", WORKFLOW):
            found.setdefault(file, []).append((int(k), int(n)))
        return found

    def test_every_slice_of_every_file_is_listed_once(self):
        for file, listed in self.slices().items():
            of = {n for _, n in listed}
            self.assertEqual(len(of), 1, f"{file}: the slices disagree on how many there are")
            self.assertEqual(sorted(k for k, _ in listed), list(range(1, of.pop() + 1)), file)

    def test_every_browser_test_file_is_in_the_workflow(self):
        on_disk = {
            str(p.relative_to(ROOT / "tests"))[: -len(".test.mjs")]
            for p in (ROOT / "tests").glob("*/*.test.mjs")
        }
        self.assertEqual(on_disk, set(self.slices()))

    def test_the_slice_reaches_the_test_runner(self):
        self.assertIn("SHARD: ${{ matrix.shard }}", WORKFLOW)

    def test_a_change_to_the_slicing_runs_the_workflow(self):
        self.assertIn('"tests/shard.mjs"', WORKFLOW)

    def test_every_test_file_takes_its_tests_from_the_slicer(self):
        for p in (ROOT / "tests").glob("*/*.test.mjs"):
            text = p.read_text()
            self.assertIn("from '../shard.mjs'", text, p.name)
            self.assertNotRegex(text, r"import \{[^}]*\b(it|test)\b[^}]*\} from 'node:test'", p.name)


if __name__ == "__main__":
    unittest.main()
