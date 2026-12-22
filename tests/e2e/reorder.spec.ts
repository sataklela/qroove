import { expect, test, type Page } from '@playwright/test';

/** Each row's wheel must show the number it stands for, wherever the row has been moved. */
async function wheelsAgree(page: Page, order: string[], label: string) {
  await page.waitForTimeout(400); // smooth scrolling comes to rest
  const rows = await page.locator('.genre-row').evaluateAll((els) =>
    els.map((el) => {
      const w = el.querySelector<HTMLElement>('.wheel-scroll')!;
      return {
        name: el.querySelector('.genre-name .label-full, .genre-name')!.textContent,
        shown: Math.round(w.scrollLeft / 38) + 1,
        value: Number(w.getAttribute('aria-valuenow')),
      };
    }),
  );
  expect(
    rows.map((r) => `${r.name} ${r.value}`),
    label,
  ).toEqual(order);
  expect(
    rows.map((r) => r.shown),
    `${label}: the numbers in view`,
  ).toEqual(rows.map((r) => r.value));
}

test('a row keeps its number when it is moved by grip, by button or on the bar', async ({
  page,
}) => {
  await page.goto('/new');
  const wheel = (name: string) =>
    page.getByRole('spinbutton', { name: `${name}: songs in a row`, exact: true });
  const NL = 'Non-Latin salsa-compatible';
  const BNL = 'Non-Latin bachata-compatible';
  await wheel('Salsa').press('End');
  await wheel('Bachata').press('ArrowRight');
  await wheelsAgree(page, ['Salsa 3', `${NL} 1`, 'Bachata 2', `${BNL} 1`], 'as set');

  const grip = page.locator('.genre-row .grip').first();
  await grip.scrollIntoViewIfNeeded();
  await grip.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const g = (await grip.boundingBox())!;
  const x = g.x + g.width / 2;
  await page.mouse.move(x, g.y + 20);
  await page.mouse.down();
  await page.mouse.move(x, g.y + 160, { steps: 6 });
  await page.mouse.up();
  await wheelsAgree(page, [`${NL} 1`, 'Bachata 2', 'Salsa 3', `${BNL} 1`], 'grip');

  await page.getByRole('button', { name: 'Move Salsa up' }).press('Enter');
  await wheelsAgree(page, [`${NL} 1`, 'Salsa 3', 'Bachata 2', `${BNL} 1`], 'button');

  const part = page.getByRole('button', { name: /^Part 1 of 1/ });
  await part.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const b = (await part.boundingBox())!;
  await page.mouse.move(b.x + 40, b.y + b.height * 0.4); // the second colour: Salsa
  await page.mouse.down();
  await page.waitForTimeout(350);
  await page.mouse.move(b.x + 40, b.y + b.height * 0.95, { steps: 6 });
  await page.mouse.up();
  await wheelsAgree(page, [`${NL} 1`, 'Bachata 2', `${BNL} 1`, 'Salsa 3'], 'bar');
});
