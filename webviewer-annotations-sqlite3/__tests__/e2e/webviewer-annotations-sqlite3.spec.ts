import { expect, test, type Frame, type FrameLocator, type Page, type Response } from '@playwright/test';
import type { WebViewerInstance } from '@pdftron/webviewer';

const SAMPLE_PATH = '/client/index.html';
const HANDLER_PATH = '/server/annotationHandler.js';
const DOCUMENT_ID = 'webviewer-demo-1';
// The demo document is downloaded from a remote server, which can take longer than the default timeout.
const DOCUMENT_LOAD_TIMEOUT = 30_000;
const RECTANGLE_TOOL = 'AnnotationCreateRectangle';

type AnnotationRow = { annotationId: string; xfdfString: string };

// WebViewer.Iframe renders the UI inside an iframe in the #viewer element.
const getViewerFrame = (page: Page): FrameLocator => page.frameLocator('#viewer iframe');

const getFirstPage = (page: Page) => getViewerFrame(page).locator('#pageContainer1');

const getViewerFrameHandle = (page: Page): Frame => {
  const frame = page.frames().find((candidate) => candidate.url().includes('/client/lib/ui/'));
  if (!frame) {
    throw new Error('WebViewer iframe not found');
  }
  return frame;
};

const gotoSampleApp = async (page: Page): Promise<void> => {
  await page.goto(SAMPLE_PATH);
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });
};

const isSaveResponse = (response: Response): boolean =>
  response.url().includes(`${HANDLER_PATH}?documentId=${DOCUMENT_ID}`) && response.request().method() === 'POST';

// Only rectangles are tracked because the demo document's own link annotations load asynchronously.
const getAnnotationIds = (page: Page): Promise<string[]> =>
  getViewerFrameHandle(page).evaluate(() => {
    const { instance } = window as unknown as { instance: WebViewerInstance };
    const { annotationManager, Annotations } = instance.Core;
    return annotationManager.getAnnotationsList()
      .filter((annotation) => annotation instanceof Annotations.RectangleAnnotation)
      .map((annotation) => annotation.Id);
  });

const getSelectedAnnotationIds = (page: Page): Promise<string[]> =>
  getViewerFrameHandle(page).evaluate(() => {
    const { instance } = window as unknown as { instance: WebViewerInstance };
    return instance.Core.annotationManager.getSelectedAnnotations().map((annotation) => annotation.Id);
  });

const getToolName =(page: Page): Promise<string> =>
  getViewerFrameHandle(page).evaluate(() => {
    const { instance } = window as unknown as { instance: WebViewerInstance };
    return instance.Core.documentViewer.getToolMode().name;
  });

const getSavedRows = async (page: Page): Promise<AnnotationRow[]> => {
  const response = await page.request.get(`${HANDLER_PATH}?documentId=${DOCUMENT_ID}`);
  expect(response.status()).toBe(200);
  return response.json();
};

const getPageCenter = async (page: Page): Promise<{ x: number; y: number }> => {
  const box = await getFirstPage(page).boundingBox();
  if (!box) {
    throw new Error('First page is not rendered');
  }
  return { x: box.x + box.width / 2, y: box.y + box.height / 3 };
};

// Draws a rectangle annotation on the first page with the rectangle tool from the Shapes ribbon.
const drawRectangle = async (page: Page): Promise<string> => {
  const frame = getViewerFrame(page);
  const existingIds = await getAnnotationIds(page);

  await frame.locator('[data-element="toolbarGroup-Shapes"]').click();
  // Opening the ribbon may already select its first tool, and clicking an active tool turns it off,
  // so only click the rectangle tool button until the rectangle tool is the active tool.
  await expect(async () => {
    if (await getToolName(page) !== RECTANGLE_TOOL) {
      await frame.locator('[data-element="rectangleToolButton"]').click();
    }
    expect(await getToolName(page)).toBe(RECTANGLE_TOOL);
  }).toPass();

  const { x, y } = await getPageCenter(page);
  const saveResponse = page.waitForResponse(isSaveResponse);
  await page.mouse.move(x - 60, y - 40);
  await page.mouse.down();
  await page.mouse.move(x + 60, y + 40, { steps: 10 });
  await page.mouse.up();
  expect((await saveResponse).status()).toBe(200);

  const ids = await getAnnotationIds(page);
  const newIds = ids.filter((id) => !existingIds.includes(id));
  expect(newIds).toHaveLength(1);
  return newIds[0];
};

// Start every test with an empty database by sending a delete command for each saved annotation,
// the same way the client does when an annotation is deleted.
test.beforeEach(async ({ page }) => {
  for (const row of await getSavedRows(page)) {
    const response = await page.request.post(`${HANDLER_PATH}?documentId=${DOCUMENT_ID}`, {
      headers: { 'Content-Type': 'text/plain' },
      data: JSON.stringify({ annotationId: row.annotationId, xfdfString: `<delete><id>${row.annotationId}</id></delete>` }),
    });
    expect(response.status()).toBe(200);
  }
  expect(await getSavedRows(page)).toEqual([]);
});

test('WebViewer assets are served as indication webviewer is installed successfully', async ({ page }) => {
  await page.goto(SAMPLE_PATH);

  const webViewerAsset = await page.request.get('/client/lib/webviewer.min.js');
  expect(webViewerAsset.ok()).toBeTruthy();
});

test('renders the demo document inside the WebViewer iframe', async ({ page }) => {
  await gotoSampleApp(page);

  await expect(page.locator('#viewer iframe')).toBeVisible();
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });
  await expect(getViewerFrame(page).locator('[data-element="toolbarGroup-Shapes"]')).toBeVisible();
});

test('saves a new annotation to the database as soon as it is drawn', async ({ page }) => {
  await gotoSampleApp(page);

  const annotationId = await drawRectangle(page);

  const rows = await getSavedRows(page);
  const savedRow = rows.find((row) => row.annotationId === annotationId);
  expect(savedRow).toBeDefined();
  expect(savedRow?.xfdfString).toContain(annotationId);
});

test('loads the saved annotations from the database when the page is reloaded', async ({ page }) => {
  await gotoSampleApp(page);
  const annotationId = await drawRectangle(page);

  const loadResponse = page.waitForResponse((response) =>
    response.url().includes(HANDLER_PATH) && response.request().method() === 'GET');
  await page.reload();
  expect((await loadResponse).status()).toBe(200);
  await expect(getFirstPage(page)).toBeVisible({ timeout: DOCUMENT_LOAD_TIMEOUT });

  await expect.poll(() => getAnnotationIds(page)).toContain(annotationId);
});

test('removes a deleted annotation from the database', async ({ page }) => {
  await gotoSampleApp(page);
  const annotationId = await drawRectangle(page);

  // Select the new annotation by clicking just inside its border with the edit tool, then delete it with the keyboard.
  await getViewerFrame(page).locator('[data-element="annotationEditToolButton"]').click();
  const { x, y } = await getPageCenter(page);
  await page.mouse.click(x + 58, y);
  await expect.poll(() => getSelectedAnnotationIds(page)).toEqual([annotationId]);

  const deleteResponse = page.waitForResponse(isSaveResponse);
  await page.keyboard.press('Delete');
  expect((await deleteResponse).status()).toBe(200);

  await expect.poll(() => getAnnotationIds(page)).not.toContain(annotationId);
  const rows = await getSavedRows(page);
  expect(rows.map((row) => row.annotationId)).not.toContain(annotationId);
});
