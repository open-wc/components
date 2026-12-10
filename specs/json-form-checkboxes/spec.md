# JsonForm checkbox multiselect

## Requirement

Provide a built-in, reusable checkbox presentation for an array whose items use `enum` or
`oneOf`. Consumers select it with `options.format: 'checkbox'` on an ordinary UI-schema
Control; no application-specific layout or renderer registration is needed. The default
presentation remains autocomplete.

Preserve original primitive values, nested scopes, the ordinary `formDataChange` event,
validation, readonly behavior, and control rules. Render a labeled group with individually
labeled checkboxes and wrapping option text. Presence (`required`) and non-empty selection
(`minItems`) remain separate schema constraints.

## Implementation

`multiEnumRenderer` owns the presentation choice and delegates to a private checkbox render
function in the same module. It uses the existing schema, label, error, and event helpers.
There is no new component export, dependency, persistence model, or domain behavior.
The existing public `JsonForm` and `JsonFormTypes` entry points expose this capability.
A patch Changeset follows the repository's pre-1.0 release policy.

## Verification

Verified on 10 December 2026 with Node 26.13.1:

- `npm test`: full Node and browser suites passed (168 seconds).
- `npx web-test-runner --files 'src/json-form/**/*.test-browser.js'`: 82 passed.
- `npm run types`, `npm run lint`, `npm run build`: passed.
- `npm pack --pack-destination /private/tmp --json`: generated the package with public
  source and generated types. The package excludes specs, agent instructions, and tests.
- Packed-package application integration: 11 browser tests passed, including canonical
  array changes, readonly behavior, draft retention, preview, and saving; the consuming
  application's type build and seven existing domain/document tests also passed.
- Built inline and standalone `checkboxSelection` demos: pointer selection and screenshots
  inspected at 320, 390, and 1280 pixels under light and dark browser preferences. Labels
  wrap without clipped controls. The new demo follows the existing Atlas page structure.

The generic tests exercise unanswered, checked, and unchecked options, visible control
sizes, nested scopes, keyboard Space, primitive values including `0`, `false`, `null` and
string `"0"`, localized required/minItems/maxItems feedback, disabled/readonly/HIDE rules,
replacement values, and default autocomplete rendering.

## Review and release

Reviewed source baseline: `b24fba95c844b8df6e44ddde1d37a163801725fe`.
The cumulative owned source, tests, docs, and Changeset were reviewed independently for
standards and requirements. Standards: no open findings after correcting a consumer test
helper to use named options. Requirements: no source behavior findings; release and the
consumer's published-version dependency update remain necessary before delivery.

Release the package through the normal Changesets workflow. Consumer repositories must
use the resulting published version and lockfile; the temporary packed artifact is only
for local integration verification.
