# Component metadata input contract

The AI catalogue currently reads Storybook's experimental `componentsManifest`
output, not the standard navigation `index.json`. The boundary in
`scripts/ai-manifest/component-metadata.js` validates the consumed shape before
curated validation or output generation. It preserves all fields, including
unconsumed upstream fields, and does not rewrite paths, supply missing props,
or replace generated snippets with hand-maintained examples.

This is an adapter contract for current tooling, not a canonical component or
editorial content schema. It still requires Storybook metadata and the full
Storybook build.

## Storybook 11 (envelope `v: 1`)

Mangrove publishes with Storybook 11 server docgen and the `v: 1` envelope.
CI checks the prop contracts and the published catalogue from that same build.
Set `MANGROVE_DOCGEN_SERVER=false` to compare with the builder-docgen `v: 0`
output. Two Yarn patches in `.yarn/patches/`, one for `storybook` and one for
`@storybook/react`, preserve shared Controls URLs. They were written for RC 0
and are now ported to 11.0.6. Remove both patches when a Storybook release
passes the bookmark regression checks without them
([#1531](https://github.com/unisdr/undrr-mangrove/issues/1531)).
Each patch resolution names an exact Storybook version, so a version update
drops the patches without a warning. `yarn check:dependencies` fails when that
happens; port both patches to the new version in the same update.

`yarn check:catalogue-baseline` compares every published component's props
(type, optionality, default, description present) and example names with
`scripts/ai-manifest/catalogue-baseline.json`, and fails on any difference.
`validate-manifest` alone accepted a well-formed catalogue whose props had
degraded, so intended changes now update the baseline in the same PR.

With the docgen server on, `manifests/components.json` holds `$ref` pointers into `services/core/docgen/`,
`services/core/story-docs/` and `services/addon-docs/mdx/`, which the adapter
resolves from disk (relative to the manifest, with cycle detection and strict
JSON-pointer handling) before validation. Both envelopes produce the same
dereferenced shape.

The docgen server reads typed JSDoc through the TypeScript compiler. The
published catalogue still depends on PropTypes for details such as prop shapes
and descriptions, so `scripts/ai-manifest/react-docgen-source.js` reads it with react-docgen,
a direct devDependency used as a library (not Storybook's deprecated
builder-docgen integration). Storybook still decides which file and export
each component is; if it found none, the adapter follows the story file's
relative `meta.component` import. JSDoc block tags are read from the same
docblock in the form the generator has always consumed (`{type}` kept); the
docgen server's own tags omit the type. If react-docgen reports only defaults or
TypeScript syntax without PropTypes, the adapter uses the docgen server's
complete prop list from typed JSDoc or TypeScript. This includes props
without defaults.

At the original Storybook 11 migration, this kept every published prop, type,
default, description and JSDoc tag identical. Remaining differences come from
Storybook 11's snippet printer (indentation, `<X></X>` instead of `<X />`) and
from stories in sibling files that share a component's title, which are now
included. The generator lists the component's own story file first, so each
component's previous examples stay an ordered prefix of the new list.

## Audited consumers

The baseline uses envelope `v: 0`; Storybook 11 produces `v: 1` (above). An unsupported version, empty map, mismatched
component key/ID, unsafe/reserved component filename, a story scoped to another
component, duplicate story ID or malformed consumed field fails with its
source filename and field path. CSS-only and story-only records can legitimately
have no docgen metadata and may carry Storybook extraction diagnostics; the
adapter does not turn those known cases into invented prop tables.

| Input | Consumer |
| --- | --- |
| `components` map and component `id` | Curated-key validation, catalogue identity, generated docs URLs and content references. |
| `name` | Fallback display name when curated data has none. |
| `path` | Excludes `stories/Quality/` records from published output and the PropTypes denominator. |
| `description`, `reactDocgen.description` | Description/summary fallback after curated text. |
| `jsDocTags.param[]` | Fallback prop descriptions parsed from JSDoc. |
| `reactDocgen.props.*.type` | Recursively flattens `name` and enum/union/shape/arrayOf/objectOf/instanceOf values. Legacy records with only `tsType` retain that field. Without a server type, the published type falls back to `unknown`. |
| `reactDocgen.props.*.required`, `.defaultValue.value`, `.description` | Published prop contract; presence of props also determines coverage. |
| `stories[].name`, `.snippet` | Generated React source examples. Story IDs are preserved and checked separately for parity. |
| `import` | Counts discarded Storybook import hints; actual public imports are resolved from built bundle exports. |
| `docs.*.content` | Parses component changelogs; dropping MDX content would silently lose release history. |

Rendered HTML still comes from built `dist/components` bundles or existing
curated/supplemental examples. CSS properties, tokens, importability, content
patterns and guidance retain their current sources and validators. The regular
Storybook `index.json` still supplies navigation IDs for content references.

The generator defaults to `BUILD_DIR/manifests/components.json`. An experimental
producer can instead supply `--metadata-file=FILE` without changing the rest
of the pipeline; its build directory must still contain a compatible `index.json`.

## Repeatable parity check

Hold source, package version, curated data, compiled CSS, bundles and docs base
constant. Generate a baseline snapshot before changing extraction or adaptation,
then generate the candidate snapshot from the same checkout:

```sh
yarn build
node scripts/ai-manifest/snapshot-manifest-output.mjs /tmp/ai-baseline
# Apply the candidate adapter/extractor and create its metadata/index as needed.
node scripts/ai-manifest/snapshot-manifest-output.mjs /tmp/ai-candidate \
  --metadata-file=/path/to/candidate/components.json
node scripts/ai-manifest/compare-manifest-output.mjs /tmp/ai-baseline /tmp/ai-candidate
```

Destinations must not already exist. The snapshot tool reruns generation and
validation in fresh temporary staging copied from only the metadata/navigation
inputs (plus `services/`, the targets of v1 `$ref`s); an omitted candidate output cannot inherit an older generated file. It
refuses either subprocess failure and creates the destination exclusively, so a
destination created during generation is not overwritten. The required metadata
contract is written last so an interrupted copy cannot appear complete. `--build-dir=DIR` selects the navigation
index/output directory; `--generator=FILE` permits an earlier generator entry
point when checking an adapter change. Run both commands in the same checkout
so absolute paths in validation diagnostics do not create unrelated differences.

Snapshots contain all newly generated files (including nested/new output names),
excluding only the read-only navigation `index.json` and `manifests/` inputs, plus
`metadata-contract.json`, the complete source navigation index in
`navigation-index.json`, and the validation exit code/stdout/stderr. The metadata
projection includes consumed fields, complete prop/docgen records (including
raw TypeScript metadata) and stable story identity,
with docgen source-file paths made relative to the current checkout so a changed
source association remains detectable. Extraction error locations and timings
remain outside this consumed-field projection.
Unknown input fields are still preserved by the runtime adapter.

The comparison checks exact recursive file sets, all JSON values and other
file bytes, and validation diagnostics. Each metadata component must have its
own detail file, even if both compared snapshots omit the same file. Object-key formatting is immaterial; array order remains material.
Only the known top-level `generatedAt` fields in index, utilities, tokens,
releases and `llms.json` are ignored, after verifying they are valid timestamps.
Nested timestamps and rendered markup are not normalized. Changed component
sets, props/defaults, imports, snippets, HTML, changelogs or guidance fail parity.
Two empty snapshots or two matching failed validations cannot pass.

Before removing an input or enabling a replacement, require this check against
fresh real metadata and review every difference. Matching illustrative fixtures,
matching counts or a successful build alone are not equivalent evidence.
