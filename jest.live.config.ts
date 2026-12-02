import type { Config } from 'jest'
import config from './jest.config'

const liveConfig: Config = {
  ...config,
  testMatch: ['<rootDir>/tests/live/**/*.test.ts'],
  testPathIgnorePatterns: ['/dist/'],
  testTimeout: 120000,
  collectCoverage: false,
}

export default liveConfig
