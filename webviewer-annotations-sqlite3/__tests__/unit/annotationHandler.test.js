/**
 * @jest-environment node
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const bodyParser = require('body-parser');
const annotationHandler = require('../../server/annotationHandler');

// The handler stores data in 'server/xfdf.db' relative to the working directory,
// so the suite runs in a temporary directory to keep the sample database untouched.
// Each test uses its own document ID so the tests do not share rows.
const DB_FILE = path.join('server', 'xfdf.db');

describe('SQLite3 annotation handler', () => {
  const originalCwd = process.cwd();
  let tempDir;
  let server;
  let baseURL;
  let documentId;

  const handlerURL = (id = documentId) =>
    `${baseURL}/server/annotationHandler.js?documentId=${encodeURIComponent(id)}`;

  const saveAnnotation = (annotationId, xfdfString, id) =>
    fetch(handlerURL(id), {
      method: 'POST',
      body: JSON.stringify({ annotationId: `${documentId}-${annotationId}`, xfdfString }),
    });

  const loadAnnotations = async (id) => {
    const response = await fetch(handlerURL(id));
    return { response, rows: response.status === 200 ? await response.json() : null };
  };

  const row = (annotationId, xfdfString) => ({ annotationId: `${documentId}-${annotationId}`, xfdfString });

  beforeAll(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wv-sqlite3-'));
    fs.mkdirSync(path.join(tempDir, 'server'));
    process.chdir(tempDir);

    const app = express();
    app.use(bodyParser.text());
    annotationHandler(app);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    baseURL = `http://127.0.0.1:${server.address().port}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    process.chdir(originalCwd);
    // SQLite may still hold the database file briefly on Windows; the OS cleans the temp folder otherwise.
    fs.rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  beforeEach(() => {
    documentId = expect.getState().currentTestName.replace(/\W+/g, '-');
  });

  it('creates the database file when it does not exist', () => {
    expect(fs.existsSync(DB_FILE)).toBe(true);
  });

  it('reuses an existing database file', async () => {
    await saveAnnotation('a1', '<add>first</add>');

    // Registering the handler again must not wipe out the existing data.
    annotationHandler(express());
    const { rows } = await loadAnnotations();

    expect(rows).toEqual([row('a1', '<add>first</add>')]);
  });

  it('saves annotations and loads them by document ID', async () => {
    expect((await saveAnnotation('a1', '<add>first</add>')).status).toBe(200);
    expect((await saveAnnotation('a2', '<add>second</add>')).status).toBe(200);
    expect((await saveAnnotation('b1', '<add>other</add>', `${documentId}-other`)).status).toBe(200);

    const { response, rows } = await loadAnnotations();

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(rows).toEqual([row('a1', '<add>first</add>'), row('a2', '<add>second</add>')]);
  });

  it('replaces the saved XFDF when an annotation is modified', async () => {
    await saveAnnotation('a1', '<add>first</add>');
    await saveAnnotation('a1', '<modify>updated</modify>');

    const { rows } = await loadAnnotations();

    expect(rows).toEqual([row('a1', '<modify>updated</modify>')]);
  });

  it('escapes single quotes in the XFDF string', async () => {
    const xfdfString = "<add><contents>it's</contents></add>";

    expect((await saveAnnotation('a1', xfdfString)).status).toBe(200);
    const { rows } = await loadAnnotations();

    expect(rows).toEqual([row('a1', xfdfString)]);
  });

  it('removes the annotation row for a delete command', async () => {
    await saveAnnotation('a1', '<add>first</add>');
    await saveAnnotation('a2', '<add>second</add>');

    expect((await saveAnnotation('a1', '<delete>\n<id>a1</id>\n</delete>')).status).toBe(200);
    const { rows } = await loadAnnotations();

    expect(rows).toEqual([row('a2', '<add>second</add>')]);
  });

  it('responds with 500 when the annotation cannot be saved', async () => {
    // An unescaped quote in the annotation ID produces an invalid SQL statement.
    const response = await saveAnnotation("a'1", '<add>first</add>');

    expect(response.status).toBe(500);
  });

  it('responds with 204 when the annotations cannot be loaded', async () => {
    // An unescaped quote in the document ID produces an invalid SQL statement.
    const { response } = await loadAnnotations(`${documentId}'`);

    expect(response.status).toBe(204);
  });
});
