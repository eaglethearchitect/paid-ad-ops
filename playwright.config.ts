import {defineConfig} from '@playwright/test';
const baseURL = 'http://127.0.0.1:3246';
export default defineConfig({
  testMatch: 'tests/*.spec.ts',
  use: {baseURL, channel:'chrome'},
  webServer: {command:'npm start -- -H 127.0.0.1 -p 3246',url:baseURL},
});
