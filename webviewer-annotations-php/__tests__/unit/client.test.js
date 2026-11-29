// The client script uses the global WebViewer from lib/webviewer.min.js, so a mock
// is installed on globalThis since the real library needs a browser and static assets.
const DOCUMENT_ID = 'webviewer-demo-1';
const HANDLER_URL = `../server/annotationHandler.php?documentId=${DOCUMENT_ID}`;

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

const createMockInstance = () => {
  const existingItem = { type: 'toolButton' };
  const topHeader = {
    getItems: jest.fn(() => [existingItem]),
    setItems: jest.fn(),
  };

  return {
    existingItem,
    topHeader,
    Core: {
      annotationManager: {
        exportAnnotations: jest.fn(() => Promise.resolve('<xfdf />')),
      },
    },
    UI: {
      getModularHeader: jest.fn(() => topHeader),
    },
  };
};

const createResponse = (status, body = '') => ({
  status,
  text: jest.fn(() => Promise.resolve(body)),
});

const loadSample = async (instance) => {
  globalThis.WebViewer = jest.fn(() => Promise.resolve(instance));
  jest.isolateModules(() => {
    require('../../client/index.js');
  });
  await flushPromises();
};

const getSaveButton = (instance) => {
  const [items] = instance.topHeader.setItems.mock.calls[0];
  return items[items.length - 1];
};

describe('WebViewer annotations PHP client', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="viewer"></div>';
    globalThis.fetch = jest.fn();
    globalThis.alert = jest.fn();
  });

  afterEach(() => {
    delete globalThis.WebViewer;
    delete globalThis.fetch;
    delete globalThis.alert;
  });

  it('initializes WebViewer in the viewer element', async () => {
    await loadSample(createMockInstance());

    expect(globalThis.WebViewer).toHaveBeenCalledTimes(1);
    expect(globalThis.WebViewer).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'lib',
        initialDoc: 'https://pdftron.s3.amazonaws.com/downloads/pl/demo.pdf',
        documentXFDFRetriever: expect.any(Function),
      }),
      document.getElementById('viewer'),
    );
  });

  it('retrieves the saved XFDF string for the document from the server', async () => {
    await loadSample(createMockInstance());
    globalThis.fetch.mockResolvedValue(createResponse(200, '<xfdf>saved</xfdf>'));

    const [options] = globalThis.WebViewer.mock.calls[0];
    const xfdfString = await options.documentXFDFRetriever();

    expect(globalThis.fetch).toHaveBeenCalledWith(HANDLER_URL, { method: 'GET' });
    expect(xfdfString).toBe('<xfdf>saved</xfdf>');
  });

  it('does not read the response body when there is no saved XFDF', async () => {
    await loadSample(createMockInstance());
    const response = createResponse(204);
    globalThis.fetch.mockResolvedValue(response);

    const [options] = globalThis.WebViewer.mock.calls[0];
    options.documentXFDFRetriever();
    await flushPromises();

    expect(globalThis.fetch).toHaveBeenCalledWith(HANDLER_URL, { method: 'GET' });
    expect(response.text).not.toHaveBeenCalled();
  });

  it('adds a save button after the existing items of the top header', async () => {
    const instance = createMockInstance();
    await loadSample(instance);

    expect(instance.UI.getModularHeader).toHaveBeenCalledWith('default-top-header');
    expect(instance.topHeader.setItems).toHaveBeenCalledTimes(1);
    const [items] = instance.topHeader.setItems.mock.calls[0];
    expect(items).toHaveLength(2);
    expect(items[0]).toBe(instance.existingItem);
    expect(items[1]).toEqual(expect.objectContaining({
      type: 'customButton',
      img: expect.stringContaining('<svg'),
      onClick: expect.any(Function),
    }));
  });

  it('exports and saves the annotations when the save button is clicked', async () => {
    const instance = createMockInstance();
    await loadSample(instance);
    globalThis.fetch.mockResolvedValue(createResponse(200));

    getSaveButton(instance).onClick();
    await flushPromises();

    expect(instance.Core.annotationManager.exportAnnotations).toHaveBeenCalledWith({ links: false, widgets: false });
    expect(globalThis.fetch).toHaveBeenCalledWith(HANDLER_URL, { method: 'POST', body: '<xfdf />' });
    expect(globalThis.alert).toHaveBeenCalledTimes(1);
  });

  it('does not report success when the server fails to save', async () => {
    const instance = createMockInstance();
    await loadSample(instance);
    globalThis.fetch.mockResolvedValue(createResponse(500));

    getSaveButton(instance).onClick();
    await flushPromises();

    expect(globalThis.fetch).toHaveBeenCalledWith(HANDLER_URL, { method: 'POST', body: '<xfdf />' });
    expect(globalThis.alert).not.toHaveBeenCalled();
  });
});
