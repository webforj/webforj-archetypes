import { defineConfig } from '@playwright/test';
import { CAPTURES, REPORT, RESULTS } from './paths.mjs';

export default defineConfig({
  testDir: '.',
  outputDir: RESULTS,
  forbidOnly: !!process.env.CI,
  reporter: [[process.env.CI ? 'github' : 'list'], ['html', { outputFolder: REPORT, open: 'never' }]],
  // The expected screenshots are the captures of the reference language from the same run
  snapshotPathTemplate: `${CAPTURES}/{arg}{ext}`,
  updateSnapshots: 'none',
  expect: {
    // Two runs of the same application differ in the anti-aliasing of a few pixels, by a few of 255
    // levels. The threshold stays just above that and no pixel may go beyond it.
    toMatchSnapshot: { threshold: 0.05, maxDiffPixels: 0 }
  }
});
