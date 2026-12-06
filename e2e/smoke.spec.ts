import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { deflateSync } from 'node:zlib';

test('built fallback flow is accessible', async ({ page }) => {
  const cspErrors: string[] = [];
  page.on('console', (message) => {
    if (
      message.type() === 'error' &&
      /content security policy|blocked by CSP/i.test(message.text())
    ) {
      cspErrors.push(message.text());
    }
  });

  await page.goto('/');
  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Turn the loose ends into a clear next step.',
    }),
  ).toBeVisible();
  const initialAxe = await new AxeBuilder({ page }).analyze();
  expect(initialAxe.violations).toEqual([]);

  await page
    .getByLabel('Add a photo, recording, or PDF (optional)')
    .setInputFiles({
      name: 'smoke.png',
      mimeType: 'image/png',
      buffer: createPng(),
    });
  const preview = page.getByRole('img', { name: 'Preview of smoke.png' });
  await expect(preview).toBeVisible();
  await expect
    .poll(() =>
      preview.evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0);

  await page
    .getByRole('button', { name: 'Panicked emergency transcript' })
    .click();
  await expect(
    page.getByRole('textbox', { name: 'Describe the situation' }),
  ).toHaveValue(/smoke coming from the apartment/);
  await page.getByRole('button', { name: 'Create my action card' }).click();

  const resultHeading = page.getByRole('heading', {
    level: 2,
    name: 'A clear next step',
  });
  await expect(resultHeading).toBeFocused();
  await expect(page.getByText('the safety-first backup')).toBeVisible();

  for (const width of [640, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const layout = await page.evaluate(() => {
      const viewportWidth = document.documentElement.clientWidth;
      const overflowingElements = Array.from(
        document.querySelectorAll<HTMLElement>('*'),
      )
        .filter(
          (element) => element.getBoundingClientRect().right > viewportWidth,
        )
        .slice(0, 5)
        .map((element) => ({
          tag: element.tagName,
          className: element.className,
          right: element.getBoundingClientRect().right,
          width: element.getBoundingClientRect().width,
        }));

      return {
        viewportWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth,
        overflowingElements,
      };
    });
    expect(
      Math.max(layout.documentWidth, layout.bodyWidth),
      `Horizontal overflow at ${width}px: ${JSON.stringify(layout)}`,
    ).toBeLessThanOrEqual(layout.viewportWidth);
  }
  await page.setViewportSize({ width: 1280, height: 720 });

  const pageAxe = await new AxeBuilder({ page }).analyze();
  expect(pageAxe.violations).toEqual([]);
  const resultAxe = await new AxeBuilder({ page })
    .include('.result-card')
    .analyze();
  expect(resultAxe.violations).toEqual([]);

  const emergencyRadio = page.getByRole('radio', { name: 'Emergency' });
  const crisisRadio = page.getByRole('radio', { name: 'Crisis' });
  await emergencyRadio.focus();
  await page.keyboard.press('ArrowRight');
  await expect(crisisRadio).toBeFocused();
  await expect(crisisRadio).toBeChecked();
  await page.keyboard.press('ArrowLeft');
  await expect(emergencyRadio).toBeFocused();
  await expect(emergencyRadio).toBeChecked();

  expect(cspErrors).toEqual([]);
});

function createPng(): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0);
  header.writeUInt32BE(1, 4);
  header[8] = 8;
  header[9] = 2;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    createPngChunk('IHDR', header),
    createPngChunk('IDAT', deflateSync(Buffer.from([0, 32, 96, 160]))),
    createPngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createPngChunk(type: string, data: Buffer): Buffer {
  const typeBytes = Buffer.from(type);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  typeBytes.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(
    crc32(Buffer.concat([typeBytes, data])),
    chunk.length - 4,
  );
  return chunk;
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}
