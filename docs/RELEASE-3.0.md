# Mangrove 3.0 upgrade notes

> **Draft.** Mangrove 3.0 is still being assembled on the `release/3.0` branch, and its scope is tracked in [#1379](https://github.com/unisdr/undrr-mangrove/issues/1379). Each breaking change adds its consumer migration note here when it merges, so this file grows into the final upgrade guide. Until then, the **Unreleased** section of the [changelog](../CHANGELOG.md) is the complete list of 3.0 changes.

## Upgrade checklist

Work through these in order. Each step says when it applies; skip the ones that don't.

1. **Swap sequential chart colour stops.** Applies if your code reads `--mg-dataviz-sequential-blue-*` or `--mg-dataviz-sequential-magenta-*` by stop number. See [Sequential chart colours run light to dark](#sequential-chart-colours-run-light-to-dark).

## Breaking changes

### Sequential chart colours run light to dark

**What changed.** The five-stop sequential ramps are reversed. `--mg-dataviz-sequential-blue-1` and `--mg-dataviz-sequential-magenta-1` are now the lightest stop, and `-5` the darkest. In 2.x, `-1` was the darkest. The colours themselves are unchanged. ([#1597](https://github.com/unisdr/undrr-mangrove/pull/1597))

**Why.** Every other ordered scale runs light to dark: Mangrove's map ramp (`--mg-dataviz-sequential-map-50` to `-900`), DELTA's `chart-magnitude-1` to `-5`, and common charting palettes. The 2.x order was copied from the DELTA application's chart code, which lists colours darkest first.

**Who is affected.** No Mangrove component reads these tokens. Your code is affected if it maps values to them by number, for example a heatmap or choropleth that sets low values to `-1`. Stop 3 is the middle of the ramp and does not move.

**What to do.** Swap the stop numbers you use: `-1` ↔ `-5` and `-2` ↔ `-4`.

| 2.x token | 3.0 token with the same colour |
| --- | --- |
| `--mg-dataviz-sequential-blue-1` | `--mg-dataviz-sequential-blue-5` |
| `--mg-dataviz-sequential-blue-2` | `--mg-dataviz-sequential-blue-4` |
| `--mg-dataviz-sequential-blue-3` | `--mg-dataviz-sequential-blue-3` |
| `--mg-dataviz-sequential-blue-4` | `--mg-dataviz-sequential-blue-2` |
| `--mg-dataviz-sequential-blue-5` | `--mg-dataviz-sequential-blue-1` |

The magenta ramp changes the same way. If your code reverses the ramp to get light-to-dark order, remove the reversal. Also reverse any hard-coded fallback colours that you keep in 2.x order beside the tokens. Otherwise the order changes depending on whether Mangrove's CSS has loaded.

**How to check.** Render a chart with known low and high values. Low values should be light and high values dark, and the legend should run the same way.
