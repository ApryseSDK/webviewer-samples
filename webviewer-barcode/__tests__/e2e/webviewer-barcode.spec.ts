import { expect, test, type Dialog, type Locator, type Page } from '@playwright/test';
import type { WebViewerInstance } from '@pdftron/webviewer';

const QR_VALUE = 'webviewer-barcode-e2e';
const CODE128_VALUE = 'WV-12345';
// The demo document is downloaded from a remote server and WebViewer loads the full API first.
const DOCUMENT_LOAD_TIMEOUT = 30_000;

// Position and size of the stamp added by the Barcode component, in page coordinates.
const STAMP = { X: 100, Y: 250, Width: 300 };
const QR_STAMP_HEIGHT = 300;

type WebViewerWindow = Window & { getInstance: (element: Element | null) => WebViewerInstance };

const getFirstPage = (page: Page): Locator => page.locator('#pageContainer1');

const getGenerator = (page: Page) => {
  const container = page.locator('.barcodeContainer');
  const inputs = container.locator('input');
  const buttons = container.locator('button');
  const errors = container.locator('.error');
  return {
    container,
    formatSelect: container.locator('#barcodeType'),
    barcodeInput: inputs.nth(0),
    qrInput: inputs.nth(1),
    stampBarcodeButton: buttons.nth(0),
    generateQrButton: buttons.nth(1),
    stampQrButton: buttons.nth(2),
    barcodeError: errors.nth(0),
    qrError: errors.nth(1),
    barcodeCanvas: container.locator('.barcodeCanvas'),
    qrCanvas: container.locator('.qrCanvas'),
  };
};

// The sample adds the snipping tool and the flatten button to the grouped items of the Edit ribbon.
const getSnipToolButton = (page: Page): Locator => page.locator('[data-element="editGroupedItems"] button.ToolButton');

const getFlattenButton = (page: Page): Locator => page.locator('[data-element="editGroupedItems"] [data-element="customButton"]');

const gotoSampleApp = async (page: Page): Promise<void> => {
  await page.goto('/');
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });
  await expect(getFlattenButton(page)).toBeVisible();
};

const getStampCount = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const instance = (window as unknown as WebViewerWindow).getInstance(document.querySelector('.webviewer'));
    const { annotationManager, Annotations } = instance.Core;
    return annotationManager.getAnnotationsList()
      .filter((annotation) => annotation instanceof Annotations.StampAnnotation).length;
  });

const getZoomLevel = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const instance = (window as unknown as WebViewerWindow).getInstance(document.querySelector('.webviewer'));
    return instance.Core.documentViewer.getZoomLevel();
  });

// A canvas has been drawn on when it contains at least one non-transparent pixel.
const isCanvasDrawn = (canvas: Locator): Promise<boolean> =>
  canvas.evaluate((element: HTMLCanvasElement) => {
    if (!element.width || !element.height) {
      return false;
    }
    const { data } = element.getContext('2d')!.getImageData(0, 0, element.width, element.height);
    return data.some((value, index) => index % 4 === 3 && value !== 0);
  });

// Collects the messages of the alerts shown by the sample, accepting each one so the page is not blocked.
const collectAlerts = (page: Page): string[] => {
  const messages: string[] = [];
  page.on('dialog', (dialog: Dialog) => {
    if (dialog.type() === 'alert') {
      messages.push(dialog.message());
    }
    void dialog.accept();
  });
  return messages;
};

const stampQrCode = async (page: Page, value: string): Promise<void> => {
  const generator = getGenerator(page);
  await generator.qrInput.fill(value);
  await generator.generateQrButton.click();
  await expect.poll(() => isCanvasDrawn(generator.qrCanvas)).toBe(true);

  const stampCount = await getStampCount(page);
  await generator.stampQrButton.click();
  await expect.poll(() => getStampCount(page)).toBe(stampCount + 1);
};

const flattenAnnotations = async (page: Page): Promise<void> => {
  await getFlattenButton(page).click();
  await expect.poll(() => getStampCount(page)).toBe(0);
};

// Draws a snipping rectangle around a stamp that the sample placed on the first page.
const snipStamp = async (page: Page, stampHeight: number): Promise<void> => {
  await getSnipToolButton(page).click();

  const box = await getFirstPage(page).boundingBox();
  if (!box) {
    throw new Error('First page is not rendered');
  }
  const zoom = await getZoomLevel(page);
  const margin = 10;
  const left = box.x + (STAMP.X - margin) * zoom;
  const top = box.y + (STAMP.Y - margin) * zoom;
  const right = box.x + (STAMP.X + STAMP.Width + margin) * zoom;
  const bottom = box.y + (STAMP.Y + stampHeight + margin) * zoom;

  await page.mouse.move(left, top);
  await page.mouse.down();
  await page.mouse.move(right, bottom, { steps: 10 });
  await page.mouse.up();
};

test('WebViewer assets are served as indication webviewer is installed successfully', async ({ page }) => {
  await page.goto('/');

  const webViewerCoreAsset = await page.request.get('/webviewer/lib/core/webviewer-core.min.js');
  expect(webViewerCoreAsset.ok()).toBeTruthy();
});

test('renders the document, the custom tools and the barcode generator', async ({ page }) => {
  await gotoSampleApp(page);

  await expect(page.locator('.container .webviewer apryse-webviewer')).toBeAttached();
  await expect(getSnipToolButton(page)).toBeVisible();
  await expect(getFlattenButton(page)).toBeVisible();

  const generator = getGenerator(page);
  await expect(generator.container).toBeVisible();
  await expect(generator.formatSelect).toHaveValue('CODE128');
  await expect(generator.barcodeError).toBeEmpty();
  await expect(generator.qrError).toBeEmpty();
});

test('draws a barcode as the value is typed', async ({ page }) => {
  await gotoSampleApp(page);
  const generator = getGenerator(page);

  await generator.barcodeInput.fill(CODE128_VALUE);

  await expect.poll(() => isCanvasDrawn(generator.barcodeCanvas)).toBe(true);
  await expect(generator.barcodeError).toBeEmpty();
});

test('shows an error for a value that is invalid for the selected format', async ({ page }) => {
  await gotoSampleApp(page);
  const generator = getGenerator(page);

  await generator.formatSelect.selectOption('EAN13');
  await generator.barcodeInput.fill('not-a-number');
  await expect(generator.barcodeError).not.toBeEmpty();

  await generator.barcodeInput.fill('5901234123457');
  await expect(generator.barcodeError).toBeEmpty();
  await expect.poll(() => isCanvasDrawn(generator.barcodeCanvas)).toBe(true);
});

test('requires a value before generating a QR code', async ({ page }) => {
  await gotoSampleApp(page);
  const generator = getGenerator(page);

  await generator.generateQrButton.click();
  await expect(generator.qrError).not.toBeEmpty();
  expect(await isCanvasDrawn(generator.qrCanvas)).toBe(false);

  await generator.qrInput.fill(QR_VALUE);
  await expect(generator.qrError).toBeEmpty();
  await generator.generateQrButton.click();
  await expect.poll(() => isCanvasDrawn(generator.qrCanvas)).toBe(true);
});

test('stamps the barcode and the QR code on the document', async ({ page }) => {
  await gotoSampleApp(page);
  const generator = getGenerator(page);

  await generator.barcodeInput.fill(CODE128_VALUE);
  await expect.poll(() => isCanvasDrawn(generator.barcodeCanvas)).toBe(true);
  await generator.stampBarcodeButton.click();
  await expect.poll(() => getStampCount(page)).toBe(1);

  await stampQrCode(page, QR_VALUE);
  expect(await getStampCount(page)).toBe(2);
});

test('flattens the stamped codes into the document', async ({ page }) => {
  await gotoSampleApp(page);
  await stampQrCode(page, QR_VALUE);

  await flattenAnnotations(page);
});

test('reads a flattened QR code back with the snipping tool', async ({ page }) => {
  const alerts = collectAlerts(page);
  await gotoSampleApp(page);
  await stampQrCode(page, QR_VALUE);
  await flattenAnnotations(page);

  await snipStamp(page, QR_STAMP_HEIGHT);

  await expect.poll(() => alerts).toHaveLength(1);
  expect(alerts[0]).toContain(QR_VALUE);
  // The snipping rectangle is removed once the code has been read.
  await expect.poll(() => page.evaluate(() => {
    const instance = (window as unknown as WebViewerWindow).getInstance(document.querySelector('.webviewer'));
    return instance.Core.annotationManager.getAnnotationsList()
      .filter((annotation) => annotation instanceof instance.Core.Annotations.RectangleAnnotation).length;
  })).toBe(0);
});
