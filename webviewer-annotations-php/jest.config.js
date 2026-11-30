/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: '@happy-dom/jest-environment',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  // The copied WebViewer files are not part of the sample source.
  modulePathIgnorePatterns: ['<rootDir>/client/lib'],
  transform: {
    '\\.js$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' } }]] }],
  },
  // server/annotationHandler.php is covered by the Playwright end-to-end tests.
  // tools/ only holds the postinstall script that copies the WebViewer files, so it is not measured.
  collectCoverage: true,
  collectCoverageFrom: ['client/index.js'],
  coverageThreshold: {
    global: { branches: 90, functions: 90, lines: 90, statements: 90 },
  },
};
