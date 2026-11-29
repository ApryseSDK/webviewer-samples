// The client script uses the global WebViewer from lib/webviewer.min.js, so a mock
// is installed on globalThis since the real library needs a browser and static assets.
const DOCUMENT_ID = 'webviewer-demo-1';
const HANDLER_URL = `/server/annotationHandler.js?documentId=${DOCUMENT_ID}`;

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

const createMockInstance = () => {
  const listeners = {};
  const annotationManager = {
    addEventListener: jest.fn((eventName, callback) => {
      listeners[eventName] = callback;
    }),
    exportAnnotationCommand: jest.fn(() => Promise.resolve('<xfdf-command />')),
  };

  return {
    listeners,
    annotationManager,
    Core: {
      documentViewer: {
        getAnnotationManager: jest.fn(() => annotationManager),
      },
    },
  };
};

const createResponse = (status, body = '') => ({
  status,
  text: jest.fn(() => Promise.resolve(body)),
});

const loadSample = async (instance) => {
  globalThis.WebViewer = { Iframe: jest.fn(() => Promise.resolve(instance)) };
  jest.isolateModules(() => {
    require('../../client/index.js');
  });
  await flushPromises();
};

describe('WebViewer annotations SQLite3 client', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="viewer"></div>';
    globalThis.fetch = jest.fn();
  });

  afterEach(() => {
    delete globalThis.WebViewer;
    delete globalThis.fetch;
  });

  it('initializes WebViewer in an iframe inside the viewer element', async () => {
    await loadSample(createMockInstance());

    expect(globalThis.WebViewer.Iframe).toHaveBeenCalledTimes(1);
    expect(globalThis.WebViewer.Iframe).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'lib',
        initialDoc: 'https://pdftron.s3.amazonaws.com/downloads/pl/demo.pdf',
        documentXFDFRetriever: expect.any(Function),
      }),
      document.getElementById('viewer'),
    );
  });

  it('retrieves the saved XFDF strings for the document from the server', async () => {
    await loadSample(createMockInstance());
    const rows = [
      { annotationId: 'a1', xfdfString: '<xfdf-1 />' },
      { annotationId: 'a2', xfdfString: '<xfdf-2 />' },
    ];
    globalThis.fetch.mockResolvedValue(createResponse(200, JSON.stringify(rows)));

    const [options] = globalThis.WebViewer.Iframe.mock.calls[0];
    const xfdfStrings = await options.documentXFDFRetriever();

    expect(globalThis.fetch).toHaveBeenCalledWith(HANDLER_URL, { method: 'GET' });
    expect(xfdfStrings).toEqual(['<xfdf-1 />', '<xfdf-2 />']);
  });

  it('does not read the response body when loading fails', async () => {
    await loadSample(createMockInstance());
    const response = createResponse(204);
    globalThis.fetch.mockResolvedValue(response);

    const [options] = globalThis.WebViewer.Iframe.mock.calls[0];
    options.documentXFDFRetriever();
    await flushPromises();

    expect(globalThis.fetch).toHaveBeenCalledWith(HANDLER_URL, { method: 'GET' });
    expect(response.text).not.toHaveBeenCalled();
  });

  it('ignores annotation changes caused by importing', async () => {
    const instance = createMockInstance();
    await loadSample(instance);

    instance.listeners.annotationChanged([{ Id: 'a1' }], 'add', { imported: true });
    await flushPromises();

    expect(instance.annotationManager.exportAnnotationCommand).not.toHaveBeenCalled();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it('saves the annotation command for each changed annotation', async () => {
    const instance = createMockInstance();
    await loadSample(instance);
    globalThis.fetch.mockResolvedValue(createResponse(200));

    expect(instance.annotationManager.addEventListener).toHaveBeenCalledWith('annotationChanged', expect.any(Function));
    instance.listeners.annotationChanged([{ Id: 'a1' }, { Id: 'a2' }], 'add', { imported: false });
    await flushPromises();

    expect(instance.annotationManager.exportAnnotationCommand).toHaveBeenCalledTimes(1);
    expect(globalThis.fetch).toHaveBeenCalledTimes(2);
    expect(globalThis.fetch).toHaveBeenNthCalledWith(1, HANDLER_URL, {
      method: 'POST',
      body: JSON.stringify({ annotationId: 'a1', xfdfString: '<xfdf-command />' }),
    });
    expect(globalThis.fetch).toHaveBeenNthCalledWith(2, HANDLER_URL, {
      method: 'POST',
      body: JSON.stringify({ annotationId: 'a2', xfdfString: '<xfdf-command />' }),
    });
  });

  it('keeps working when the server fails to save', async () => {
    const instance = createMockInstance();
    await loadSample(instance);
    globalThis.fetch.mockResolvedValue(createResponse(500));

    instance.listeners.annotationChanged([{ Id: 'a1' }], 'modify', {});
    await flushPromises();

    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });
});
