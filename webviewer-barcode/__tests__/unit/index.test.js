import { createRoot } from 'react-dom/client';
import App from '../../src/App';

jest.mock('react-dom/client', () => {
  const root = { render: jest.fn() };
  return { createRoot: jest.fn(() => root) };
});
jest.mock('../../src/App', () => () => null);

describe('index', () => {
  it('renders the app into the root element', () => {
    document.body.innerHTML = '<div id="root"></div>';

    require('../../src/index.js');

    expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'));
    const root = createRoot.mock.results[0].value;
    expect(root.render).toHaveBeenCalledTimes(1);
    expect(root.render.mock.calls[0][0].type).toBe(App);
  });
});
