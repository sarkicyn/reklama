"""Regression checks for selecting the portfolio grid on the live case page."""
import importlib.util
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('flower_deployer', ROOT/'scripts/deploy-flower-case.py')
DEPLOYER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(DEPLOYER)

PRIMARY = '<section id="projects"><div class="wrap"><div class="case-grid"><article>Own case</article></div></div></section>'
SECONDARY = '<section id="industry-examples"><div class="case-grid"><article>Industry example</article></div></section>'


class PortfolioGridTests(unittest.TestCase):
    def assert_primary(self, source):
        grid = DEPLOYER.GridStart(source)
        grid.feed(source)
        expected = source.index('<div class="case-grid">', source.index('id="projects"')) + len('<div class="case-grid">')
        self.assertEqual(grid.grid_offset, expected)

    def test_single_primary_grid(self):
        self.assert_primary(PRIMARY)

    def test_industry_grid_after_primary(self):
        self.assert_primary(PRIMARY+SECONDARY)

    def test_industry_grid_before_primary(self):
        self.assert_primary(SECONDARY+PRIMARY)

    def test_secondary_grids_on_both_sides(self):
        self.assert_primary(SECONDARY+'\n'+PRIMARY+'\n'+SECONDARY)

    def test_nested_sections_keep_primary_scope(self):
        source = PRIMARY.replace('<div class="wrap">', '<div class="wrap"><section><p>Nested section</p></section>')
        self.assert_primary(source+SECONDARY)

    def test_missing_primary_does_not_select_industry_grid(self):
        grid = DEPLOYER.GridStart(SECONDARY)
        grid.feed(SECONDARY)
        self.assertIsNone(grid.grid_offset)

    def test_ambiguous_primary_still_stops_publication(self):
        source = '<section id="projects"><div class="case-grid"></div><div class="case-grid"></div></section>'
        with self.assertRaises(ValueError):
            DEPLOYER.GridStart(source).feed(source)


if __name__ == '__main__':
    unittest.main()
