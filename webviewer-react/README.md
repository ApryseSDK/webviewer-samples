# WebViewer React sample

Apryse WebViewer is a JavaScript document SDK with a responsive UI for viewing, annotating, and manipulating PDFs and other supported document types (including native DOCX and XLSX editing) in a web application. This project demonstrates adding a React PDF viewer component to a React app using Vite and the `@pdftron/webviewer` package.

* [WebViewer documentation](https://docs.apryse.com/web)
* [Build a React PDF viewer with WebViewer and Vite](https://docs.apryse.com/web/get-started/libraries-and-frameworks/react)  - Documentation
* [Better Document Workflows with WebViewer in React](https://www.youtube.com/watch?v=e8jNlF6sKUE&t=108s) - Video
* [WebViewer demo](https://showcase.apryse.com/)
* [Get a trial key](https://dev.apryse.com/)

The WebViewer SDK supports broader document workflows; this starter specifically loads a sample PDF and adds a rectangle annotation. For capabilities such as form filling, signing, other supported document types, or deployment options, see the documentation and the other samples in the repository.

## What this sample demonstrates

The sample in `src/App.tsx`:

* Initializes WebViewer in a React effect and mounts it in a referenced DOM element.
* Serves the WebViewer static assets from `/lib/webviewer`.
* Loads a sample PDF from a URL.
* Waits for `documentLoaded`, then uses WebViewer Core APIs to add and redraw a rectangle annotation on the first page.
* Removes the event listener and disposes of the viewer during cleanup. It also guards against the component unmounting while initialization is still pending.

The main initialization options are:

```tsx
{
  path: '/lib/webviewer',
  initialDoc: 'https://apryse.s3.amazonaws.com/public/files/samples/WebviewerDemoDoc.pdf',
  licenseKey: import.meta.env.VITE_DEMO_KEY,
}
```

This is the configuration used by the sample, not a complete standalone component. See [`src/App.tsx`](./src/App.tsx) for the full current React lifecycle and annotation example.

## Prerequisites

* Node.js and one of the supported package managers listed below.
* A WebViewer license key. A trial key is available from [Apryse Developer](https://dev.apryse.com/).


Use a currently supported Node.js release that is compatible with the dependencies in `package.json`. Node 20 and 24 are supported; Check the [Node.js release schedule](https://nodejs.org/en/about/previous-releases) and your local toolchain when choosing a version.


## Configure the license key

In the `webviewer-react` project directory, create `.env.local` (or use the included `.env.example` as a template) and add your key:

```text
VITE_DEMO_KEY=YOUR_LICENSE_KEY
```
Restart the dev server after changing environment variables. Keep `.env.local` and real keys out of version control. If the project was created with the [`create-webviewer-app`](https://dev.apryse.com/) tool, its key will already be configured in `.env`.

## Install and run

From the `webviewer-react` directory, install dependencies with your preferred package manager:

```bash
npm install
# or
pnpm install
# or
yarn
# or
bun install
```

Start the Vite development server:

```bash
npm run dev
# or
pnpm dev
# or
yarn dev
# or
bun run dev
```

----
NOTE: A better developer experience is to keep the package manager commands together as below:

## Using npm

```
npm install
npm run dev
```
## Using pnpm

```
pnpm install
pnpm dev
```
## Using yarn

```
yarn
yarn dev
```

## Using bun

```
bun install
bun run dev
```

----
The app runs at `http://localhost:5173` by default.

## Build, lint, and test

The following npm scripts are defined in this sample’s `package.json`:

```bash
npm run build
npm run lint
npm run test:e2e
```

The end-to-end test script installs the Playwright browsers before running the tests. To open the Playwright UI runner, run:

```bash
npm run test:e2e:ui
```

## Load your own PDF

To load a different PDF, update `initialDoc` in `src/App.tsx`.

For a local file, place it in the Vite `public` directory and use its public path. For example, `public/my-document.pdf` is loaded with:

```tsx
initialDoc: '/my-document.pdf',
```

You can also use a URL that the browser can access. If the PDF is hosted on another domain, that server must allow cross-origin requests from your app. If the viewer does not load, verify that the WebViewer static assets are available at the configured `/lib/webviewer` path and that the document URL is reachable from the browser.

## Start in DOCX Editor or Spreadsheet Editor mode

The sample starts in the PDF viewer. To open a DOCX or spreadsheet directly in the native editor, replace the PDF `initialDoc` with an Office document and the corresponding `initialMode` option.  You may choose this as the primary function, or create multiple WebViewer instances if you need to switch between file types.

* [React DOCX Editor with WebViewer in 5 minutes](https://www.youtube.com/watch?v=4dr3L23PcFU) - Video
* [React Spreadsheet Editor in 5 Minutes](https://www.youtube.com/watch?v=pktfwK0qqmk) - Video

For a DOCX file, use:

```tsx
initialDoc: 'https://pdftron.s3.amazonaws.com/downloads/pl/report.docx',
initialMode: WebViewer.Modes.DOCX_EDITOR,
```

For an XLSX file, use:

```tsx
initialDoc: 'https://pdftron.s3.amazonaws.com/downloads/pl/invoice_template.xlsx',
initialMode: WebViewer.Modes.SPREADSHEET_EDITOR,
spreadsheetEditorOptions: {
  initialEditMode: WebViewer.InitialEditModes.EDITING,
},
```

Spreadsheet Editor opens in view mode by default. Set `initialEditMode` to `WebViewer.InitialEditModes.EDITING` to start in edit mode; omit that option if you want the default view mode. The URL or local public path must point to a supported Office file, and the same browser access and cross-origin requirements described below apply.

DOCX Editor and Spreadsheet Editor require their respective packages for production use; trial keys include access to all features. See the [DOCX Editor setup guide](https://docs.apryse.com/web/docx-editor/edit-docx-file) and [Spreadsheet Editor setup guide](https://docs.apryse.com/web/spreadsheet-editor/basic-setup) for package requirements and additional options.

## Finding the right React PDF viewer approach

If you are evaluating a React PDF viewer library, component, or SDK, this sample shows how to add Apryse WebViewer to a React application and interact with its Core APIs. It is useful as a starting point for viewing and annotating PDFs in React or React with TypeScript.

For a React document or file viewer that handles workflows beyond this starter, explore the [WebViewer documentation](https://docs.apryse.com/web) and the [other WebViewer samples](../README.md).
