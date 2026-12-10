import '@open-wc/components/register/de.js';
import { expect, fixture, fixtureCleanup, html, nextFrame, oneEvent } from '@open-wc/testing';
import { sendKeys } from '@web/test-runner-commands';
import '@open-wc/components/define/json-form.js';

const scope = '#/properties/preferences/properties/topics';
const choices = [
  { const: 'news', title: 'Neuigkeiten' },
  {
    const: 'events',
    title: 'Veranstaltungen mit einem sehr langen Titel und persönlichen Einladungen',
  },
];

async function createForm({
  items = { oneOf: choices },
  selected,
  options = {},
  readonly = false,
  rule,
  minItems,
  maxItems,
} = {}) {
  const form = await fixture(html`
    <json-form
      lang="de"
      .schema=${{
        type: 'object',
        required: ['preferences'],
        properties: {
          preferences: {
            type: 'object',
            properties: {
              topics: {
                type: 'array',
                title: 'Themen',
                description: 'Bitte Themen auswählen.',
                items,
                ...(minItems !== undefined ? { minItems } : {}),
                ...(maxItems !== undefined ? { maxItems } : {}),
              },
            },
            required: ['topics'],
          },
        },
      }}
      .uiSchema=${{ type: 'Control', scope, options: { format: 'checkbox', ...options }, rule }}
      .value=${{ preferences: selected === undefined ? {} : { topics: selected } }}
      .readonly=${readonly}
    ></json-form>
  `);
  const checkboxes = [...form.shadowRoot.querySelectorAll('wa-checkbox')];
  await Promise.all(checkboxes.map(checkbox => checkbox.updateComplete));
  return { form, checkboxes, fieldset: form.shadowRoot.querySelector('fieldset') };
}

afterEach(fixtureCleanup);

describe('JsonForm checkbox multiselect', () => {
  for (const width of [320, 390, 1280]) {
    it(`01: renders titled options, checked and unchecked, without overflow at ${width}px`, async () => {
      const { form, checkboxes, fieldset } = await createForm({ selected: ['events'] });
      form.style.cssText = `display:block; width:${width}px; max-width:100%`;
      await nextFrame();
      expect(checkboxes.map(checkbox => checkbox.textContent.trim())).to.deep.equal(
        choices.map(choice => choice.title),
      );
      expect(checkboxes.map(checkbox => checkbox.checked)).to.deep.equal([false, true]);
      expect(fieldset.querySelector('legend').textContent).to.equal('Themen:*');
      expect(fieldset.querySelector('#checkbox-options-hint').textContent.trim()).to.equal(
        'Bitte Themen auswählen.',
      );
      expect(form.shadowRoot.querySelector('owc-autocomplete')).not.to.exist;
      expect(form.shadowRoot.textContent).not.to.include('&lt;');
      for (const [index, checkbox] of checkboxes.entries()) {
        const control = checkbox.shadowRoot.querySelector('[part~="control"]');
        expect(control.getBoundingClientRect().width).to.be.greaterThan(0);
        expect(control.getBoundingClientRect().height).to.be.greaterThan(0);
        const label = checkbox.shadowRoot.querySelector('[part~="label"]');
        expect(label.scrollWidth).to.be.at.most(label.clientWidth + 1);
        if (index) {
          expect(checkbox.getBoundingClientRect().top).to.be.at.least(
            checkboxes[index - 1].getBoundingClientRect().bottom,
          );
        }
      }
      expect(fieldset.scrollWidth).to.be.at.most(fieldset.clientWidth + 1);
    });
  }

  it('02: adds and removes typed values through the normal scoped event and keyboard', async () => {
    const { form, checkboxes } = await createForm({
      items: { enum: [0, false, null, '0'] },
      selected: [0],
    });
    const eventPromise = oneEvent(form, 'formDataChange');
    checkboxes[1].focus();
    await sendKeys({ press: 'Space' });
    const event = await eventPromise;
    await nextFrame();
    expect(event.path).to.equal(scope);
    expect(event.value).to.deep.equal([0, false]);
    expect(form.value.preferences.topics).to.deep.equal([0, false]);
    checkboxes[2].click();
    await nextFrame();
    checkboxes[3].click();
    await nextFrame();
    checkboxes[0].click();
    await nextFrame();
    expect(form.value.preferences.topics).to.deep.equal([false, null, '0']);
    expect(checkboxes.map(checkbox => checkbox.checked)).to.deep.equal([false, true, true, true]);
  });

  it('03: keeps unanswered data untouched and uses localized required/minItems/maxItems feedback', async () => {
    const { form, checkboxes, fieldset } = await createForm({ minItems: 1, maxItems: 1 });
    expect(checkboxes.every(checkbox => !checkbox.checked)).to.equal(true);
    expect(form.value.preferences.topics).to.equal(undefined);
    expect(form.validatorState.valid).to.equal(false);
    expect(fieldset.querySelector('.error')).not.to.exist;
    form.forceErrors = true;
    await nextFrame();
    expect(fieldset.getAttribute('aria-invalid')).to.equal('true');
    expect(fieldset.querySelector('.error').textContent).to.include('Bitte');
    expect(form.getFirstInvalid()).to.equal(form);
    checkboxes[0].click();
    await nextFrame();
    expect(form.validatorState.valid).to.equal(true);
    expect(fieldset.querySelector('.error')).not.to.exist;
    checkboxes[1].click();
    await nextFrame();
    expect(form.validatorState.valid).to.equal(false);
    expect(fieldset.querySelector('.error').textContent).to.include('1');
    checkboxes[0].click();
    await nextFrame();
    checkboxes[1].click();
    await nextFrame();
    expect(form.value.preferences.topics).to.deep.equal([]);
    expect(form.validatorState.valid).to.equal(false);
    expect(fieldset.querySelector('.error').textContent).to.include('1');
  });

  it('04: retains the existing distinction between required presence and a non-empty array', async () => {
    const { form, checkboxes } = await createForm({ selected: ['news'] });
    checkboxes[0].click();
    await nextFrame();
    expect(form.value.preferences.topics).to.deep.equal([]);
    expect(form.validatorState.valid).to.equal(true);
  });

  for (const config of [
    { readonly: true },
    { options: { readonly: true } },
    {
      rule: {
        effect: 'DISABLE',
        condition: { scope: '#/properties/preferences', schema: { type: 'object' } },
      },
    },
  ]) {
    it('05: prevents pointer and synthetic edits when disabled or readonly', async () => {
      const { form, checkboxes } = await createForm({ ...config, selected: ['news'] });
      expect(checkboxes.every(checkbox => checkbox.disabled)).to.equal(true);
      checkboxes[0].click();
      checkboxes[1].checked = true;
      checkboxes[1].dispatchEvent(new Event('change', { bubbles: true }));
      await nextFrame();
      expect(form.value.preferences.topics).to.deep.equal(['news']);
    });
  }

  it('06: applies HIDE rules and responds to replacement values', async () => {
    const { form, fieldset } = await createForm({
      rule: {
        effect: 'HIDE',
        condition: { scope: '#/properties/preferences', schema: { type: 'object' } },
      },
    });
    expect(getComputedStyle(fieldset).display).to.equal('none');
    form.uiSchema = { type: 'Control', scope, options: { format: 'checkbox' } };
    form.value = { preferences: { topics: ['events'] } };
    await nextFrame();
    expect(getComputedStyle(fieldset).display).not.to.equal('none');
    expect(
      [...fieldset.querySelectorAll('wa-checkbox')].map(checkbox => checkbox.checked),
    ).to.deep.equal([false, true]);
  });

  it('07: keeps autocomplete as the default multi-select renderer', async () => {
    const { form } = await createForm({ options: { format: undefined } });
    expect(form.shadowRoot.querySelector('owc-autocomplete').multiple).to.equal(true);
    expect(form.shadowRoot.querySelector('wa-checkbox')).not.to.exist;
  });
});
