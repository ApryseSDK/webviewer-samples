import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import Barcode from '../../src/components/Barcode';

// The barcode libraries draw on a real canvas, which is not available in the test environment.
jest.mock('jsbarcode', () => jest.fn());
jest.mock('qrcode', () => ({ toCanvas: jest.fn() }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const BARCODE_DATA_URL = 'data:image/png;base64,barcode';
const QR_DATA_URL = 'data:image/png;base64,qr';

const createMockInstance = () => {
  const StampAnnotation = jest.fn(function StampAnnotation() {
    this.setImageData = jest.fn();
  });

  return {
    Core: {
      Annotations: { StampAnnotation },
      annotationManager: {
        getCurrentUser: jest.fn(() => 'Guest'),
        addAnnotation: jest.fn(),
        redrawAnnotation: jest.fn(),
      },
      documentViewer: {
        getCurrentPage: jest.fn(() => 2),
      },
    },
  };
};

// Updates a React-controlled input so that its onChange handler runs.
const changeInputValue = (input, value) => {
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  setValue.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};

describe('Barcode component', () => {
  let container;
  let root;
  let instance;

  const getElements = () => {
    const [barcodeInput, qrInput] = container.querySelectorAll('.barcodeContainer input');
    const [stampBarcodeButton, generateQrButton, stampQrButton] = container.querySelectorAll('.barcodeContainer button');
    const [barcodeError, qrError] = container.querySelectorAll('.barcodeContainer .error');
    return {
      formatSelect: container.querySelector('#barcodeType'),
      barcodeInput,
      qrInput,
      stampBarcodeButton,
      generateQrButton,
      stampQrButton,
      barcodeError,
      qrError,
      barcodeCanvas: container.querySelector('.barcodeCanvas'),
      qrCanvas: container.querySelector('.qrCanvas'),
    };
  };

  const renderBarcode = async () => {
    await act(async () => root.render(<Barcode instance={instance} />));
    return getElements();
  };

  beforeEach(() => {
    JsBarcode.mockReset();
    QRCode.toCanvas.mockReset();
    instance = createMockInstance();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
  });

  it('renders the barcode and QR code generators', async () => {
    const elements = await renderBarcode();

    expect(elements.formatSelect.options.length).toBeGreaterThan(1);
    expect(elements.formatSelect.value).toBe('CODE128');
    expect(elements.barcodeInput).toBeDefined();
    expect(elements.qrInput).toBeDefined();
    expect(elements.stampBarcodeButton).toBeDefined();
    expect(elements.generateQrButton).toBeDefined();
    expect(elements.stampQrButton).toBeDefined();
    expect(elements.barcodeCanvas.tagName).toBe('CANVAS');
    expect(elements.qrCanvas.tagName).toBe('CANVAS');
    expect(elements.barcodeError.textContent).toBe('');
    expect(elements.qrError.textContent).toBe('');
  });

  it('draws the barcode with the selected format as the value changes', async () => {
    const { formatSelect, barcodeInput, barcodeCanvas, barcodeError } = await renderBarcode();
    formatSelect.value = 'EAN13';

    act(() => changeInputValue(barcodeInput, '5901234123457'));

    expect(JsBarcode).toHaveBeenCalledWith(barcodeCanvas, '5901234123457', { format: 'EAN13' });
    expect(barcodeError.textContent).toBe('');
  });

  it('shows the barcode error and clears it when the value becomes valid', async () => {
    const { barcodeInput, barcodeError } = await renderBarcode();
    JsBarcode.mockImplementationOnce(() => {
      throw 'invalid-value';
    });

    act(() => changeInputValue(barcodeInput, 'invalid'));
    expect(barcodeError.textContent).toBe('invalid-value');

    act(() => changeInputValue(barcodeInput, 'valid'));
    expect(barcodeError.textContent).toBe('');
  });

  it('asks for a value before generating a QR code', async () => {
    const { generateQrButton, qrError } = await renderBarcode();

    act(() => generateQrButton.click());

    expect(QRCode.toCanvas).not.toHaveBeenCalled();
    expect(qrError.textContent).not.toBe('');
  });

  it('generates the QR code for the entered value', async () => {
    const { qrInput, generateQrButton, qrCanvas, qrError } = await renderBarcode();

    act(() => generateQrButton.click());
    act(() => changeInputValue(qrInput, 'qr-value'));
    expect(qrError.textContent).toBe('');

    act(() => generateQrButton.click());
    expect(QRCode.toCanvas).toHaveBeenCalledWith(qrCanvas, 'qr-value', expect.any(Function));

    const [, , callback] = QRCode.toCanvas.mock.calls[0];
    act(() => callback(null));
    expect(qrError.textContent).toBe('');
  });

  it('shows the error when the QR code cannot be generated', async () => {
    const { qrInput, generateQrButton, qrError } = await renderBarcode();
    QRCode.toCanvas.mockImplementation((canvas, value, callback) => callback('qr-error'));

    act(() => changeInputValue(qrInput, 'qr-value'));
    act(() => generateQrButton.click());

    expect(qrError.textContent).toBe('qr-error');
  });

  it.each([
    ['barcode', 'stampBarcodeButton', 'barcodeCanvas', BARCODE_DATA_URL, 200],
    ['QR code', 'stampQrButton', 'qrCanvas', QR_DATA_URL, 300],
  ])('stamps the %s on the current page', async (name, buttonKey, canvasKey, dataURL, height) => {
    const elements = await renderBarcode();
    jest.spyOn(elements.barcodeCanvas, 'toDataURL').mockReturnValue(BARCODE_DATA_URL);
    jest.spyOn(elements.qrCanvas, 'toDataURL').mockReturnValue(QR_DATA_URL);

    act(() => elements[buttonKey].click());

    const { Annotations, annotationManager } = instance.Core;
    expect(Annotations.StampAnnotation).toHaveBeenCalledTimes(1);
    const stamp = Annotations.StampAnnotation.mock.instances[0];
    expect(stamp).toEqual(expect.objectContaining({
      PageNumber: 2,
      X: 100,
      Y: 250,
      Width: 300,
      Height: height,
      Author: 'Guest',
    }));
    expect(elements[canvasKey].toDataURL).toHaveBeenCalled();
    expect(stamp.setImageData).toHaveBeenCalledWith(dataURL);
    expect(annotationManager.addAnnotation).toHaveBeenCalledWith(stamp);
    expect(annotationManager.redrawAnnotation).toHaveBeenCalledWith(stamp);
  });
});
