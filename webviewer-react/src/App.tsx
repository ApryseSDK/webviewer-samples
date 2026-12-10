import { useRef, useEffect } from 'react';
import WebViewer, { type WebViewerInstance } from '@pdftron/webviewer';
import './App.css';

const App = () => {
  const viewer = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const viewerElement = viewer.current;
    if (!viewerElement) return;

    let isUnmounted = false;
    let webViewerInstance: WebViewerInstance | null = null;
    let onDocumentLoaded: (() => void) | null = null;

    WebViewer(
      {
        path: '/lib/webviewer',
        initialDoc: 'https://apryse.s3.amazonaws.com/public/files/samples/WebviewerDemoDoc.pdf',
        licenseKey: import.meta.env.VITE_DEMO_KEY,  // sign up to get a free trial key at https://dev.apryse.com
      },
      viewerElement,
    ).then((instance: WebViewerInstance) => {
      if (isUnmounted) {
        return instance.UI.dispose();
      }

      webViewerInstance = instance;

      // Access WebViewer instance here
      const { documentViewer } = instance.Core;

      // Example: If you want to work with the document, you would typically do it once the documentLoaded event has fired
      onDocumentLoaded = () => {
        // You can add annotations, or work with the document in many other ways
      };

      documentViewer.addEventListener('documentLoaded', onDocumentLoaded);
    }).catch((error: unknown) => {
      console.error('Failed to initialize WebViewer', error);
    });

    return () => {
      isUnmounted = true;

      if (webViewerInstance) {
        if (onDocumentLoaded) {
          webViewerInstance.Core.documentViewer.removeEventListener('documentLoaded', onDocumentLoaded);
        }

        webViewerInstance.UI.dispose().catch((error: unknown) => {
          console.error('Failed to dispose WebViewer', error);
        });
      }
    };
  }, []);

  return (
    <div className="App">
      <div className="header">React sample</div>
      <div className="webviewer" ref={viewer}></div>
    </div>
  );
};

export default App;
