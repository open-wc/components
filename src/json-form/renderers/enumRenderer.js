import { classMap } from 'lit/directives/class-map.js';
import { map } from 'lit/directives/map.js';
import { repeat } from 'lit/directives/repeat.js';
import { html, unsafeStatic } from 'lit/static-html.js';

import '@awesome.me/webawesome/dist/components/option/option.js';
import '@awesome.me/webawesome/dist/components/radio-group/radio-group.js';
import '@awesome.me/webawesome/dist/components/radio/radio.js';
import '@awesome.me/webawesome/dist/components/select/select.js';
import '@awesome.me/webawesome/dist/components/checkbox/checkbox.js';

import { processLabel } from '../label/label.js';
import { inputListener } from './inputListener.js';
import { resolveDataSchema } from '../resolve.js';
import { getError } from '../helpers/getError.js';
import { enumToOneOf } from '../helpers/enumToOneOf.js';
import { when } from 'lit/directives/when.js';
import { ifDefined } from 'lit/directives/if-defined.js';

/**@type {import("../types/renderer.js").ControlRenderer} */
export const enumRenderer = (state, ruleOptions, value) => {
  const _enum = state.schema.oneOf ? state.schema.oneOf : enumToOneOf(state.schema.enum);
  let staticOuter;
  /**@type {any}*/
  let staticInner;
  if (state.uiSchema.options?.format === 'radio') {
    staticOuter = unsafeStatic('wa-radio-group');
    staticInner = unsafeStatic('wa-radio');
  } else {
    return renderAutocomplete(state, ruleOptions, value);
  }

  const userInteracted = Boolean(resolveDataSchema(value, state.uiSchema.scope) !== null);
  const error = getError(state.uiSchema, state.validatorState);
  const invalid = Boolean(error);
  return html`<${staticOuter}
      ?disabled=${ruleOptions.disabled || state.uiSchema.options?.readonly || false}
      @change=${inputListener(state.uiSchema, 'value', value => (state.schema.type === 'number' ? Number.parseFloat(value) : value))}
      class=${classMap({
        hidden: ruleOptions.hidden,
        invalid: (userInteracted || state.forceErrors) && invalid,
      })}
      .label=${`${processLabel(state)}${state.required ? '*' : ''}`}
      .value=${resolveDataSchema(value, state.uiSchema.scope)?.toString() ?? ''}
    >
      ${map(
        // @ts-ignore
        _enum,
        option =>
          html`<${staticInner} .value=${String(option.const)}>${option.title}</${staticInner}>`,
      )}
    </${staticOuter}>
    ${when(
      (userInteracted || state.forceErrors) && invalid,
      () => html`<span class="error" slot="hint">${state.validationMessage ?? error?.error}</span>`,
    )} `;
};

/**
 * @param {import("../types/renderer.js").State} state
 * @param {{ disabled: boolean; hidden: boolean }} ruleOptions
 * @param {any} value
 * @param {{multiple?: boolean; onSubmit?: () => any; postProcessing?: (arg0: any) => any;}} options
 * @returns {import("lit").TemplateResult}
 */
function renderAutocomplete(state, ruleOptions, value, options = {}) {
  const items =
    /**@type {import("../types/schema.js").JsonSchema7} */ (state.schema.items) || state.schema;
  const _enum = items?.oneOf ? items.oneOf : enumToOneOf(items?.enum);
  const userInteracted = Boolean(resolveDataSchema(value, state.uiSchema.scope) !== null);
  const error = getError(state.uiSchema, state.validatorState);
  const invalid = Boolean(error);

  const data = _enum.map(elm => ({
    value: elm.const,
    label: elm.title,
    accentBarColor: /** @type {any} */ (elm).accentBarColor,
  }));

  const hasAccentBar = data.some(elm => Boolean(elm.accentBarColor));

  return html`
    <owc-autocomplete
      ?accent-bar=${hasAccentBar}
      ?disabled=${ruleOptions.disabled || state.uiSchema.options?.readonly || false}
      .multiple=${options.multiple}
      .clearable=${!state.required}
      .label=${`${processLabel(state)}${state.required ? '*' : ''}`}
      .validator=${() => {
        const error = getError(state.uiSchema, state.validatorState);
        return { valid: !error, error: state.validationMessage ?? error?.error };
      }}
      class=${classMap({
        hidden: ruleOptions.hidden,
        invalid: (userInteracted || state.forceErrors) && invalid,
      })}
      .data=${data}
      .value=${ifDefined(resolveDataSchema(value, state.uiSchema.scope))}
      @change=${function (/** @type {{ target: { value: unknown; }; }} */ ev) {
        // @ts-ignore
        inputListener(state.uiSchema, 'value', options.postProcessing).bind(this)(ev);
        options.onSubmit && options.onSubmit();
      }}
      .hint=${ifDefined(state.schema.description)}
    >
      ${when(
        (userInteracted || state.forceErrors) && invalid,
        () =>
          html`<span class="error" slot="hint">${state.validationMessage ?? error?.error}</span>`,
      )}
    </owc-autocomplete>
  `;
}

/**@type {import("../types/renderer.js").ControlRenderer} */
export const multiEnumRenderer = (state, ruleOptions, value) => {
  if (state.uiSchema.options?.format === 'checkbox') {
    return renderCheckboxes(state, ruleOptions, value);
  }

  const items = /**@type {import("../types/schema.js").JsonSchema7} */ (state.schema.items);
  const _enum = items?.oneOf ? items.oneOf : enumToOneOf(items?.enum);
  const userInteracted = Boolean(resolveDataSchema(value, state.uiSchema.scope) !== null);
  const error = getError(state.uiSchema, state.validatorState);
  const invalid = Boolean(error);
  return html`<owc-autocomplete
    ?disabled=${ruleOptions.disabled || state.uiSchema.options?.readonly || false}
    clearable
    multiple
    @change=${inputListener(state.uiSchema)}
    class=${classMap({
      hidden: ruleOptions.hidden,
      invalid: (userInteracted || state.forceErrors) && invalid,
    })}
    .label=${`${processLabel(state)}${state.required ? '*' : ''}`}
    .data=${_enum.map(elm => ({ value: elm.const, label: elm.title }))}
    .value=${ifDefined(resolveDataSchema(value, state.uiSchema.scope))}
  >
    >${when(
      (userInteracted || state.forceErrors) && invalid,
      () => html`<span class="error" slot="hint">${state.validationMessage ?? error?.error}</span>`,
    )}</owc-autocomplete
  >`;
};

/**@type {import("../types/renderer.js").ControlRenderer} */
const renderCheckboxes = (state, ruleOptions, value) => {
  const items = /**@type {import("../types/schema.js").JsonSchema7} */ (state.schema.items);
  const choices = items.oneOf ?? enumToOneOf(items.enum);
  const currentValue = resolveDataSchema(value, state.uiSchema.scope);
  const selected = new Set(Array.isArray(currentValue) ? currentValue : []);
  const available = new Set(choices.map(option => option.const));
  const unavailable = [...selected].filter(entry => !available.has(entry));
  const error = getError(state.uiSchema, state.validatorState);
  const showError = (currentValue !== null || state.forceErrors) && Boolean(error);
  const disabled = ruleOptions.disabled || state.uiSchema.options?.readonly || false;
  const describedBy = [
    state.schema.description ? 'checkbox-hint' : '',
    showError ? 'checkbox-error' : '',
  ]
    .filter(Boolean)
    .join(' ');

  /** @param {import('../types/schema.js').JsonSchema7} option */
  function renderChoice(option) {
    const entry = option.const;
    const label = option.title?.trim() || String(entry).trim() || JSON.stringify(entry);
    const suffix =
      !available.has(entry) && state.unavailableChoiceLabel
        ? ` (${state.unavailableChoiceLabel})`
        : '';

    /** @param {boolean} checked */
    function updateSelection(checked) {
      const current = resolveDataSchema(value, state.uiSchema.scope);
      const selection = Array.isArray(current) ? current : [];
      if (!checked) {
        return selection.filter(item => item !== entry);
      }
      return selection.includes(entry) ? selection : [...selection, entry];
    }

    return html`
      <wa-checkbox
        .checked=${selected.has(entry)}
        ?disabled=${disabled}
        @change=${inputListener(state.uiSchema, 'checked', updateSelection)}
        >${label}${suffix}</wa-checkbox
      >
    `;
  }

  return html`
    <fieldset
      class=${classMap({
        'enum-checkboxes': true,
        hidden: ruleOptions.hidden,
        invalid: showError,
      })}
      ?disabled=${disabled}
      aria-invalid=${ifDefined(showError ? 'true' : undefined)}
      aria-describedby=${ifDefined(describedBy || undefined)}
    >
      <legend>${`${processLabel(state)}${state.required ? '*' : ''}`}</legend>
      <div class="enum-checkbox-options">
        ${repeat([...choices, ...enumToOneOf(unavailable)], option => option.const, renderChoice)}
      </div>
      ${when(
        state.schema.description,
        () => html`<div id="checkbox-hint" class="help-text">${state.schema.description}</div>`,
      )}
      ${when(
        showError,
        () =>
          html`<div id="checkbox-error" class="error">
            ${state.validationMessage ?? error?.error}
          </div>`,
      )}
    </fieldset>
  `;
};

export { enumToOneOf } from '../helpers/enumToOneOf.js';
