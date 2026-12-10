import '@awesome.me/webawesome/dist/components/checkbox/checkbox.js';
import { FormDataChangeEvent } from '../FormDataChangeEvent.js';
import { classMap } from 'lit/directives/class-map.js';
import { map } from 'lit/directives/map.js';
import { html, unsafeStatic } from 'lit/static-html.js';

import '@awesome.me/webawesome/dist/components/option/option.js';
import '@awesome.me/webawesome/dist/components/radio-group/radio-group.js';
import '@awesome.me/webawesome/dist/components/radio/radio.js';
import '@awesome.me/webawesome/dist/components/select/select.js';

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
  )}
  `;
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

/** @type {import('../types/renderer.js').ControlRenderer} */
function renderCheckboxes(state, ruleOptions, value) {
  const items = /** @type {import('../types/schema.js').JsonSchema7} */ (state.schema.items);
  const options = items.oneOf ?? enumToOneOf(items.enum);
  const currentValue = resolveDataSchema(value, state.uiSchema.scope);
  const selected = Array.isArray(currentValue) ? currentValue : [];
  const disabled = ruleOptions.disabled || state.uiSchema.options?.readonly || false;
  const error = getError(state.uiSchema, state.validatorState);
  const showError = Boolean(error && (currentValue != null || state.forceErrors));

  /**
   * @param {Event} event
   * @param {import('../types/schema.js').JsonSchemaValue | undefined} choice
   */
  function handleChange(event, choice) {
    event.stopPropagation();
    if (disabled) {
      return;
    }
    const checkbox =
      /** @type {import('@awesome.me/webawesome/dist/components/checkbox/checkbox.js').default} */ (
        event.currentTarget
      );
    const currentValue = resolveDataSchema(value, state.uiSchema.scope);
    const current = Array.isArray(currentValue) ? currentValue : [];
    const next = checkbox.checked
      ? [...new Set([...current, choice])]
      : current.filter(/** @param {unknown} entry */ entry => entry !== choice);
    checkbox.dispatchEvent(new FormDataChangeEvent('formDataChange', state.uiSchema.scope, next));
  }

  return html`
    <fieldset
      class=${classMap({ 'checkbox-options': true, hidden: ruleOptions.hidden, invalid: showError })}
      ?disabled=${disabled}
      aria-invalid=${showError ? 'true' : 'false'}
      aria-describedby=${ifDefined(showError || state.schema.description ? 'checkbox-options-hint' : undefined)}
    >
      <legend>${processLabel(state)}${state.required ? '*' : ''}</legend>
      ${options.map(
        option => html`
          <wa-checkbox
            .value=${String(option.const)}
            .checked=${selected?.includes(option.const) ?? false}
            .disabled=${disabled}
            @change=${/** @param {Event} event */ event => handleChange(event, option.const)}
            >${option.title ?? String(option.const)}</wa-checkbox
          >
        `,
      )}
      ${when(
        showError || state.schema.description,
        () => html`
          <div id="checkbox-options-hint" class=${classMap({ error: showError })}>
            ${showError ? (state.validationMessage ?? error?.error) : state.schema.description}
          </div>
        `,
      )}
    </fieldset>
  `;
}

export { enumToOneOf } from '../helpers/enumToOneOf.js';
