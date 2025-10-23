import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import terser from '@rollup/plugin-terser';
import dts from 'rollup-plugin-dts';
import vue from 'rollup-plugin-vue';

// 外部依赖配置
const external = [
  'vue',
  'date-fns',
  'date-fns/addDays',
  'date-fns/addWeeks',
  'date-fns/addMonths',
  'date-fns/addQuarters',
  'date-fns/addYears',
  'date-fns/startOfDay',
  'date-fns/startOfWeek',
  'date-fns/startOfMonth',
  'date-fns/startOfQuarter',
  'date-fns/startOfYear',
  'date-fns/endOfDay',
  'date-fns/endOfWeek',
  'date-fns/endOfMonth',
  'date-fns/differenceInDays',
  'date-fns/format',
  'date-fns/isWeekend',
  'date-fns/isSameDay'
];

// Terser 配置
const terserOptions = {
  compress: {
    drop_console: true,
    drop_debugger: true,
    pure_funcs: ['console.log', 'console.debug'],
    passes: 2,
  },
  mangle: {
    properties: {
      regex: /^_/,
    },
  },
  format: {
    comments: false,
  },
};

const createConfig = (input, outputName, globals = {}, withVue = false) => ({
  input,
  external,
  plugins: [
    resolve({
      preferBuiltins: true,
      extensions: ['.js', '.ts', '.tsx', '.vue'],
    }),
    commonjs({
      include: /node_modules/,
      sourceMap: false,
    }),
    ...(withVue ? [vue({
      preprocessStyles: true,
      compileTemplate: true,
    })] : []),
    typescript({
      tsconfig: './tsconfig.json',
      declaration: false,
      sourceMap: false,
      compilerOptions: {
        removeComments: true,
        importHelpers: true,
        declarationMap: false,
        allowImportingTsExtensions: false,
      },
    }),
  ],
  treeshake: {
    moduleSideEffects: false,
    propertyReadSideEffects: false,
    tryCatchDeoptimization: false,
  },
  output: [
    // ESM 输出
    {
      file: `dist/${outputName}.esm.js`,
      format: 'esm',
      sourcemap: false,
    },
    // CJS 输出
    {
      file: `dist/${outputName}.cjs.js`,
      format: 'cjs',
      sourcemap: false,
      exports: 'named',
      interop: 'auto',
    },
    // UMD 输出（未压缩）
    {
      file: `dist/${outputName}.umd.js`,
      format: 'umd',
      name: outputName.replace(/-/g, '').replace(/\//g, ''),
      sourcemap: false,
      globals,
      exports: 'named',
    },
    // UMD 输出（压缩）
    {
      file: `dist/${outputName}.umd.min.js`,
      format: 'umd',
      name: outputName.replace(/-/g, '').replace(/\//g, ''),
      sourcemap: false,
      globals,
      exports: 'named',
      plugins: [terser(terserOptions)],
    },
  ],
});

const createDtsConfig = (input, output) => ({
  input,
  external,
  plugins: [dts()],
  output: {
    file: output,
    format: 'esm',
  },
});

export default [
  // Core package
  createConfig('src/index.ts', 'index', { 'date-fns': 'dateFns' }, false),
  createDtsConfig('src/index.ts', 'dist/index.d.ts'),

  // React adapter
  createConfig('src/adapters/react/index.ts', 'react', {
    react: 'React',
    'react-dom': 'ReactDOM',
    'date-fns': 'dateFns'
  }, false),
  createDtsConfig('src/adapters/react/index.ts', 'dist/react.d.ts'),
];

