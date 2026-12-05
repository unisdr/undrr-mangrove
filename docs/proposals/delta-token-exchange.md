# Share tokens between Mangrove and Delta

Mangrove and Delta 2027 share semantic roles in the DTCG 2025.10 format. Each brand supplies its own values. The Mangrove build generates the exchange files, CSS and Sass from the editable sources. Current themes retain their CSS custom properties.

| Brand | Generated file | Editable source |
| --- | --- | --- |
| Mangrove / UNDRR | `tokens/mangrove.tokens.json` | [Mangrove base](../../tokens/mangrove.tokens.json) and [UNDRR values](../../tokens/undrr.tokens.json) |
| Delta 2027 | `tokens/delta-2027.tokens.json` | [Delta 2027 values](../../tokens/delta-2027.tokens.json) |

Paths in the table are relative to the installed Mangrove package. In a checkout, run `yarn build:tokens` and read the complete exports from `dist/tokens/`.

- [Look up a token’s meaning, CSS property and example values](shared-token-specification.md).
- [Migrate the Delta v0.7.2 PoC](delta-poc-migration-guide.md).
- [Review Delta 2027 in Storybook](../DELTA-2027-LOCAL-REVIEW.md).

The [Mangrove 3 decision](https://github.com/unisdr/undrr-mangrove/issues/1495#issuecomment-7443238110) records the agreement. Visual review and validation in the Delta application remain open.
