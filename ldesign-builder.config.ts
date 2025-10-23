import { defineConfig } from '@ldesign/builder';

export default defineConfig({
  input: {
    index: 'src/index.ts',
    vue: 'src/adapters/vue/index.ts',
    react: 'src/adapters/react/index.ts',
  },
  output: {
    dir: 'dist',
    format: ['esm', 'cjs'],
  },
  external: [
    'vue',
    'react',
    'react-dom',
    'date-fns',
    /^date-fns\//,
  ],
  dts: true,
  minify: false,
  sourcemap: false,
  umd: {
    enabled: false,
  },
});

