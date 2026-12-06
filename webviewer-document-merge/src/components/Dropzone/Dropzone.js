import { useEffect, useRef, useState } from 'react';
import './styles.css';

const Dropzone = () => {
  const dropRef = useRef(null);
  const [docs, setDocs] = useState([]);
  const [thumbArray, setThumbArray] = useState([]);
  const nextThumbId = useRef(0);

  useEffect(() => {
    if (docs.length >= 1) {
      const Core = window.instance.Core;
      const loadDocumentAndThumb = async () => {
        const doc = await Core.createDocument(docs[docs.length - 1]);
        doc.loadThumbnail(1, (thumbnail) => {
          setThumbArray([...thumbArray, { id: nextThumbId.current++, thumbnail }]);
        });
      }
      void loadDocumentAndThumb();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docs]);

  const mergeDocuments = async () => {
    const Core = window.instance.Core;
    if (docs.length > 0) {
      // Load all documents in parallel, then append pages sequentially to preserve order.
      const [doc, ...docsToMerge] = await Promise.all(docs.map(d => Core.createDocument(d)));
      await docsToMerge.reduce(
        (previous, docToMerge) => previous.then(() => doc.insertPages(docToMerge)),
        Promise.resolve()
      );

      const data = await doc.getFileData();
      const arr = new Uint8Array(data);
      const blob = new Blob([arr], { type: 'application/pdf' });
      downloadBlob(blob);
    }
    setDocs([]);
    setThumbArray([]);
  };

  const downloadBlob = (blob) => {
    const a = document.createElement('a');
    document.body.appendChild(a);
    const url = window.URL.createObjectURL(blob);
    a.href = url;
    a.download = 'merged-file.pdf';
    a.click();
    setTimeout(() => {
      window.URL.revokeObjectURL(url);
      a.remove();
    }, 0);
  };

  const onDropEvent = (ev) => {
    ev.preventDefault();
    const viewerID = ev.dataTransfer.getData('dataTransferWebViewerFrame');
    const otherWebViewer = viewerID && document.getElementById(viewerID);
    if (!otherWebViewer) {
      console.warn('Could not find other instance of WebViewer');
      return;
    }

    // WebViewer as a web component stores extracted pages on the main window.
    const sourceWindow = otherWebViewer.contentWindow || window;
    const extractedDataPromise = sourceWindow.extractedDataPromise;
    if (!extractedDataPromise) {
      console.warn('Could not retrieve data from other instance of WebViewer');
      return;
    }

    extractedDataPromise.then(docToMerge => {
      setDocs([...docs, docToMerge]);
    });
  };

  return (
    <div>
      <div
        className="dropDiv"
        ref={dropRef}
        onDrop={ev => {
          onDropEvent(ev);
        }}
        onDragOver={(ev) => {
          ev.preventDefault();
          ev.dataTransfer.dropEffect = 'move';
        }}
      >
        <p>Drop the thumbs from the viewers here</p>
        <button onClick={mergeDocuments}>Download</button>
      </div>
      <div className="list">
        {thumbArray.map(({ id, thumbnail }, i) => {
          return <img key={id} src={thumbnail.toDataURL()} alt={i} />
        })}
      </div>
    </div>
  );
};

export default Dropzone;
