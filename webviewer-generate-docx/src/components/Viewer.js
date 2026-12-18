import React, { useRef, useEffect, useContext } from 'react';
import WebViewer from '@pdftron/webviewer';
import WebViewerContext from '../context/webviewer.js';

const Viewer = () => {
  const viewer = useRef(null);
  const initialized = useRef(false);
  const { setInstance } = useContext(WebViewerContext);

  // IMPORTANT:
  // Add this property in App.js:
  // `enableOfficeEditing: true,`
  // This enables Office Editing when loading each blob
  useEffect(() => {
    // React StrictMode runs effects twice in development; only create one WebViewer instance
    if (initialized.current) return;
    initialized.current = true;

    WebViewer(
      {
        path: '/webviewer/lib',
      },
      viewer.current
    ).then((instance) => {
      setInstance(instance);
    });
  }, [setInstance]);

  return <div className='webviewer' ref={viewer} style={{height: "100vh"}}></div>;
};

export default Viewer;
