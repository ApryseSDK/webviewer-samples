import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from '../../src/App';

// The viewer component is covered by its own tests, so it is replaced with a placeholder here.
jest.mock('../../src/components/WebViewerPDFTron', () => () => <div className="webviewer-mock" />);

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

describe('App', () => {
  it('renders the WebViewer component inside the app container', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => root.render(<App />));

    expect(container.querySelector('.App > .webviewer-mock')).not.toBeNull();

    act(() => root.unmount());
    container.remove();
  });
});
