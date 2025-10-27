import { defineConfig } from '@ldesign/builder';

export default defineConfig({
  entry: 'src/index.ts',
  formats: ['esm', 'cjs'],
  outDir: {
    esm: 'es',
    cjs: 'lib',
  },
  external: ['react', 'react-dom', '@ldesign/gantt-core', 'date-fns'],
  dts: true,
});