# Cascade layers

Mangrove theme stylesheets and standalone token files load as ordinary author CSS. A React host can layer the optional ComboBox stylesheet when it wants Tailwind utilities to override that control. Use the [ComboBox stylesheet recipe](../stories/Components/Forms/ComboBox/ComboBox.mdx#css-and-javascript) as a starting point.

## Verify the host’s cascade

1. Declare the layer order before loading stylesheets or executing JavaScript that injects them. The first occurrence of each layer establishes its position.
2. Check any unlayered host rules that match the control. Normal unlayered declarations take precedence over normal layered declarations. Move legacy rules into an earlier layer if they should have lower priority.
3. Inspect the built CSS and test the actual consuming page. The earlier webpack probe found that css-loader could hoist an inlined layer above its order statement. Verify Drupal with aggregation enabled when using layer imports, since the research checked Drupal's optimiser source without running a live Drupal build.

Keep theme tokens in the theme or token stylesheet the application already loads. For selectively layered components, test local overrides as well as keyboard focus and the portal's theme inheritance.

The [archived cascade experiments](https://github.com/unisdr/undrr-mangrove/blob/0c4307822e665958eb8cb206c491fb0786900998/docs/CASCADE-LAYERS.md) record the original CSS, toolchain versions and results.
