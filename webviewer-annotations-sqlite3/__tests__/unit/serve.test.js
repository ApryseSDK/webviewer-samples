/**
 * @jest-environment node
 */
const express = require('express');
const open = require('open');
const annotationHandler = require('../../server/annotationHandler');

// The real server listens on a fixed port and opens a browser, so both are mocked.
jest.mock('open', () => jest.fn(() => Promise.resolve()));
jest.mock('../../server/annotationHandler', () => jest.fn());

const flushPromises = () => new Promise((resolve) => setImmediate(resolve));

describe('Sample server', () => {
  let listenSpy;
  let staticSpy;

  beforeEach(() => {
    listenSpy = jest.spyOn(express.application, 'listen').mockImplementation(function listen(port, host, callback) {
      callback();
      return this;
    });
    staticSpy = jest.spyOn(express, 'static');
    jest.spyOn(console, 'info').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('serves the client folder, registers the annotation handler and opens the sample', async () => {
    // Required directly (not isolated) so the spies above apply to the same express module.
    require('../../server/serve.js');
    await flushPromises();

    expect(staticSpy).toHaveBeenCalledWith('client');
    expect(annotationHandler).toHaveBeenCalledWith(expect.any(Function));
    expect(listenSpy).toHaveBeenCalledWith(3000, '0.0.0.0', expect.any(Function));
    expect(console.info).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledWith('http://localhost:3000/client/index.html');
  });
});
