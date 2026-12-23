// vite.config.js: builds Gifted into ONE self-contained dist/index.html
import { defineConfig } from 'vite';                       // Vite's typed config helper
import react from '@vitejs/plugin-react';                  // JSX + fast refresh for React
import { viteSingleFile } from 'vite-plugin-singlefile';   // inlines every JS/CSS/asset into index.html

export default defineConfig({                              // the config object
  base: './',                                              // relative paths so the file works from file:// and any folder
  plugins: [react(), viteSingleFile()],                    // React first, then the single-file inliner
  build: {                                                 // production build settings
    assetsInlineLimit: 100000000,                          // inline every asset (fonts, thumbnails) as base64
    cssCodeSplit: false,                                   // one CSS bundle, so it can be inlined
    chunkSizeWarningLimit: 4000,                           // the single bundle is big on purpose; silence the warning
    reportCompressedSize: false,                           // skip gzip size reporting to keep builds quick
    target: 'es2019'                                       // old enough for iOS 15 Safari and WhatsApp's in-app browser
  }                                                        // end of build settings
});                                                        // end of config
