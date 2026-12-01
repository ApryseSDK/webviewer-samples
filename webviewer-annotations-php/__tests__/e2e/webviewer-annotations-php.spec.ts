import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Dialog, type Locator, type Page, type Response } from '@playwright/test';
import type { WebViewerInstance } from '@pdftron/webviewer';

const SAMPLE_PATH = '/client/index.html';
const HANDLER_PATH = '/server/annotationHandler.php';
const DOCUMENT_ID = 'webviewer-demo-1';
// The demo document is downloaded from a remote server, which can take longer than the default timeout.
const DOCUMENT_LOAD_TIMEOUT = 30_000;
const RECTANGLE_TOOL = 'AnnotationCreateRectangle';

// The PHP handler writes the annotations of each document into server/xfdf/<documentId>.xfdf.
const XFDF_FILE = path.resolve(__dirname, '..', '..', 'server', 'xfdf', `${DOCUMENT_ID}.xfdf`);

type WebViewerWindow = Window & { getInstance: (element: Element | null) => WebViewerInstance };

const handlerURL = (documentId: string = DOCUMENT_ID): string =>
  `${HANDLER_PATH}?documentId=${encodeURIComponent(documentId)}`;

const getFirstPage = (page: Page): Locator => page.locator('#pageContainer1');

// The save button is the custom button that the sample appends to the end of the top header.
const getSaveButton = (page: Page): Locator =>
  page.locator('[data-element="default-top-header"] button.CustomButton:not([data-element])');

const gotoSampleApp = async (page: Page): Promise<void> => {
  await page.goto(SAMPLE_PATH);
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });
};

const isSaveResponse = (response: Response): boolean =>
  response.url().includes(handlerURL()) && response.request().method() === 'POST';

// Only rectangles are tracked because the demo document's own link annotations load asynchronously.
const getRectangleIds = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const instance = (window as unknown as WebViewerWindow).getInstance(document.getElementById('viewer'));
    const { annotationManager, Annotations } = instance.Core;
    return annotationManager.getAnnotationsList()
      .filter((annotation) => annotation instanceof Annotations.RectangleAnnotation)
      .map((annotation) => annotation.Id);
  });

const getToolName = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const instance = (window as unknown as WebViewerWindow).getInstance(document.getElementById('viewer'));
    return instance.Core.documentViewer.getToolMode().name;
  });

// Draws a rectangle annotation on the first page with the rectangle tool from the Shapes ribbon.
const drawRectangle = async (page: Page): Promise<string> => {
  const existingIds = await getRectangleIds(page);

  await page.locator('[data-element="toolbarGroup-Shapes"]').click();
  // Opening the ribbon may already select its first tool, and clicking an active tool turns it off,
  // so only click the rectangle tool button until the rectangle tool is the active tool.
  await expect(async () => {
    if (await getToolName(page) !== RECTANGLE_TOOL) {
      await page.locator('[data-element="rectangleToolButton"]').click();
    }
    expect(await getToolName(page)).toBe(RECTANGLE_TOOL);
  }).toPass();

  const box = await getFirstPage(page).boundingBox();
  if (!box) {
    throw new Error('First page is not rendered');
  }
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 3;
  await page.mouse.move(x - 60, y - 40);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 40, { steps: 10 });
  await page.mouse.up();

  await expect.poll(async () => (await getRectangleIds(page)).length).toBe(existingIds.length + 1);
  const newIds = (await getRectangleIds(page)).filter((id) => !existingIds.includes(id));
  return newIds[0];
};

// Clicks the save button and waits for the alert that reports the result.
// Each alert is accepted as soon as it opens, since an open alert blocks the page.
const saveAnnotations = async (page: Page): Promise<void> => {
  const dialogTypes: string[] = [];
  const onDialog = (dialog: Dialog) => {
    dialogTypes.push(dialog.type());
    void dialog.accept();
  };
  page.on('dialog', onDialog);
  const saveResponse = page.waitForResponse(isSaveResponse);

  await getSaveButton(page).click();

  expect((await saveResponse).status()).toBe(200);
  await expect.poll(() => dialogTypes).toEqual(['alert']);
  page.off('dialog', onDialog);
};

let originalXfdf: string | undefined;

// Keep any annotations saved while using the sample, and start every test without saved annotations.
test.beforeAll(() => {
  originalXfdf = fs.existsSync(XFDF_FILE) ? fs.readFileSync(XFDF_FILE, 'utf8') : undefined;
});

test.beforeEach(() => {
  fs.rmSync(XFDF_FILE, { force: true });
});

test.afterAll(() => {
  if (originalXfdf === undefined) {
    fs.rmSync(XFDF_FILE, { force: true });
  } else {
    fs.writeFileSync(XFDF_FILE, originalXfdf);
  }
});

test('WebViewer assets are served as indication webviewer is installed successfully', async ({ page }) => {
  await page.goto(SAMPLE_PATH);

  const webViewerAsset = await page.request.get('/client/lib/webviewer.min.js');
  expect(webViewerAsset.ok()).toBeTruthy();
});

test('renders the demo document and adds the save button to the top header', async ({ page }) => {
  await gotoSampleApp(page);

  await expect(page.locator('#viewer apryse-webviewer')).toBeAttached();
  await expect(getSaveButton(page)).toHaveCount(1);
  await expect(getSaveButton(page)).toBeVisible();
});

test('saves the annotations to an XFDF file when the save button is clicked', async ({ page }) => {
  await gotoSampleApp(page);
  const annotationId = await drawRectangle(page);

  await saveAnnotations(page);

  expect(fs.readFileSync(XFDF_FILE, 'utf8')).toContain(annotationId);
  const response = await page.request.get(handlerURL());
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/xml');
  expect(await response.text()).toContain(annotationId);
});

test('loads the saved annotations when the page is reloaded', async ({ page }) => {
  // Known issue: with WebViewer 12 the sample creates the viewer with WebViewer() (web component),
  // which does not call the documentXFDFRetriever option, so saved annotations are not loaded back.
  // Remove this line once the sample loads the saved XFDF again.
  test.fail();

  await gotoSampleApp(page);
  const annotationId = await drawRectangle(page);
  await saveAnnotations(page);

  await page.reload();
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });

  await expect.poll(() => getRectangleIds(page)).toContain(annotationId);
});

test('does not save annotations that were not saved with the save button', async ({ page }) => {
  await gotoSampleApp(page);
  const annotationId = await drawRectangle(page);

  await page.reload();
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });

  await expect.poll(() => getRectangleIds(page)).not.toContain(annotationId);
  expect(fs.existsSync(XFDF_FILE)).toBe(false);
});

test.describe('annotation handler', () => {
  test('responds with 204 when the document has no saved annotations', async ({ request }) => {
    const response = await request.get(handlerURL());

    expect(response.status()).toBe(204);
  });

  test('rejects document IDs with unsafe characters', async ({ request }) => {
    for (const documentId of ['../webviewer-demo-1', 'webviewer demo', '']) {
      expect((await request.get(handlerURL(documentId))).status()).toBe(400);
      expect((await request.post(handlerURL(documentId), { data: '<xfdf />' })).status()).toBe(400);
    }
  });

  test('responds with 500 when nothing could be written', async ({ request }) => {
    // file_put_contents returns 0 bytes written for an empty body, which the handler treats as a failure.
    const response = await request.post(handlerURL(), { data: '' });

    expect(response.status()).toBe(500);
  });
});
