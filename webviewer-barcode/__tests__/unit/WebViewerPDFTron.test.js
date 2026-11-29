import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import WebViewer from '@pdftron/webviewer';
import javascriptBarcodeReader from 'javascript-barcode-reader';
import jsQR from 'jsqr';
import WebViewerPDFTron from '../../src/components/WebViewerPDFTron';

// WebViewer and the barcode readers need a real browser, static assets and canvas pixels,
// so they are mocked here.
jest.mock('@pdftron/webviewer', () => jest.fn());
jest.mock('javascript-barcode-reader', () => jest.fn());
jest.mock('jsqr', () => jest.fn());

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

class MockRectangleCreateTool {
  constructor(documentViewer, name) {
    this.documentViewer = documentViewer;
    this.name = name;
    this.defaults = {};
    this.listeners = {};
  }

  addEventListener(eventName, callback) {
    this.listeners[eventName] = callback;
  }
}

const createMockInstance = () => {
  const pdfDoc = {
    fdfUpdate: jest.fn(() => Promise.resolve()),
    flattenAnnotations: jest.fn(() => Promise.resolve()),
  };
  const document = {
    getPDFDoc: jest.fn(() => Promise.resolve(pdfDoc)),
    refreshTextData: jest.fn(),
  };
  const editGroup = { setItems: jest.fn() };
  const annotationsList = [{ Id: 'a1' }];

  return {
    pdfDoc,
    document,
    editGroup,
    annotationsList,
    Core: {
      documentViewer: {
        getDocument: jest.fn(() => document),
        getZoomLevel: jest.fn(() => 2),
        refreshAll: jest.fn(),
        updateView: jest.fn(),
      },
      annotationManager: {
        exportAnnotations: jest.fn(() => Promise.resolve('<xfdf />')),
        getAnnotationsList: jest.fn(() => annotationsList),
        deleteAnnotations: jest.fn(),
        deleteAnnotation: jest.fn(),
      },
      Annotations: {
        Color: jest.fn(function Color(color) {
          this.color = color;
        }),
      },
      Tools: { RectangleCreateTool: MockRectangleCreateTool },
      PDFNet: {
        initialize: jest.fn(() => Promise.resolve()),
        FDFDoc: { createFromXFDF: jest.fn(() => Promise.resolve('fdf-doc')) },
      },
      getCanvasMultiplier: jest.fn(() => 1.5),
    },
    UI: {
      setToolbarGroup: jest.fn(),
      registerTool: jest.fn(),
      getGroupedItems: jest.fn(() => editGroup),
      Components: {
        CustomButton: jest.fn(function CustomButton(options) {
          Object.assign(this, options);
        }),
      },
    },
  };
};

// Mirrors the page markup that WebViewer renders inside the shadow root of its web component.
const createWebViewerPage = ({ pageNumber, top, left }) => {
  const host = document.createElement('apryse-webviewer');
  const shadowRoot = host.attachShadow({ mode: 'open' });
  const pageContainer = document.createElement('div');
  pageContainer.id = `pageContainer${pageNumber}`;
  if (top !== undefined) {
    pageContainer.style.top = top;
    pageContainer.style.left = left;
  }
  const pageCanvas = document.createElement('canvas');
  pageCanvas.className = `canvas${pageNumber}`;
  pageContainer.appendChild(pageCanvas);
  shadowRoot.appendChild(pageContainer);
  document.body.appendChild(host);
  return { host, pageCanvas };
};

describe('WebViewerPDFTron component', () => {
  let container;
  let root;
  let instance;
  let context;

  const renderViewer = async () => {
    WebViewer.mockResolvedValue(instance);
    await act(async () => root.render(<WebViewerPDFTron />));
    await act(flushPromises);
  };

  const getSnipTool = () => instance.UI.registerTool.mock.calls[0][0].toolObject;

  beforeEach(() => {
    WebViewer.mockReset();
    javascriptBarcodeReader.mockReset();
    jsQR.mockReset();
    instance = createMockInstance();
    context = {
      drawImage: jest.fn(),
      getImageData: jest.fn((x, y, width, height) => ({ data: new Uint8ClampedArray(4), width, height })),
    };
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    globalThis.alert = jest.fn();
    jest.spyOn(console, 'log').mockImplementation(() => {});
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    document.body.innerHTML = '';
    delete globalThis.alert;
    jest.restoreAllMocks();
  });

  it('initializes WebViewer in the viewer element with the full API', async () => {
    await renderViewer();

    expect(WebViewer).toHaveBeenCalledTimes(1);
    expect(WebViewer).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/webviewer/lib',
        initialDoc: 'https://pdftron.s3.amazonaws.com/downloads/pl/webviewer-demo.pdf',
        fullAPI: true,
        disabledElements: ['ribbons', 'cropToolButton', 'snippingToolButton'],
      }),
      container.querySelector('.container .webviewer'),
    );
    expect(instance.Core.PDFNet.initialize).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.container .barcodeContainer')).not.toBeNull();
  });

  it('registers the snipping tool and the flatten button in the edit toolbar', async () => {
    await renderViewer();

    expect(instance.UI.setToolbarGroup).toHaveBeenCalledWith('toolbarGroup-Edit');
    expect(instance.UI.registerTool).toHaveBeenCalledWith(expect.objectContaining({
      toolName: 'SnipTool',
      buttonName: 'snipToolButton',
      toolObject: expect.any(MockRectangleCreateTool),
    }));

    const snipTool = getSnipTool();
    expect(snipTool.documentViewer).toBe(instance.Core.documentViewer);
    expect(snipTool.name).toBe('SnipTool');
    expect(snipTool.defaults.StrokeColor).toEqual({ color: '#ff0000' });
    expect(snipTool.defaults.StrokeThickness).toBe(2);

    expect(instance.UI.getGroupedItems).toHaveBeenCalledWith('editGroupedItems');
    const [items] = instance.editGroup.setItems.mock.calls[0];
    expect(items).toHaveLength(2);
    expect(items[0]).toEqual({ type: 'toolButton', toolName: 'SnipTool' });
    expect(items[1]).toBeInstanceOf(instance.UI.Components.CustomButton);
    expect(items[1]).toEqual(expect.objectContaining({ dataElement: 'customButton', onClick: expect.any(Function) }));
  });

  it('flattens all annotations into the document when the flatten button is clicked', async () => {
    await renderViewer();
    const [items] = instance.editGroup.setItems.mock.calls[0];

    await items[1].onClick();

    const { annotationManager, documentViewer, PDFNet } = instance.Core;
    expect(PDFNet.FDFDoc.createFromXFDF).toHaveBeenCalledWith('<xfdf />');
    expect(instance.pdfDoc.fdfUpdate).toHaveBeenCalledWith('fdf-doc');
    expect(instance.pdfDoc.flattenAnnotations).toHaveBeenCalledTimes(1);
    expect(annotationManager.deleteAnnotations).toHaveBeenCalledWith(instance.annotationsList);
    expect(documentViewer.refreshAll).toHaveBeenCalledTimes(1);
    expect(documentViewer.updateView).toHaveBeenCalledTimes(1);
    expect(instance.document.refreshTextData).toHaveBeenCalledTimes(1);
  });

  it('reads a QR code from the snipped area of the page', async () => {
    await renderViewer();
    const { pageCanvas } = createWebViewerPage({ pageNumber: 1, top: '10px', left: '20px' });
    jsQR.mockReturnValue({ data: 'qr-value' });
    const annotation = { PageNumber: 1, X: 50, Y: 60, Width: 30, Height: 40 };

    await getSnipTool().listeners.annotationAdded(annotation);

    // Zoom level 2 and canvas multiplier 1.5, offset by the page container position.
    expect(context.drawImage).toHaveBeenCalledWith(pageCanvas, 80, 110, 90, 120, 0, 0, 90, 120);
    expect(context.getImageData).toHaveBeenCalledWith(0, 0, 90, 120);
    expect(jsQR).toHaveBeenCalledWith(expect.any(Uint8ClampedArray), 90, 120);
    expect(globalThis.alert).toHaveBeenCalledWith(expect.stringContaining('qr-value'));
    expect(javascriptBarcodeReader).not.toHaveBeenCalled();
    expect(instance.Core.annotationManager.deleteAnnotation).toHaveBeenCalledWith(annotation);
  });

  it('reads a barcode when the snipped area has no QR code', async () => {
    await renderViewer();
    const { pageCanvas } = createWebViewerPage({ pageNumber: 2 });
    jsQR.mockReturnValue(null);
    javascriptBarcodeReader.mockResolvedValue('barcode-value');
    const annotation = { PageNumber: 2, X: 50, Y: 60, Width: 30, Height: 40 };

    await getSnipTool().listeners.annotationAdded(annotation);

    // Without a page container position the offsets are 0.
    expect(context.drawImage).toHaveBeenCalledWith(pageCanvas, 100, 120, 90, 120, 0, 0, 90, 120);
    expect(javascriptBarcodeReader).toHaveBeenCalledWith({ image: expect.any(HTMLCanvasElement), barcode: 'code-128' });
    expect(globalThis.alert).toHaveBeenCalledWith(expect.stringContaining('barcode-value'));
    expect(instance.Core.annotationManager.deleteAnnotation).toHaveBeenCalledWith(annotation);
  });

  it('logs the error when no code can be read from the snipped area', async () => {
    await renderViewer();
    createWebViewerPage({ pageNumber: 1, top: '0px', left: '0px' });
    const error = new Error('no barcode');
    jsQR.mockReturnValue(null);
    javascriptBarcodeReader.mockRejectedValue(error);
    const annotation = { PageNumber: 1, X: 0, Y: 0, Width: 10, Height: 10 };

    await getSnipTool().listeners.annotationAdded(annotation);

    expect(console.log).toHaveBeenCalledWith(error);
    expect(globalThis.alert).not.toHaveBeenCalled();
    expect(instance.Core.annotationManager.deleteAnnotation).toHaveBeenCalledWith(annotation);
  });
});
