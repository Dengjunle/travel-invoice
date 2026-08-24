import { defineManifest } from '@crxjs/vite-plugin'
import pkg from './package.json'

export default defineManifest({
  manifest_version: 3,
  name: '旅游票根卡片生成器',
  version: pkg.version,
  description: '把旅行照片拖进来，自动生成专属票根卡片。',
  action: {
    default_title: '旅游票根卡片生成器',
  },
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module',
  },
  permissions: ['storage', 'clipboardWrite'],
  options_ui: {
    page: 'src/newtab/index.html',
    open_in_tab: true,
  },
  icons: {
    16: 'public/icons/icon16.png',
    48: 'public/icons/icon48.png',
    128: 'public/icons/icon128.png',
  },
})
