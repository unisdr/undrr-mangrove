# Try the token foundation locally

The migration changes the source format. Existing themes should look and behave the same before and after it. For the new theme, see [Review Delta 2027](DELTA-2027-LOCAL-REVIEW.md).

## Reproduce from a checkout

Install dependencies and build Storybook:

```sh
yarn install --immutable
yarn build
yarn serve-storybook
```

In a second terminal, generate the comparison from the recorded pre-migration commit and serve it:

```sh
node scripts/create-token-review.mjs --baseline-ref adae1531513c806456e8fd69c581188ac9114bcd
node scripts/serve-storybook.mjs .cache/token-review 6127
```

The comparison compiles both revisions with the installed Sass version. The baseline commit must exist in the local Git history; a shallow checkout may need to fetch the base branch first. The page displays the baseline hash for inspection.

Open [the comparison](http://127.0.0.1:6127/index.html). Pick an existing theme, edit the field, hover or focus the buttons, and enable the local colour override. Both panes should respond identically.

See the [recorded verification and its limits](https://github.com/unisdr/undrr-mangrove/blob/99e641c22d4ed92f52d2f246f43097246c5999c5/docs/DTCG-MIGRATION-VALIDATION.md) and [before-and-after screenshots](https://github.com/unisdr/undrr-mangrove/blob/99e641c22d4ed92f52d2f246f43097246c5999c5/docs/DTCG-LOCAL-REVIEW.md#screenshots).
