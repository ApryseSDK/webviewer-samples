# Apryse WebViewer sample projects

A curated collection of Apryse WebViewer SDK examples showcasing common integration scenarios and advanced features. Use these projects to learn how to integrate WebViewer add a PDF viewer, document-viewing/editing experience into web applications across a variety of frameworks and platforms and accelerate development with proven implementation patterns.

WebViewer is a JavaScript document SDK with a responsive UI for viewing, editing, annotating, and manipulating PDFs and other supported document types, including native DOCX and XSLX editing. Each sample focuses on a particular integration or capability; the sample’s own README is the source of truth for its prerequisites, setup, license configuration, and backend requirements.

* [WebViewer documentation](https://docs.apryse.com/web)
* [WebViewer demo](https://showcase.apryse.com/)
* [Apryse Support](https://apryse.com/support)

## Get started

Clone the repository, choose a sample directory, and follow the README in that directory. For example, to test a React sample choose `webviewer-react`:


```bash
git clone --depth=1 https://github.com/ApryseSDK/webviewer-samples.git
cd webviewer-samples
cd webviewer-react
```

The last command is an example. Replace `webviewer-react` with the sample you want to run. Samples use different frameworks, runtimes, package managers, and services, so there is no single install command that applies to every project.

## Framework and platform samples

These projects show how to integrate WebViewer into different application stacks. Follow each project’s README for its exact setup.

* [webviewer-react](./webviewer-react/) — React application; see the [React PDF viewer guide](https://docs.apryse.com/web/get-started/libraries-and-frameworks/react).
* [webviewer-nextjs](./webviewer-nextjs/) — Next.js application.
* [webviewer-typescript](./webviewer-typescript/) — TypeScript application.
* [webviewer-angular](./webviewer-angular/) — Angular application.
* [webviewer-svelte](./webviewer-svelte/) — Svelte application.
* [webviewer-vue](./webviewer-vue/) — Vue application.
* [webviewer-js](./webviewer-js/) — vanilla JavaScript application.
* [webviewer-jquery](./webviewer-jquery/) — jQuery application.
* [webviewer-electron](./webviewer-electron/) — Electron application.
* [webviewer-nuxtjs](./webviewer-nuxtjs/) — Nuxt.js application.
* [webviewer-flutter](./webviewer-flutter/) — Flutter application.
* [webviewer-blazor](./webviewer-blazor/) — Blazor application.
* [webviewer-blazor-wasm](./webviewer-blazor-wasm/) — Blazor WebAssembly application.
* [webviewer-tomcat-java](https://github.com/ApryseSDK/webviewer-samples/blob/main/webviewer-tomcat-java) - Integrate WebViewer in a Java Tomcat application
* [webviewer-winforms](https://github.com/ApryseSDK/webviewer-samples/blob/main/webviewer-winforms) - Integrate WebViewer in a WinForms application

## Third-party integrations

* [webviewer-salesforce](./webviewer-salesforce/) — integrate WebViewer in Salesforce.
* [webviewer-salesforce-attachments](./webviewer-salesforce-attachments/) — view Salesforce record attachments in WebViewer.
* [webviewer-mendix](./webviewer-mendix/) — integrate WebViewer in a Mendix low-code application.
* [webviewer-mendix-module](./webviewer-mendix-module/) — server-side Mendix module for WebViewer.
* [webviewer-microsoft-teams](./webviewer-microsoft-teams/) — integrate WebViewer in a Microsoft Teams project.
* [webviewer-powerapps-component](./webviewer-powerapps-component/) — WebViewer PowerApps component.

## Feature samples

These examples focus on particular WebViewer workflows. Some require a backend, database, or additional setup; check their individual READMEs.

* [webviewer-custom-ui](./webviewer-custom-ui/) — create a custom WebViewer UI.
* [webviewer-realtime-collaboration-sqlite3](./webviewer-realtime-collaboration-sqlite3/) — real-time collaboration using SQLite3.
* [webviewer-generate-docx](./webviewer-generate-docx/) — generate DOCX documents with WebViewer.
* [webviewer-cors](./webviewer-cors/) — serve WebViewer assets from another domain, such as a CDN.
* [webviewer-server-side-search](./webviewer-server-side-search/) — replace the default client-side search with server-side search.
* [webviewer-offline](./webviewer-offline/) — load WebViewer offline with a service worker.
* [webviewer-document-merge](./webviewer-document-merge/) — merge documents with WebViewer.
* [webviewer-annotations-aspnet](./webviewer-annotations-aspnet/) — save and load annotations through files with an ASP.NET backend.
* [webviewer-annotations-document](./webviewer-annotations-document/) — save and load annotations through files with a Node.js backend.
* [webviewer-annotations-nodejs](./webviewer-annotations-nodejs/) — save and load annotations through files with a Node.js backend.
* [webviewer-annotations-php](./webviewer-annotations-php/) — save and load annotations with a PHP backend.
* [webviewer-annotations-sqlite3](./webviewer-annotations-sqlite3/) — save annotations in an SQLite3 database with a Node.js backend.
* [webviewer-user-bookmarks-nodejs](./webviewer-user-bookmarks-nodejs/) — save and load user bookmarks with a Node.js backend.
* [webviewer-barcode](./webviewer-barcode/) — barcode generation with WebViewer.
* [webviewer-sign-app](./webviewer-sign-app/) — sign PDF fields with multiple local users.
* [webviewer-range-request](./webviewer-range-request/) — configure backend range requests for loading linearized PDFs.
* [webviewer-react-canvasToPDF](./webviewer-react-canvasToPDF/) — export a canvas to PDF from a React sample. This is separate from the basic React viewer sample.
* [webviewer-stamp-creation](./webviewer-stamp-creation/) — create a stamp designer that turns PDF content into vectorized stamps.

## Artificial intelligence samples

* [webviewer-ask-ai](./webviewer-ask-ai/) — chat-based PDF Q&amp;A, document and selected-text summaries, keyword extraction, and contextual prompts.
* [webviewer-redaction-ai](./webviewer-redaction-ai/) — identify and apply redactions to personal information in a PDF.

## Before you run a sample

* See the sample README for where to configure your license key and [get a trial key](https://dev.apryse.com/).  NOTE: Demo can still run a limited 7-day trial version until a key is required.

* Do not commit a real license key or other credentials. Front-end environment variables are exposed to browser code and must not be treated as secrets.
* Some samples use a backend service, database, or platform-specific tooling. These requirements are documented per sample and are not part of every WebViewer integration.
* If you have a technical question about a sample, SDK, or API, contact [Apryse Support](https://apryse.com/support).

### WebViewer Complete Applications
- [webviewer-clm](./webviewer-clm) - Complete CLM workflow that leverages multiple webviewer capabilities