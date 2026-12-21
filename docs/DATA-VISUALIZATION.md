# Data visualization guidance

> Edits to this file show up on both [GitHub](https://github.com/PreventionWeb/undrr-mangrove/blob/main/docs/DATA-VISUALIZATION.md) and in [Storybook](https://mangrove.undrr.org/?path=/docs/design-decisions-data-visualization--docs).

Shared editorial, visual and accessibility standards for charts, maps and data dashboards across UNDRR products. This guidance is library-agnostic: Mangrove does not ship a charting or mapping library, so teams apply these rules regardless of whether a view uses Datawrapper, SVG, Canvas or WebGL.

## Framing, provenance and localization

### Heading and supporting summary

Open each visualization with a clear takeaway heading rather than a generic chart title (for example, `"Reported flood events rose across coastal provinces in 2024"` rather than `"Flood events by province"`).

- **Use the correct document heading level** for the page outline (for example `<h2>` under the page `<h1>`, or `<h3>` inside an `<h2>` thematic section). Never hardcode `<h3>` inside a reusable chart template or card.
- Follow the heading with **one or two supporting sentences** summarizing the key pattern or magnitude with specific figures.

### Named region and caption

Wrap the chart or map in a named `<section>` landmark (or another named landmark around `<figure>`) using an application-owned wrapper class (Mangrove does not ship a chart wrapper class) so screen-reader and keyboard users can locate it directly without clobbering `<figure>`'s native `<figcaption>` association:

```html
<section class="chart-region" aria-label="Map of reported flood events in 2024">
  <figure>
    <!-- Interactive map or chart, legend, data table toggle and download -->
    <figcaption>
      Reported flood events (count), subnational administrative units, 2024.
      <em>Source</em>: United Nations Office for Disaster Risk Reduction (2025)
    </figcaption>
  </figure>
</section>
```

- Put `aria-label="Map of [place]"` or `aria-label="[Topic] chart"` (or `aria-labelledby` pointing to the visualization's heading) on the `<section>` or `role="region"` wrapper, **never** `role="region"` on `<figure>` itself.
- Keep the caption neutral: state the **metric**, **units**, **scope** (geographic coverage and time period) and **source** using the [Editorial manual](EDITORIAL-MANUAL.md#undrr-specific-terminology) template: `_Source_: [organization] ([year])` (`<em>Source</em>:` in HTML).

### Provenance, downloads and provisional figures

- **CSV download:** Provide a direct CSV download link or button for analytical charts and maps so researchers and assistive-technology users can inspect the underlying series.
- **Provisional and estimated data:** Label provisional, preliminary or modelled figures explicitly in the caption, legend or table cells (for example `(provisional)` or `(estimate)`). Never present preliminary figures as finalized official totals.

### Localization across UN official languages

Format numbers, dates, units and text direction for all six UN official languages (`ar`, `en`, `es`, `fr`, `ru`, `zh`):

- Use `Intl.NumberFormat` and `Intl.DateTimeFormat` (or server-side locale equivalents) with the active page locale rather than hardcoding separators or English month abbreviations.
- Localize axis ticks, legend labels, tooltip units, `"No data"` labels and basemap place names where the provider supports them.
- In English UI copy and captions, follow the [Editorial manual](EDITORIAL-MANUAL.md#numbers-and-dates) rules (for example `25%` closed up, `10 cm` with a space, unspaced en dash `2015–2030` for ranges).
- In right-to-left layouts (`ar`), ensure time-series direction, legend tick alignment and linear gradients reflect the reading context intentionally (for example, `Legend` mirrors tick positions via logical properties, while custom CSS gradients need explicit direction handling).

## Colour palettes and contrast

Choose the palette to match the structure of the data, never for visual decoration:

| Data type | Palette choice | Rules |
| --- | --- | --- |
| Unordered categories (hazard types, sectors, countries) | Categorical (`rgb(var(--mg-dataviz-categorical-1))` to `-7`) | Keep to **three to five hues**; use **at most four slots on colour alone** (slot five is marginal; beyond five, always add direct labels, patterns or marker shapes). |
| Ordered magnitude (counts, rates, choropleths, heatmaps) | Sequential ramp (`rgb(var(--mg-dataviz-sequential-*))`) | Keep relative luminance strictly monotonic so ordering survives greyscale printing and colour-vision deficiency. |
| Change, anomaly or deviation around a baseline | Diverging ramp | Pair two clearly distinct hues meeting at a neutral midpoint (such as `0` or baseline average) with monotonic luminance towards both extremes. |
| Sendai Framework targets | Target ramps (`rgb(var(--mg-dataviz-sendai-a))` to `-g`) | Use only when representing official Sendai targets so colours stay consistent across UNDRR products. For Target A (`--mg-dataviz-sendai-a`), use step `400` (`#333333`) for chart fills next to black axis lines rather than `500` (`#000000`). |

All `--mg-dataviz-*` colour tokens are bare space-separated sRGB channel triplets (`0 79 145`) and **must** be wrapped in `rgb(var(--mg-dataviz-...))` (or `rgb(var(--mg-dataviz-...) / 0.2)` for alpha); bare `var(--mg-dataviz-...)` fails silently in CSS. Use `--mg-dataviz-on-categorical-1` to `-7` and `--mg-sendai-on-target-a` to `-g` for text drawn over fills (for example, Slot 2 / Target C requires dark text).

### Shared chart roles for multi-theme applications

If the same chart code runs under more than one theme, use the shared roles instead of palette slots. Every theme defines them:

- `--mg-semantic-chart-category-1` to `-3`: the first three series, in a fixed order.
- `--mg-semantic-chart-magnitude-1` to `-5`: ordered values, lightest to darkest.

These hold complete colours, so write `var(--mg-semantic-chart-magnitude-1)` without `rgb()`. In Mangrove's themes they point at `--mg-dataviz-categorical-1` to `-3` and `--mg-dataviz-sequential-blue-1` to `-5`. Delta 2027 sets its own colours. They are CSS-only: Mangrove's exported DTCG token files do not include them. When a chart needs more than three series, use the categorical palette directly and follow the rules above.

See [Data visualisation colours](https://mangrove.undrr.org/?path=/docs/design-decisions-data-visualisation-colours--docs) for token values, CVD distances and WCAG contrast ratios, and [Legend](https://mangrove.undrr.org/?path=/docs/components-dataviz-legend--docs) for rendering continuous, stepped and categorical keys.

### Contrast, colour-vision deficiency and forced colours

- **Check colour-vision deficiency (CVD):** Verify palettes under deuteranopia, protanopia and tritanopia simulations before publishing.
- **Non-text contrast (WCAG 2.2 SC 1.4.11):** Data marks (bars, slices, map regions, lines, markers) must have at least **3:1** contrast against the plot background; where adjacent categorical fills touch (which have **1.0–2.6:1** contrast against each other by design), separate them with a crisp **1 px contrasting border** or gap and direct labels.
- **Text on fills:** Any text drawn inside a bar, badge or swatch must meet **4.5:1** contrast (or **3:1** for large text).
- **Never colour alone (WCAG 2.2 SC 1.4.1):** Pair colour with direct data labels, distinct line dash styles, marker shapes, hatching patterns or text in legends and tooltips.
- **Themes and `forced-colors`:** Route chart surfaces, axes, labels and gridlines through `rgb(var(--mg-dataviz-*))` tokens so theme switches preserve readability. When `forced-colors: active` overrides background fills, crisp borders, SVG strokes (`currentColor` or `CanvasText`), patterns and direct labels keep marks distinguishable.

## Zero vs `"No data"`

Zero is a valid measurement; missing data is not. Never treat them as equivalent:

- **Keep `0` inside the measured numeric scale** (whether as the bottom of a continuous ramp or its own zero bin) when zero events or `0%` were genuinely observed.
- **Separate `"No data"` visually and structurally:** Use a neutral fill (for example light grey) or hatching outside the value ramp, give `"No data"` or `"Not reported"` its own dedicated legend swatch and write `"No data"` in the equivalent HTML table cells instead of `0` or a blank cell.

## Accessibility and interaction

### Equivalent data table

Every chart, map or Datawrapper embed needs a semantic HTML `<table>` alternative using [Table](https://mangrove.undrr.org/?path=/docs/components-table--docs) (`.mg-table`):

- Provide either an adjacent visible table or a `"Show as table"` toggle button placed immediately alongside or below the visualization.
- **Include Datawrapper embeds:** Embeds inside an `<iframe>` cannot be assumed to expose clean table semantics across viewports and assistive technologies; pair Datawrapper embeds with a `"Show as table"` disclosure, an adjacent Mangrove table or a direct accessible table view.

### Static vs interactive semantics (`role="img"`)

Never put `role="img"` on an interactive chart or map. Elements inside `role="img"` are hidden from the accessibility tree, which breaks keyboard controls, interactive tooltips and links inside the graphic.

| Mode | Container and accessible name | Fallback |
| --- | --- | --- |
| Static graphic (SVG or `<img>`) | `role="img"` with a concise `aria-label` describing the takeaway | One- or two-sentence visible summary + semantic HTML `<table>` |
| Interactive chart or map | Named `<section>` wrapping `<figure>`, or `role="region"` with `aria-label` or `aria-labelledby` (never `role="region"` on `<figure>` itself); keyboard-focusable marks or controls | Keyboard tooltips + semantic HTML `<table>` |

### Tooltips and touch inspection

Interactive tooltips must satisfy WCAG 2.2 SC 1.4.13 (Content on Hover or Focus):

- **Dismissible:** Pressing `Escape` closes the open tooltip without moving focus.
- **Hoverable:** Moving the pointer from the trigger mark onto the tooltip keeps the tooltip visible.
- **Persistent:** The tooltip stays open until hover or focus leaves both the trigger and the tooltip, or the user dismisses it.
- **Touch support:** Support tap-to-inspect (and tapping outside to close) so touch-screen users are not locked out of hover tooltips.

### Reduced motion

Follow [Motion and animation](MOTION.md): check `prefers-reduced-motion: reduce` before running animated series entrances, pulsing map markers, smooth pan/zoom transitions or animated choropleth steps, and render the final state immediately when reduced motion is active.

### Map controls, keyboard alternatives and mobile scrolling

- **Keyboard alternatives to drawing or spatial selection:** Never require pointer dragging, polygon drawing or clicking tiny map features as the only way to filter or select geography. Pair interactive maps with a keyboard-accessible selector (such as a **Geographic levels** dropdown, country/region combobox or numeric coordinate inputs).
- **Explicit zoom and reset controls:** Provide accessible `<button type="button">` controls (`+`, `-` and reset view) with clear `aria-label` text (for example `"Zoom in"`, `"Zoom out"`).
- **Basemap attribution and language:** Retain clear, readable basemap attribution and configure translated place-name layers where supported by the tile provider.
- **Non-trapping mobile scroll:** On touch devices, use two-finger pan/zoom gestures or an explicit interaction toggle so single-finger page scrolling does not trap users inside a full-width map.

## Related documentation

- [Data visualisation colours](https://mangrove.undrr.org/?path=/docs/design-decisions-data-visualisation-colours--docs): categorical, sequential and Sendai target palette tokens
- [Legend](https://mangrove.undrr.org/?path=/docs/components-dataviz-legend--docs): continuous, stepped and categorical legend component
- [Table](https://mangrove.undrr.org/?path=/docs/components-table--docs): semantic HTML data table component
- [Building landing pages](LANDING-PAGE-GUIDE.md#data-chart-page): layout and heading structure for data chart pages
- [Accessibility](ACCESSIBILITY.md): WCAG 2.2 AA baselines
- [Editorial manual](EDITORIAL-MANUAL.md): source attribution, numbers, dates and UNDRR terminology
- [Motion and animation](MOTION.md): reduced-motion rules
