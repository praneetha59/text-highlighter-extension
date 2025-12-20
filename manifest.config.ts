import { defineManifest } from '@crxjs/vite-plugin';
import packageJson from './package.json';
const { version } = packageJson;

export default defineManifest(async (_env) => ({
  manifest_version: 3,
  name: 'Web Highlighter & Note Taker',
  description: 'Highlight text and take notes on any webpage.',
  version: version,
  action: {
    // The popup HTML that Vite will copy into dist as popup.html
    default_popup: 'popup.html',
  },
  permissions: ['storage', 'activeTab', 'scripting', 'contextMenus'],
  host_permissions: ['<all_urls>'],
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module',
  },
  content_scripts: [
    {
      matches: ['<all_urls>'],
      js: ['src/content/index.ts'],
    },
  ],
}));
