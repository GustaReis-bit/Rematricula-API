/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/test'],
  testMatch: ['**/*.spec.ts'],
  transform: { '^.+\\.ts$': 'ts-jest' },
  setupFiles: ['<rootDir>/test/setup-env.ts'],
  testTimeout: 30_000,
  // npm run test:cov
  collectCoverageFrom: ['src/**/*.ts', '!src/main.ts', '!src/database/migrations/**', '!src/database/data-source.ts'],
  coverageReporters: ['text-summary', 'html'],
  // Piso: a cobertura não pode cair sem ninguém perceber
  coverageThreshold: { global: { statements: 90, branches: 75, functions: 88, lines: 92 } },
};
