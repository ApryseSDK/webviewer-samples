/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: '@happy-dom/jest-environment',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  // The copied WebViewer files are not part of the sample source.
  modulePathIgnorePatterns: ['<rootDir>/public/webviewer'],
  moduleNameMapper: {
    '\\.css$': '<rootDir>/__tests__/config/style-mock.js',
  },
  // Babel options are inlined here (instead of a babel config file) so the react-scripts build is unaffected.
  transform: {
    '\\.[jt]sx?$': [
      'babel-jest',
      {
        presets: [
          ['@babel/preset-env', { targets: { node: 'current' } }],
          '@babel/preset-react',
        ],
      },
    ],
  },
  // tools/ only holds the postinstall script that copies the WebViewer files, so it is not measured.
  collectCoverage: true,
  collectCoverageFrom: ['src/**/*.js'],
  coverageThreshold: {
    global: { branches: 90, functions: 90, lines: 90, statements: 90 },
  },
};
