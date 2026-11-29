/**
 * @jest-environment node
 */
const fs = require('fs-extra');

jest.mock('fs-extra', () => ({ copy: jest.fn() }));

const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

const runScript = async () => {
  jest.isolateModules(() => {
    require('../../tools/copy-webviewer-files.js');
  });
  await flushPromises();
};

describe('copy-webviewer-files tool', () => {
  beforeEach(() => {
    fs.copy.mockReset();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('copies the WebViewer files into the client folder', async () => {
    fs.copy.mockResolvedValue();

    await runScript();

    expect(fs.copy).toHaveBeenCalledWith('./node_modules/@pdftron/webviewer/public', './client/lib');
    expect(fs.copy).toHaveBeenCalledWith('./node_modules/@pdftron/webviewer/webviewer.min.js', './client/lib/webviewer.min.js');
    expect(console.log).toHaveBeenCalledTimes(1);
    expect(console.error).not.toHaveBeenCalled();
  });

  it('logs the error when copying fails', async () => {
    const error = new Error('copy failed');
    fs.copy.mockRejectedValue(error);

    await runScript();

    expect(console.error).toHaveBeenCalledWith(error);
    expect(console.log).not.toHaveBeenCalled();
  });
});
