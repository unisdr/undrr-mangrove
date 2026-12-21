# Writing quick reference

Use this as a compact, LLM‑friendly summary of the Mangrove Writing standards.

> **About this guidance:** this page brings together guidance maintained elsewhere and is provided for reference and ease of access. It is not the authoritative source. Where it differs from a source, or doesn't cover a point, the full [Writing guidelines](WRITING.md), the [Editorial manual](https://mangrove.undrr.org/?path=/docs/contributing-editorial-manual--docs) and the sources they cite take precedence.

1. Improve UX: simplify flows, clarify actions, reduce friction.
2. Be truthful: avoid false urgency; state limits clearly; admit uncertainty.
3. Inclusive language: respect all users; avoid idioms/slang; ensure accessibility.
4. Context first: surface the most important info at the right moment.
5. Functional purpose: copy should guide, explain, or prevent errors.
6. Remove unnecessary words: if design alone works, skip text.
7. Consistency: same terminology, tone, and style everywhere.
8. Strong writing basics: active voice, plain language, clarity, rhythm.
9. Write for two audiences: consumers scan (give them a description + example + props); maintainers read for the “why” (design decisions, edge cases, history). Don’t conflate them in one document.


Layer your docs: what it does → how to use it → why it works that way. Keep the “why” at the end or behind a details block.

**Callout labels:** `> **Note:**` (consumer status), `> **Tip:**` (consumer best practice), `> **Integration note:**` (CDN/Drupal/SSR context for consumers), `> **Implementation note (for contributors):**` (internal rationale, maintainers only). Large contributor sections → use an additional blockquote callout or move content to a separate heading.

> “Too much information and no information accomplish the same goal.” (Ibrahim Diallo)


Also:

- Sentence case for headings and titles; keep proper nouns and acronyms capitalized.
- Error messages: what happened, why (if known), what to do next. No first person: “Your changes couldn’t be saved,” not “We couldn’t save your changes.”
- Empty states: what’s missing, why it matters, how to add content.
- Success messages: confirm result and suggest next steps.
- Confirmation dialogs: put consequences up front; primary action is the safest choice.
- Blocked-delete dialogs: name the object, explain why it cannot be deleted up front and offer a single **Close** button.
- Action verbs: `Add` (into a list), `Select` (from a list), `Save` (persist), `Done` (end a selection dialog) and `Apply` (filter panels).
- Empty states and confirmations: use `"yet"` in unpopulated views (`"No hazards added yet"`) and name what changed in confirmations (`"Settings saved"`).
- New-tab links: default to the same tab; reserve `target="_blank"` for when leaving risks losing work (`rel="noopener"` is implicit; add `rel="noreferrer"` only to hide the referrer), with visible `(opens in new tab)` in prose or an `external-link` icon plus `<span class="mg-u-sr-only"> (opens in new tab)</span>` in compact footers and tables.

## Additions from style guides

- Use direct, plain language; front‑load key info; keep sentences short. (GOV.UK, PlainLanguage.gov)
- Descriptive link text; avoid “click here.” In tables, link the row’s title rather than adding a trailing “View” column. (GOV.UK)
- Sentence case for UI; keep proper nouns/acronyms capitalized. Menu and navigation labels take title case. (Material Design; UN Geneva)

- Calm, actionable errors: what happened, why (if helpful), what to do next. (NN/g)
- Inclusive language; avoid idioms/slang; meaningful alt text and link text. (Microsoft)
- Plan for localization: avoid idioms; allow text expansion; clear dates/times. (Microsoft, GOV.UK)

United Nations guidance:

- Use gender‑neutral terms by default (for example, “chair,” “spokesperson,” “humankind”). Avoid gender‑biased expressions and stereotypes. ([United Nations guidelines](https://www.un.org/en/gender-inclusive-language/guidelines.shtml))
- Make gender visible only when relevant; prefer neutral constructions (plural antecedents, “who,” or rephrasing). ([United Nations guidelines](https://www.un.org/en/gender-inclusive-language/guidelines.shtml))
- Consider translation and parity across the official United Nations languages; avoid constructions that impede translation. ([United Nations publications PDF](https://digitallibrary.un.org/record/4042358/files/1401388-EN.pdf))
- Disability‑inclusive (United Nations): ([PDF](https://digitallibrary.un.org/record/4042358/files/1401388-EN.pdf))

## References

- [GOV.UK content design](https://www.gov.uk/guidance/content-design/writing-for-gov-uk)
- [Nielsen Norman Group: error messages](https://www.nngroup.com/articles/error-message-guidelines/)
- [Microsoft: inclusive communication](https://learn.microsoft.com/style-guide/inclusive-communication/)
- [Material Design: writing](https://m2.material.io/design/communication/writing.html)
- [PlainLanguage.gov: guidelines](https://www.plainlanguage.gov/guidelines/)

- [Mailchimp content style guide](https://styleguide.mailchimp.com/)
- [A Handbook for Writers of the United Nations (PDF)](https://languages.un.org/sites/default/files/2024-01/writing_for_the_united_natons_a_handbook_of_guidelines_techniques_and_resources.pdf)

Originally inspired by Nick DiLallo’s “This is good UX writing: Eight principles for every interface you’ll ever write” ([UX Collective, 2020](https://uxdesign.cc/this-is-good-ux-writing-10c4b956a6c3)).


The “Write for two audiences” principle is inspired by Ibrahim Diallo’s “[How do we get developers to read the docs?](https://idiallo.com/blog/how-do-we-get-developers-to-read-the-docs)” (2025).

## Related documentation

- [Full writing guidelines](WRITING.md): detailed UX writing standards and United Nations conventions
- [Editorial manual](EDITORIAL-MANUAL.md): capitalization, punctuation, numbers, abbreviations, italics and spelling rules, plus UNDRR terminology and inclusive-language terms, credited to United Nations system sources and the UNDRR Publications SOP
- [Component guide](COMPONENT-GUIDE.md): step-by-step tutorial for building a component
- [Review checklist](REVIEW-CHECKLIST.md): pre-submission component checklist
