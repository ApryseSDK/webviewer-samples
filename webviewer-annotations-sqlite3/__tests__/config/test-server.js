// Test-only server: same as server/serve.js, but it does not open a browser and it keeps
// the SQLite database in a temporary folder so the sample's own database is not modified.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');
const bodyParser = require('body-parser');
const annotationHandler = require('../../server/annotationHandler');

const projectRoot = path.resolve(__dirname, '..', '..');
const port = Number(process.env.PORT) || 3001;

// annotationHandler stores data in 'server/xfdf.db' relative to the working directory,
// so every test run starts from an empty folder.
const dataDir = path.join(os.tmpdir(), 'webviewer-annotations-sqlite3-e2e');
fs.rmSync(dataDir, { recursive: true, force: true });
fs.mkdirSync(path.join(dataDir, 'server'), { recursive: true });
process.chdir(dataDir);

const app = express();

app.use(bodyParser.text());
app.use('/client', express.static(path.join(projectRoot, 'client')));

annotationHandler(app);

app.listen(port, '127.0.0.1', () => {
  console.info(`Test server is listening at http://127.0.0.1:${port}/client/index.html`);
});
