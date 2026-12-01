/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: '@happy-dom/jest-environment',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  // The copied WebViewer files are not part of the sample source.
  modulePathIgnorePatterns: ['<rootDir>/client/lib'],
  transform: {
    '\\.js$': ['babel-jest', { presets: [['@babel/preset-env', { targets: { node: 'current' }, modules: 'commonjs' }]] }],
  },
  // tools/ only holds the postinstall script that copies the WebViewer files, so it is not measured.
  collectCoverage: true,
  collectCoverageFrom: ['client/index.js', 'server/**/*.js'],
  coverageThreshold: {
    global: { branches: 90, functions: 90, lines: 90, statements: 90 },
  },
};
