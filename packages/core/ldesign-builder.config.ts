import { defineConfig } from '@ldesign/builder';

export default defineConfig({
  entry: 'src/index.ts',
  formats: ['esm', 'cjs'],
  outDir: {
    esm: 'es',
    cjs: 'lib',
  },
  external: ['date-fns'],
  dts: true,
});