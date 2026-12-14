# Json Form

An implementation of [JsonForms](https://jsonforms.io/) built with [Lit](https://lit.dev/) and [Web Awesome](https://webawesome.com/).

`<json-form>` renders a complete, validated form from two JSON objects:

- `schema`: a [JSON Schema](https://json-schema.org/) describing the data — it is also used to validate the form value
- `uiSchema`: describes which controls to show and how to lay them out

## Usage

```js
import '@open-wc/components/define/json-form.js';
```

```js
html`<json-form
  @formDataChange=${ev => console.log(ev.target.value)}
  .schema=${{
    type: 'object',
    properties: { name: { type: 'string' } },
    required: ['name'],
  }}
  .uiSchema=${{
    type: 'VerticalLayout',
    elements: [{ type: 'Control', scope: '#/properties/name' }],
  }}
></json-form>`;
```

Every user edit fires a `formDataChange` event and the form element's `value` property always
holds the current form value. Validation against `schema` runs automatically on every change —
see `validatorState`, `forceErrors`, `validate()` and `getFirstInvalid()`.

The `rootForm` and `validatorState` properties are managed internally — don't set them.

## Validation messages

Built-in controls display readable validation messages in English by default. Register the German
translation and set `lang="de"` on the form or an ancestor to use German messages:

```js
import '@open-wc/components/register/de.js';

html`<json-form lang="de" .schema=${schema} .uiSchema=${uiSchema}></json-form>`;
```

Messages cover required fields, numeric types and bounds, text length, selection options, entry
counts, and email/date/time formats. Numeric limits use the active locale. Unknown rules, arbitrary
patterns, and constraints that cannot be resolved use a localized “Please check this value” message.
English is the fallback for missing translations.

Validation and error visibility are unchanged: `forceErrors` still controls whether untouched
fields show errors, and `validatorState.errors` retains the original validator output. Custom
renderers receive the optional `state.validationMessage` string for their field. No formatter
property is needed on the form.

TypeScript consumers can type both inputs without depending on JSON Forms:

```ts
import type { JsonSchema7, UISchemaElement } from '@open-wc/components/JsonFormTypes.js';

const schema: JsonSchema7 = {
  type: 'object',
  properties: { name: { type: 'string' } },
};

const uiSchema: UISchemaElement = {
  type: 'VerticalLayout',
  elements: [{ type: 'Control', scope: '#/properties/name' }],
};
```

`JsonSchema7` builds on the schema type used by the existing `@cfworker/json-schema` validator.
`UISchemaElement` describes this component's supported controls, layouts, labels, separators,
rules, and custom options rather than the broader JSON Forms model.

## Features

- Controls: `string`, `boolean`, `number`, `integer` plus the string formats `date`, `time` and `datetime`; text controls support single- and multi-field `autofill` presets
- Single- and multi-select via `enum`/`oneOf` (autocomplete, radio group, or vertical checkboxes)
- Layouts: `VerticalLayout`, `HorizontalLayout`, `GroupLayout`, `TabLayout`, `DetailsLayout`, `ArrayLayout`, `CheckboxComboLayout` and caller-supplied components via `layouts`
- `Label` and `Separator` elements
- Rules on controls and layouts: `SHOW`, `HIDE`, `ENABLE`, `DISABLE`
- `readonly` forms, a `schema` display mode, custom renderers and click-editable renderers

For array controls with `items.enum` or `items.oneOf`, set `options.format` to `'checkbox'`
in the UI schema to show all choices vertically:

```js
const uiSchema = {
  type: 'Control',
  scope: '#/properties/permissions',
  options: { format: 'checkbox' },
};
```

Each checkbox adds or removes its original enum/const value from the array. Untitled
`oneOf` choices display their value. Uncheck an unavailable saved choice to remove it.
Autocomplete remains the default. Single-select controls can use `options: { format: 'radio' }`.
The checkbox format is supported by the default renderers.

For the full documentation with live demos see [JsonForm.rocket.md](./JsonForm.rocket.md)
(`/json-form` on the docs site).

## Custom layouts

Pass `.layouts=${{ GridLayout: { tagName: 'app-grid-layout', elementClass: GridLayout } }}`
to JsonForm and use `{ type: 'GridLayout', elements: [...] }` in the UI schema.
`LayoutDefinition` and `LayoutRecord` are exported from `@open-wc/components/JsonFormTypes.js`.
JsonForm registers these elements in its own scope and forwards the map through built-in layouts.
Registering the layout on an outer component's `scopedElements` alone does not register it inside JsonForm.

See the [custom layout example](./JsonForm.rocket.md#custom-layouts) for the layout component
contract, including forwarding form data, validation, control renderers, and layout registrations.
