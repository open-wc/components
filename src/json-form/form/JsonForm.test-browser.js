import { fixture, html, expect, oneEvent } from '@open-wc/testing';
import { JsonForm } from './JsonForm.js';
import { FormDataChangeEvent } from '../FormDataChangeEvent.js';
import '@open-wc/components/register/de.js';

if (!customElements.get('json-form')) {
  customElements.define('json-form', JsonForm);
}

/**
 * Walks a chain of shadow roots, awaiting each element's render before descending.
 * @param {Element} root
 * @param {...string} selectors
 * @returns {Promise<Element | null>}
 */
async function shadowQuery(root, ...selectors) {
  let current = root;
  for (const selector of selectors) {
    await current.updateComplete;
    current = current.shadowRoot?.querySelector(selector);
    if (!current) {
      return null;
    }
  }
  await current.updateComplete;
  return current;
}

const personSchema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    age: { type: 'number' },
  },
};

describe('json-form controls', () => {
  it('renders a text input for a string control', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    expect(input).to.exist;
    expect(input.type).to.equal('text');
    expect(input.label).to.equal('Name');
  });

  it('marks required controls with a star and uses the schema title as label', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: { name: { type: 'string', title: 'Full Name' } },
          required: ['name'],
        }}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    expect(input.label).to.equal('Full Name:*');
  });

  it('renders a textarea for the multi option', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name', options: { multi: true } }}
      ></json-form>
    `);
    expect(el.shadowRoot.querySelector('wa-textarea')).to.exist;
  });

  it('renders the autofill control when presets are configured', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'Control',
          scope: '#/properties/name',
          options: { autofill: [{ label: 'Ada', value: 'Ada Lovelace' }] },
        }}
      ></json-form>
    `);

    const autofill = el.shadowRoot.querySelector('owc-input-autofill');
    expect(autofill).to.exist;
    expect(autofill.data[0].value).to.equal('Ada Lovelace');
  });

  it('applies a multi-field autofill update atomically', async () => {
    const value = {};
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
        .value=${value}
      ></json-form>
    `);

    el.dispatchEvent(
      new FormDataChangeEvent('formDataChange', '', undefined, {
        '#/properties/name': 'Ada',
        '#/properties/age': 36,
      }),
    );

    expect(value).to.deep.equal({ name: 'Ada', age: 36 });
  });

  it('renders a number input for number controls', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/age' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    expect(input.type).to.equal('number');
  });

  it('renders a checkbox for booleans and a switch with the toggle option', async () => {
    const schema = { type: 'object', properties: { accepted: { type: 'boolean' } } };
    const checkbox = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/accepted' }}
      ></json-form>
    `);
    expect(checkbox.shadowRoot.querySelector('wa-checkbox')).to.exist;

    const toggle = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${{
          type: 'Control',
          scope: '#/properties/accepted',
          options: { toggle: true },
        }}
      ></json-form>
    `);
    expect(toggle.shadowRoot.querySelector('wa-switch')).to.exist;
  });

  it('renders a radio group for enums with format radio, prefilled from the value', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: { fruit: { type: 'string', enum: ['apple', 'orange'] } },
        }}
        .uiSchema=${{
          type: 'Control',
          scope: '#/properties/fruit',
          options: { format: 'radio' },
        }}
        .value=${{ fruit: 'orange' }}
      ></json-form>
    `);
    const group = el.shadowRoot.querySelector('wa-radio-group');
    expect(group).to.exist;
    expect(group.value).to.equal('orange');
    expect(group.querySelectorAll('wa-radio').length).to.equal(2);
  });

  it('renders an autocomplete for enums without a format', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: { fruit: { type: 'string', enum: ['apple', 'orange'] } },
        }}
        .uiSchema=${{ type: 'Control', scope: '#/properties/fruit' }}
      ></json-form>
    `);
    const autocomplete = el.shadowRoot.querySelector('owc-autocomplete');
    expect(autocomplete).to.exist;
    expect(autocomplete.data).to.deep.equal([
      { value: 'apple', label: 'apple', accentBarColor: undefined },
      { value: 'orange', label: 'orange', accentBarColor: undefined },
    ]);
  });

  it('renders a multiselect autocomplete for arrays of enums', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: {
            fruits: { type: 'array', items: { type: 'string', enum: ['apple', 'orange'] } },
          },
        }}
        .uiSchema=${{ type: 'Control', scope: '#/properties/fruits' }}
      ></json-form>
    `);
    const autocomplete = el.shadowRoot.querySelector('owc-autocomplete');
    expect(autocomplete).to.exist;
    expect(autocomplete.hasAttribute('multiple')).to.be.true;
  });

  it('disables controls when readonly is set on the form', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
        readonly
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    expect(input.disabled).to.be.true;
  });

  it('supports custom renderers via an option key', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name', options: { plain: true } }}
        .renderers=${{ plain: () => html`<input id="custom" />` }}
      ></json-form>
    `);
    expect(el.shadowRoot.querySelector('#custom')).to.exist;
  });
});

describe('json-form checkbox choices', () => {
  const schema = {
    type: 'object',
    properties: {
      fruits: {
        type: 'array',
        title: 'Choose fruits',
        description: 'Select all that apply.',
        items: { type: 'string', enum: ['apple', 'orange', 'pear'] },
        minItems: 1,
      },
    },
    required: ['fruits'],
  };
  const uiSchema = {
    type: 'Control',
    scope: '#/properties/fruits',
    options: { format: 'checkbox' },
  };

  async function getCheckboxes(form) {
    await form.updateComplete;
    const checkboxes = [...form.shadowRoot.querySelectorAll('wa-checkbox')];
    await Promise.all(checkboxes.map(checkbox => checkbox.updateComplete));
    return checkboxes;
  }

  async function toggleCheckbox(form, checkbox) {
    const changed = oneEvent(form, 'formDataChange');
    checkbox.click();
    await changed;
    await form.updateComplete;
  }

  it('shows preselected enum choices vertically with a group label and hint', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${uiSchema}
        .value=${{ fruits: ['orange'] }}
      ></json-form>
    `);
    const group = el.shadowRoot.querySelector('fieldset');
    const checkboxes = await getCheckboxes(el);

    expect(el.shadowRoot.querySelector('owc-autocomplete')).to.not.exist;
    expect(group.querySelector('legend').textContent).to.equal('Choose fruits:*');
    expect(checkboxes.map(checkbox => checkbox.textContent.trim())).to.deep.equal([
      'apple',
      'orange',
      'pear',
    ]);
    expect(checkboxes.map(checkbox => checkbox.checked)).to.deep.equal([false, true, false]);
    expect(checkboxes[1].getBoundingClientRect().top).to.be.at.least(
      checkboxes[0].getBoundingClientRect().bottom,
    );
    expect(group.querySelector('#checkbox-hint').textContent).to.equal('Select all that apply.');
    expect(group.getAttribute('aria-describedby')).to.equal('checkbox-hint');
    await expect(el).to.be.accessible();
  });

  it('adds and removes selections, emits array values, and validates after clearing', async () => {
    const el = await fixture(html`<json-form .schema=${schema} .uiSchema=${uiSchema}></json-form>`);
    const checkboxes = await getCheckboxes(el);
    const events = [];
    el.addEventListener('formDataChange', event => events.push(event));

    await toggleCheckbox(el, checkboxes[0]);
    expect(el.value.fruits).to.deep.equal(['apple']);
    expect(el.validatorState.valid).to.be.true;

    await toggleCheckbox(el, checkboxes[1]);
    expect(el.value.fruits).to.deep.equal(['apple', 'orange']);

    await toggleCheckbox(el, checkboxes[0]);
    expect(el.value.fruits).to.deep.equal(['orange']);

    await toggleCheckbox(el, checkboxes[1]);
    expect(el.value.fruits).to.deep.equal([]);
    expect(events.map(event => event.value)).to.deep.equal([
      ['apple'],
      ['apple', 'orange'],
      ['orange'],
      [],
    ]);
    expect(events.every(event => event.path === '#/properties/fruits')).to.be.true;
    expect(el.validatorState.valid).to.be.false;
    expect(el.shadowRoot.querySelector('fieldset').classList.contains('invalid')).to.be.true;
    expect(el.shadowRoot.querySelector('.error')).to.exist;
    expect(el.getFirstInvalid()).to.equal(el);
  });

  it('keeps duplicates and ordering when toggling another choice', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${uiSchema}
        .value=${{ fruits: ['pear', 'apple', 'pear'] }}
      ></json-form>
    `);
    const [, orange] = await getCheckboxes(el);
    await toggleCheckbox(el, orange);
    expect(el.value.fruits).to.deep.equal(['pear', 'apple', 'pear', 'orange']);
    await toggleCheckbox(el, orange);
    expect(el.value.fruits).to.deep.equal(['pear', 'apple', 'pear']);
  });

  it('lets users remove unavailable selections without losing other values', async () => {
    const el = await fixture(html`
      <json-form
        lang="de"
        .schema=${schema}
        .uiSchema=${uiSchema}
        .value=${{ fruits: ['plum', 'pear', 'lime'] }}
      ></json-form>
    `);
    const [apple, , , plum, lime] = await getCheckboxes(el);
    expect(el.validatorState.valid).to.be.false;
    expect(plum.checked).to.be.true;
    expect(plum.textContent.trim()).to.equal('plum (nicht mehr verfügbar)');
    await toggleCheckbox(el, apple);
    expect(el.value.fruits).to.deep.equal(['plum', 'pear', 'lime', 'apple']);
    await toggleCheckbox(el, plum);
    expect(el.value.fruits).to.deep.equal(['pear', 'lime', 'apple']);
    expect(lime.checked).to.be.true;
    expect(el.validatorState.valid).to.be.false;
    await toggleCheckbox(el, lime);
    expect(el.value.fruits).to.deep.equal(['pear', 'apple']);
    expect(el.validatorState.valid).to.be.true;
    expect(el.shadowRoot.querySelector('.error')).to.not.exist;
    expect(await getCheckboxes(el)).to.have.length(3);
  });

  it('labels untitled oneOf choices with their original values', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: {
            fruits: {
              type: 'array',
              items: { oneOf: [{ const: false }, { const: 0 }, { const: null }] },
            },
          },
        }}
        .uiSchema=${uiSchema}
      ></json-form>
    `);
    const checkboxes = await getCheckboxes(el);
    expect(checkboxes.map(box => box.textContent.trim())).to.deep.equal(['false', '0', 'null']);
    await expect(el).to.be.accessible();
    await toggleCheckbox(el, checkboxes[0]);
    expect(el.value.fruits).to.deep.equal([false]);
  });

  it('uses oneOf titles and preserves numeric, boolean, and null values at nested scopes', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: {
            settings: {
              type: 'object',
              properties: {
                choices: {
                  type: 'array',
                  items: {
                    oneOf: [
                      { const: 1, title: 'One' },
                      { const: false, title: 'No' },
                      { const: null, title: 'None' },
                    ],
                  },
                },
              },
            },
          },
        }}
        .uiSchema=${{
          ...uiSchema,
          scope: '#/properties/settings/properties/choices',
        }}
        .value=${{ settings: { choices: [false, null] } }}
      ></json-form>
    `);
    const checkboxes = await getCheckboxes(el);
    expect(checkboxes.map(checkbox => checkbox.textContent.trim())).to.deep.equal([
      'One',
      'No',
      'None',
    ]);
    expect(checkboxes.map(checkbox => checkbox.checked)).to.deep.equal([false, true, true]);
    await toggleCheckbox(el, checkboxes[0]);
    await toggleCheckbox(el, checkboxes[1]);
    expect(el.value.settings.choices).to.deep.equal([null, 1]);
  });

  it('updates checked states when the form value is replaced externally', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${uiSchema}
        .value=${{ fruits: ['apple'] }}
      ></json-form>
    `);
    el.value = { fruits: ['pear'] };
    await el.updateComplete;
    const checkboxes = await getCheckboxes(el);
    expect(checkboxes.map(checkbox => checkbox.checked)).to.deep.equal([false, false, true]);
  });

  it('shows missing-value errors when forceErrors is enabled', async () => {
    const el = await fixture(
      html`<json-form lang="de" .schema=${schema} .uiSchema=${uiSchema}></json-form>`,
    );
    expect(el.shadowRoot.querySelector('.error')).to.not.exist;
    el.forceErrors = true;
    await el.updateComplete;
    const group = el.shadowRoot.querySelector('fieldset');
    expect(group.getAttribute('aria-invalid')).to.equal('true');
    expect(group.getAttribute('aria-describedby')).to.equal('checkbox-hint checkbox-error');
    expect(group.querySelector('#checkbox-error').textContent.trim()).to.equal(
      'Bitte dieses Feld ausfüllen.',
    );
  });

  for (const mode of ['readonly option', 'readonly form', 'DISABLE rule']) {
    it(`disables every checkbox for a ${mode}`, async () => {
      const el = await fixture(html`
        <json-form
          .schema=${schema}
          .uiSchema=${{
            ...uiSchema,
            options: { ...uiSchema.options, readonly: mode === 'readonly option' },
            ...(mode === 'DISABLE rule'
              ? {
                  rule: {
                    effect: 'DISABLE',
                    condition: { scope: '#/properties/fruits', schema: { const: ['apple'] } },
                  },
                }
              : {}),
          }}
          .value=${{ fruits: ['apple'] }}
          .readonly=${mode === 'readonly form'}
        ></json-form>
      `);
      const checkboxes = await getCheckboxes(el);
      expect(checkboxes.every(checkbox => checkbox.disabled)).to.be.true;
      checkboxes[0].click();
      await checkboxes[0].updateComplete;
      expect(el.value.fruits).to.deep.equal(['apple']);
    });
  }

  it('hides the entire group when a HIDE rule matches', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${{
          ...uiSchema,
          rule: {
            effect: 'HIDE',
            condition: { scope: '#/properties/fruits', schema: { const: ['apple'] } },
          },
        }}
        .value=${{ fruits: ['apple'] }}
      ></json-form>
    `);
    expect(getComputedStyle(el.shadowRoot.querySelector('fieldset')).display).to.equal('none');
  });
});

describe('json-form data flow', () => {
  it('updates its value and fires formDataChange when the user types', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    input.value = 'James';
    setTimeout(() => input.dispatchEvent(new Event('input', { bubbles: true, composed: true })));
    const event = await oneEvent(el, 'formDataChange');
    expect(event.path).to.equal('#/properties/name');
    expect(event.value).to.equal('James');
    expect(el.value).to.deep.equal({ name: 'James' });
  });

  it('parses number inputs into numbers', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/age' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    input.value = '5.5';
    setTimeout(() => input.dispatchEvent(new Event('change', { bubbles: true, composed: true })));
    await oneEvent(el, 'formDataChange');
    expect(el.value).to.deep.equal({ age: 5.5 });
  });

  it('appends seconds to time values', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: { start: { type: 'string', format: 'time' } },
        }}
        .uiSchema=${{ type: 'Control', scope: '#/properties/start' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    input.value = '12:30';
    setTimeout(() => input.dispatchEvent(new Event('change', { bubbles: true, composed: true })));
    await oneEvent(el, 'formDataChange');
    expect(el.value).to.deep.equal({ start: '12:30:00' });
  });

  it('creates missing parent objects for nested scopes', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${{
          type: 'object',
          properties: {
            address: { type: 'object', properties: { city: { type: 'string' } } },
          },
        }}
        .uiSchema=${{ type: 'Control', scope: '#/properties/address/properties/city' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    input.value = 'Vienna';
    setTimeout(() => input.dispatchEvent(new Event('input', { bubbles: true, composed: true })));
    await oneEvent(el, 'formDataChange');
    expect(el.value).to.deep.equal({ address: { city: 'Vienna' } });
  });
});

describe('json-form validation', () => {
  const requiredSchema = {
    type: 'object',
    properties: { name: { type: 'string' } },
    required: ['name'],
  };

  it('exposes the validator state for missing required fields', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${requiredSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
      ></json-form>
    `);
    expect(el.validatorState.valid).to.be.false;
  });

  it('hides errors until the user interacts, unless forceErrors is set', async () => {
    const untouched = await fixture(html`
      <json-form
        .schema=${requiredSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
      ></json-form>
    `);
    expect(untouched.shadowRoot.querySelector('.invalid')).to.not.exist;

    const forced = await fixture(html`
      <json-form
        .schema=${requiredSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
        forceErrors
      ></json-form>
    `);
    expect(forced.shadowRoot.querySelector('.invalid')).to.exist;
    expect(forced.shadowRoot.querySelector('.error')).to.exist;
  });

  it('becomes valid once the required field is filled', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${requiredSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
      ></json-form>
    `);
    const input = el.shadowRoot.querySelector('wa-input');
    input.value = 'James';
    setTimeout(() => input.dispatchEvent(new Event('input', { bubbles: true, composed: true })));
    await oneEvent(el, 'formDataChange');
    expect(el.validatorState.valid).to.be.true;
  });

  it('finds the first invalid control via getFirstInvalid', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${requiredSchema}
        .uiSchema=${{
          type: 'VerticalLayout',
          elements: [{ type: 'Control', scope: '#/properties/name' }],
        }}
        forceErrors
      ></json-form>
    `);
    await shadowQuery(el, 'vertical-layout', 'json-form');
    expect(el.getFirstInvalid()).to.exist;
  });
});

describe('json-form localized validation', () => {
  it('updates field messages when the document language changes and preserves raw errors', async () => {
    const originalLanguage = document.documentElement.lang;
    document.documentElement.lang = 'en';
    try {
      const el = await fixture(html`
        <json-form
          .schema=${{ properties: { amount: { type: 'number', minimum: 25.5 } } }}
          .uiSchema=${{ type: 'Control', scope: '#/properties/amount' }}
          .value=${{ amount: 10 }}
          forceErrors
        ></json-form>
      `);
      const rawErrors = structuredClone(el.validatorState.errors);
      expect(el.shadowRoot.querySelector('.error').textContent).to.equal(
        'Please enter at least 25.5.',
      );
      document.documentElement.lang = 'de';
      await new Promise(resolve => setTimeout(resolve, 0));
      await el.updateComplete;
      expect(el.shadowRoot.querySelector('.error').textContent).to.equal(
        'Bitte mindestens 25,5 eingeben.',
      );
      expect(el.validatorState.errors).to.deep.equal(rawErrors);
    } finally {
      document.documentElement.lang = originalLanguage;
    }
  });

  it('uses the same message in autocomplete hints and validation callbacks', async () => {
    const el = await fixture(html`
      <json-form
        lang="de"
        .schema=${{ properties: { choice: { type: 'string', enum: ['a', 'b'] } } }}
        .uiSchema=${{ type: 'Control', scope: '#/properties/choice' }}
        .value=${{ choice: 'c' }}
        forceErrors
      ></json-form>
    `);
    const expected = 'Bitte eine verfügbare Option auswählen.';
    expect(el.shadowRoot.querySelector('.error').textContent).to.equal(expected);
    expect(el.shadowRoot.querySelector('owc-autocomplete').validator()).to.deep.equal({
      valid: false,
      error: expected,
    });
  });

  it('inherits German through layouts for nested required fields', async () => {
    const el = await fixture(html`
      <json-form
        lang="de"
        .schema=${{
          properties: {
            person: {
              type: 'object',
              properties: { name: { type: 'string' } },
              required: ['name'],
            },
          },
        }}
        .uiSchema=${{
          type: 'VerticalLayout',
          elements: [{ type: 'Control', scope: '#/properties/person/properties/name' }],
        }}
        .value=${{ person: { id: 'person' } }}
        forceErrors
      ></json-form>
    `);
    const field = await shadowQuery(el, 'vertical-layout', 'json-form');
    expect(field.shadowRoot.querySelector('.error').textContent).to.equal(
      'Bitte dieses Feld ausfüllen.',
    );
  });
});

describe('json-form rules', () => {
  const schema = {
    type: 'object',
    properties: {
      showDetails: { type: 'boolean' },
      details: { type: 'string' },
    },
  };

  /**
   * @param {string} effect
   * @param {object} value
   */
  async function fixtureWithRule(effect, value) {
    const el = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${{
          type: 'Control',
          scope: '#/properties/details',
          rule: {
            effect,
            condition: { scope: '#/properties/showDetails', schema: { const: true } },
          },
        }}
        .value=${value}
      ></json-form>
    `);
    return el.shadowRoot.querySelector('wa-input');
  }

  it('SHOW hides the control while the condition does not match', async () => {
    expect((await fixtureWithRule('SHOW', { showDetails: false })).classList.contains('hidden')).to
      .be.true;
    expect((await fixtureWithRule('SHOW', { showDetails: true })).classList.contains('hidden')).to
      .be.false;
  });

  it('HIDE hides the control while the condition matches', async () => {
    expect((await fixtureWithRule('HIDE', { showDetails: true })).classList.contains('hidden')).to
      .be.true;
  });

  it('ENABLE and DISABLE toggle the disabled state', async () => {
    expect((await fixtureWithRule('ENABLE', { showDetails: false })).disabled).to.be.true;
    expect((await fixtureWithRule('DISABLE', { showDetails: true })).disabled).to.be.true;
  });

  it('hides whole layouts', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${schema}
        .uiSchema=${{
          type: 'VerticalLayout',
          elements: [{ type: 'Control', scope: '#/properties/details' }],
          rule: {
            effect: 'SHOW',
            condition: { scope: '#/properties/showDetails', schema: { const: true } },
          },
        }}
        .value=${{ showDetails: false }}
      ></json-form>
    `);
    expect(el.shadowRoot.querySelector('vertical-layout')).to.not.exist;
  });
});

describe('json-form layouts', () => {
  it('renders one nested form per element in a vertical layout', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'VerticalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/name' },
            { type: 'Control', scope: '#/properties/age' },
          ],
        }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('vertical-layout');
    expect(layout).to.exist;
    await layout.updateComplete;
    expect(layout.shadowRoot.querySelectorAll('json-form').length).to.equal(2);
  });

  it('renders a group layout with its label', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'GroupLayout',
          label: 'Person',
          elements: [{ type: 'Control', scope: '#/properties/name' }],
        }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('group-layout');
    await layout.updateComplete;
    expect(layout.shadowRoot.querySelector('h3').textContent).to.equal('Person');
  });

  it('renders tabs with the configured names', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'TabLayout',
          options: { tabNames: ['foo', 'bar'] },
          elements: [
            { type: 'Control', scope: '#/properties/name' },
            { type: 'Control', scope: '#/properties/age' },
          ],
        }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('tab-layout');
    await layout.updateComplete;
    const tabs = [...layout.shadowRoot.querySelectorAll('wa-tab')];
    expect(tabs.length).to.equal(2);
    expect(tabs[0].textContent).to.include('foo');
    expect(tabs[1].textContent).to.include('bar');
  });

  it('renders a Label element as a heading', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Label', text: 'Section Title' }}
      ></json-form>
    `);
    expect(el.shadowRoot.querySelector('h3').textContent).to.equal('Section Title');
  });

  it('renders a Separator element', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Separator', options: { label: 'Part 2' } }}
      ></json-form>
    `);
    const separator = el.shadowRoot.querySelector('owc-separator');
    expect(separator).to.exist;
    expect(separator.textContent).to.include('Part 2');
  });

  it('renders nothing without a uiSchema', async () => {
    const el = await fixture(html`<json-form .schema=${personSchema}></json-form>`);
    expect(el.shadowRoot.children.length).to.equal(0);
  });
});

describe('json-form array layout', () => {
  const arraySchema = {
    type: 'object',
    properties: {
      pets: {
        type: 'array',
        items: { type: 'object', properties: { petName: { type: 'string' } } },
      },
    },
  };
  const arrayUiSchema = {
    type: 'ArrayLayout',
    label: 'Pets',
    scope: '#/properties/pets',
    elements: {
      type: 'VerticalLayout',
      elements: [{ type: 'Control', scope: '#/properties/pets/properties/petName' }],
    },
  };

  it('renders one card per array entry', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${arraySchema}
        .uiSchema=${arrayUiSchema}
        .value=${{ pets: [{ petName: 'Rex' }, { petName: 'Milo' }] }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('array-layout');
    await layout.updateComplete;
    expect(layout.shadowRoot.querySelectorAll('owc-card').length).to.equal(2);
  });

  it('adds an entry via the add button', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${arraySchema}
        .uiSchema=${arrayUiSchema}
        .value=${{ pets: [{ petName: 'Rex' }] }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('array-layout');
    await layout.updateComplete;
    layout.shadowRoot.querySelector('wa-button').click();
    await layout.updateComplete;
    expect(el.value.pets.length).to.equal(2);
    expect(layout.shadowRoot.querySelectorAll('owc-card').length).to.equal(2);
  });

  it('removes an entry via the trash button and fires formDataChange', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${arraySchema}
        .uiSchema=${arrayUiSchema}
        .value=${{ pets: [{ petName: 'Rex' }, { petName: 'Milo' }] }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('array-layout');
    await layout.updateComplete;
    const trash = layout.shadowRoot.querySelector('owc-icon-button');
    setTimeout(() => trash.click());
    await oneEvent(el, 'formDataChange');
    expect(el.value.pets).to.deep.equal([{ petName: 'Milo' }]);
  });

  it('hides the add button for readonly forms', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${arraySchema}
        .uiSchema=${arrayUiSchema}
        .value=${{ pets: [{ petName: 'Rex' }] }}
        readonly
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('array-layout');
    await layout.updateComplete;
    expect(layout.shadowRoot.querySelector('wa-button')).to.not.exist;
    expect(layout.shadowRoot.querySelector('owc-icon-button')).to.not.exist;
  });
});

describe('json-form checkbox combo layout', () => {
  const comboSchema = {
    type: 'object',
    properties: {
      small: { type: 'boolean' },
      large: { type: 'boolean' },
    },
  };
  const comboUiSchema = {
    type: 'CheckboxComboLayout',
    elements: [
      { type: 'Control', scope: '#/properties/small' },
      { type: 'Control', scope: '#/properties/large' },
    ],
  };

  it('checks all checkboxes via the select-all checkbox', async () => {
    const el = await fixture(html`
      <json-form .schema=${comboSchema} .uiSchema=${comboUiSchema} .value=${{}}></json-form>
    `);
    const layout = el.shadowRoot.querySelector('checkbox-combo-layout');
    await layout.updateComplete;
    const selectAll = layout.shadowRoot.querySelector('wa-checkbox');
    selectAll.checked = true;
    setTimeout(() =>
      selectAll.dispatchEvent(new Event('input', { bubbles: true, composed: true })),
    );
    await oneEvent(el, 'formDataChange');
    expect(el.value).to.deep.equal({ small: true, large: true });
  });

  it('shows an indeterminate select-all when only some are checked', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${comboSchema}
        .uiSchema=${comboUiSchema}
        .value=${{ small: true, large: false }}
      ></json-form>
    `);
    const layout = el.shadowRoot.querySelector('checkbox-combo-layout');
    await layout.updateComplete;
    const selectAll = layout.shadowRoot.querySelector('wa-checkbox');
    expect(selectAll.indeterminate).to.be.true;
  });
});

describe('json-form schema mode', () => {
  it('renders field types instead of inputs', async () => {
    const el = await fixture(html`
      <json-form
        .schema=${personSchema}
        .uiSchema=${{ type: 'Control', scope: '#/properties/name' }}
        .mode=${'schema'}
      ></json-form>
    `);
    expect(el.shadowRoot.querySelector('wa-input')).to.not.exist;
    expect(el.shadowRoot.textContent).to.include('string');
  });
});

describe('json-form additional layouts and renderers', () => {
  it('renders a horizontal layout with one nested form per element', async () => {
    const el = await fixture(
      html`<json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'HorizontalLayout',
          elements: [
            { type: 'Control', scope: '#/properties/name' },
            { type: 'Control', scope: '#/properties/age' },
          ],
        }}
      ></json-form>`,
    );
    const layout = await shadowQuery(el, 'horizontal-layout');
    expect(layout).to.exist;
    expect(layout.shadowRoot.querySelectorAll('json-form').length).to.equal(2);
    expect(getComputedStyle(layout.shadowRoot.querySelector('.flex')).display).to.equal('flex');
  });

  it('renders a details layout with the formatted summary and hidden content', async () => {
    const el = await fixture(
      html`<json-form
        .schema=${{
          type: 'object',
          properties: { street: { type: 'string' }, nr: { type: 'string' } },
        }}
        .uiSchema=${{
          type: 'DetailsLayout',
          label: 'My Address',
          options: { formatter: '{street} {nr}', formatterScope: '#/properties' },
          subLayout: {
            type: 'VerticalLayout',
            elements: [
              { type: 'Control', scope: '#/properties/street' },
              { type: 'Control', scope: '#/properties/nr' },
            ],
          },
        }}
        .value=${{ street: 'Broadway', nr: '2' }}
      ></json-form>`,
    );
    const layout = await shadowQuery(el, 'details-layout');
    expect(layout).to.exist;
    expect(layout.shadowRoot.textContent).to.contain('My Address');
    expect(layout.shadowRoot.textContent).to.contain('Broadway 2');
    expect(layout.shadowRoot.querySelector('json-form')).to.exist;
  });

  it('switches to clickEditable renderers via uiSchema options', async () => {
    const el = await fixture(
      html`<json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'VerticalLayout',
          elements: [{ type: 'Control', scope: '#/properties/name' }],
          options: { renderers: 'clickEditable' },
        }}
        .value=${{ name: 'Ada' }}
      ></json-form>`,
    );
    const clickEditable = await shadowQuery(
      el,
      'vertical-layout',
      'json-form',
      'owc-click-editable-input',
    );
    expect(clickEditable).to.exist;
    expect(clickEditable.value).to.equal('Ada');
  });

  it('submits clickEditable edits into the form value', async () => {
    const el = await fixture(
      html`<json-form
        .schema=${personSchema}
        .uiSchema=${{
          type: 'VerticalLayout',
          elements: [{ type: 'Control', scope: '#/properties/name' }],
          options: { renderers: 'clickEditable' },
        }}
        .value=${{ name: 'Ada' }}
      ></json-form>`,
    );
    const clickEditable = await shadowQuery(
      el,
      'vertical-layout',
      'json-form',
      'owc-click-editable-input',
    );

    clickEditable.shadowRoot.querySelector('.display').dispatchEvent(new Event('dblclick'));
    await clickEditable.updateComplete;
    clickEditable.inputElement.value = 'Grace';
    clickEditable.inputElement.dispatchEvent(new Event('input'));

    setTimeout(() =>
      clickEditable.inputElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })),
    );
    await oneEvent(el, 'formDataChange');
    expect(el.value.name).to.equal('Grace');
  });
});
