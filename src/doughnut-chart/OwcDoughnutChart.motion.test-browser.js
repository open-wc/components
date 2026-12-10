import { expect, fixture, html, nextFrame, waitUntil } from '@open-wc/testing';
import { sendKeys, sendMouse } from '@web/test-runner-commands';
import { category, chartFixture, pixel } from './doughnut.test-browser.helpers.js';

const data = share => [category('a', share), category('b', 100 - share, '#0000ff')];
const path = chart => chart.shadowRoot.querySelector('button').style.clipPath;
const motion = matchMedia('(prefers-reduced-motion: no-preference)').matches;
const withMotion = motion ? it : it.skip;

describe('automatic doughnut value transitions', () => {
  withMotion(
    'reveals the ring through intermediate geometry on its first visible render',
    async () => {
      const chart = await fixture(
        html`<owc-doughnut-chart
          style="width: 320px"
          .categories=${data(25)}
        ></owc-doughnut-chart>`,
      );
      await waitUntil(() => chart.getBoundingClientRect().height > 50);
      const initial = path(chart);
      await nextFrame();
      await nextFrame();
      expect(path(chart)).not.to.equal(initial);
      await waitUntil(() => pixel(chart, 0.22, 0.22)[2] === 255);
      expect(pixel(chart, 0.78, 0.22)).to.deep.equal([255, 0, 0, 255]);
    },
  );

  it('emphasizes a hovered slice and keeps its drawn extension clickable', async () => {
    const icon =
      'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="16" height="16"%3E%3Ccircle cx="8" cy="8" r="5" fill="white"/%3E%3C/svg%3E';
    const chart = await chartFixture([
      category('a', 25, '#ff0000', { icon }),
      category('b', 75, '#0000ff'),
    ]);
    const canvas = chart.shadowRoot.querySelector('canvas').getBoundingClientRect();
    const move = async radius => {
      await sendMouse({
        type: 'move',
        position: [
          Math.round(canvas.left + 160 + radius / Math.SQRT2),
          Math.round(canvas.top + 160 - radius / Math.SQRT2),
        ],
      });
    };
    const outer = (160 + 150 / Math.SQRT2) / 320;
    const top = 1 - outer;
    expect(pixel(chart, outer, top)[3]).to.equal(0);
    try {
      await move(126);
      if (motion) {
        await waitUntil(() => pixel(chart, outer, top)[3] === 255);
        // The icon's new center lies beyond its original white circle.
        await waitUntil(() => pixel(chart, 257 / 320, 63 / 320)[1] > 200);
        const activations = [];
        chart.addEventListener('category-activate', event =>
          activations.push(event.detail.categoryId),
        );
        await sendMouse({
          type: 'click',
          position: [
            Math.round(canvas.left + 160 + 150 / Math.SQRT2),
            Math.round(canvas.top + 160 - 150 / Math.SQRT2),
          ],
        });
        expect(activations).to.deep.equal(['a']);
      } else {
        await waitUntil(() => pixel(chart, 0.78, 0.22)[0] < 255);
        expect(pixel(chart, outer, top)[3]).to.equal(0);
      }
    } finally {
      await sendMouse({ type: 'move', position: [0, 0] });
    }
    await waitUntil(() => pixel(chart, outer, top)[3] === 0);
  });

  it('uses the same emphasis for keyboard focus', async () => {
    const chart = await chartFixture(data(25));
    const before = document.createElement('button');
    chart.before(before);
    const outer = (160 + 150 / Math.SQRT2) / 320;
    try {
      before.focus();
      await sendKeys({ press: 'Tab' });
      expect(chart.shadowRoot.activeElement).to.equal(chart.shadowRoot.querySelector('button'));
      if (motion) {
        await waitUntil(() => pixel(chart, outer, 1 - outer)[3] === 255);
      } else {
        await waitUntil(() => pixel(chart, 0.78, 0.22)[0] < 255);
        expect(pixel(chart, outer, 1 - outer)[3]).to.equal(0);
      }
    } finally {
      before.remove();
    }
  });

  it('moves an outer amount and its leader with the hovered slice', async () => {
    const chart = await chartFixture(data(25));
    chart.style.width = '480px';
    await waitUntil(
      () =>
        chart.shadowRoot.querySelector('canvas').clientWidth === 480 &&
        getComputedStyle(chart.shadowRoot.querySelector('[part="amount"]')).visibility ===
          'visible',
    );
    await nextFrame();
    const amounts = [...chart.shadowRoot.querySelectorAll('[part="amount"]')];
    const initial = amounts.map(amount => amount.getBoundingClientRect());
    const canvas = chart.shadowRoot.querySelector('canvas').getBoundingClientRect();
    try {
      await sendMouse({
        type: 'move',
        position: [
          Math.round(canvas.left + 240 + 126 / Math.SQRT2),
          Math.round(canvas.top + 160 - 126 / Math.SQRT2),
        ],
      });
      if (motion) {
        await waitUntil(() => amounts[0].getBoundingClientRect().left > initial[0].left + 8);
        expect(amounts[0].getBoundingClientRect().top).to.be.closeTo(
          initial[0].top - 11.52 / Math.SQRT2,
          0.5,
        );
        const leader = chart.shadowRoot.querySelector('.leaders svg').getBoundingClientRect();
        expect(leader.left).to.be.closeTo(canvas.left + 11.52 / Math.SQRT2, 0.5);
        expect(leader.top).to.be.closeTo(canvas.top - 11.52 / Math.SQRT2, 0.5);
      } else {
        await waitUntil(() => pixel(chart, (240 + 89) / 480, 71 / 320)[0] < 255);
        expect(amounts[0].getBoundingClientRect().left).to.equal(initial[0].left);
        expect(amounts[0].getBoundingClientRect().top).to.equal(initial[0].top);
      }
      expect(amounts[1].getBoundingClientRect().left).to.equal(initial[1].left);
      expect(amounts[1].getBoundingClientRect().top).to.equal(initial[1].top);
    } finally {
      await sendMouse({ type: 'move', position: [0, 0] });
    }
    await waitUntil(
      () => Math.abs(amounts[0].getBoundingClientRect().left - initial[0].left) < 0.1,
    );
  });

  (motion ? it.skip : it)(
    'renders the complete ring on its first paint with reduced motion',
    async () => {
      const chart = await fixture(
        html`<owc-doughnut-chart
          style="width: 320px"
          .categories=${data(25)}
        ></owc-doughnut-chart>`,
      );
      await waitUntil(() => chart.getBoundingClientRect().height > 50);
      const initial = path(chart);
      expect(pixel(chart, 0.22, 0.22)).to.deep.equal([0, 0, 255, 255]);
      await nextFrame();
      await nextFrame();
      expect(path(chart)).to.equal(initial);
    },
  );

  withMotion('eases through intermediate geometry to the exact destination', async () => {
    const chart = await chartFixture(data(25));
    const destination = await chartFixture(data(75));
    const initial = path(chart);
    const target = path(destination);
    chart.categories = data(75);
    await chart.updateComplete;
    expect(path(chart)).to.equal(initial);
    expect(chart.shadowRoot.querySelector('[part="amount"]').textContent).to.equal('75 units');
    await waitUntil(() => path(chart) !== initial);
    expect(path(chart)).not.to.equal(target);
    await waitUntil(() => path(chart) === target);
    await nextFrame();
    expect(pixel(chart, 0.78, 0.78)).to.deep.equal([255, 0, 0, 255]);
    expect(chart.querySelector('strong').textContent).to.equal('100 units');
  });

  withMotion('retargets from the current position and preserves focus', async () => {
    const chart = await chartFixture(data(25));
    const destination = await chartFixture(data(10));
    const button = chart.shadowRoot.querySelector('button');
    button.focus();
    const initial = path(chart);
    chart.categories = data(75);
    await waitUntil(() => path(chart) !== initial);
    const intermediate = path(chart);
    chart.categories = data(10);
    await chart.updateComplete;
    expect(path(chart)).to.equal(intermediate);
    expect(chart.shadowRoot.activeElement).to.equal(button);
    await waitUntil(() => path(chart) === path(destination));
  });

  withMotion('shrinks a share to zero and grows it back with the same category IDs', async () => {
    const chart = await chartFixture(data(25));
    const initial = path(chart);
    chart.categories = data(0);
    await chart.updateComplete;
    expect(path(chart)).to.equal(initial);
    await waitUntil(() => chart.shadowRoot.querySelectorAll('button').length === 1);
    chart.categories = data(25);
    await chart.updateComplete;
    expect(chart.shadowRoot.querySelectorAll('button')).to.have.length(2);
    expect(path(chart)).not.to.equal(initial);
    await waitUntil(() => path(chart) === initial);
  });

  withMotion('cancels motion on disconnect and reconnects at the latest values', async () => {
    const chart = await chartFixture(data(25));
    const destination = await chartFixture(data(75));
    const parent = chart.parentElement;
    chart.categories = data(75);
    await nextFrame();
    chart.remove();
    await chart.updateComplete;
    parent.append(chart);
    await waitUntil(() => chart.shadowRoot.querySelector('button'));
    await waitUntil(() => chart.getBoundingClientRect().height > 50);
    expect(path(chart)).to.equal(path(destination));
  });

  it('applies structural changes and known-zero states immediately', async () => {
    const chart = await chartFixture(data(25));
    chart.categories = [category('replacement', 100)];
    await chart.updateComplete;
    expect(chart.shadowRoot.querySelectorAll('button')).to.have.length(1);
    expect(chart.shadowRoot.querySelector('button').dataset.categoryId).to.equal('replacement');
    chart.categories = [category('replacement', 0)];
    await chart.updateComplete;
    expect(chart.shadowRoot.querySelector('button')).to.equal(null);
    expect(chart.shadowRoot.querySelector('.neutral')).not.to.equal(null);
  });

  (motion ? it.skip : it)('uses destination geometry immediately with reduced motion', async () => {
    const chart = await chartFixture(data(25));
    const destination = await chartFixture(data(75));
    chart.categories = data(75);
    await chart.updateComplete;
    expect(path(chart)).to.equal(path(destination));
  });
});
