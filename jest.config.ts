import { pathsToModuleNameMapper } from 'ts-jest'
import { compilerOptions } from './tsconfig.json'
import type { Config } from 'jest'

const config: Config = {
  preset: 'ts-jest',
  // zod-utilities loads the ESM-only uuid package through its CommonJS entry.
  transform: { '^.+\\.[tj]s$': ['ts-jest', { tsconfig: { allowJs: true } }] },
  transformIgnorePatterns: ['/node_modules/(?!\\.pnpm/|uuid/)', '/node_modules/\\.pnpm/(?!uuid@)'],
  testEnvironment: 'node',
  workerThreads: true,
  testTimeout: 10000,
  verbose: true,
  setupFilesAfterEnv: ['jest-expect-message', './jest.setup.ts', './jest.mocks.ts'],
  coveragePathIgnorePatterns: ['/node_modules/', '/tests/'],

  testPathIgnorePatterns: ['/dist/', '/tests/example.test.ts$', '/tests/live/'],
  randomize: true,

  moduleNameMapper: pathsToModuleNameMapper(compilerOptions.paths, {
    prefix: '<rootDir>/',
  }),
}

export default config
