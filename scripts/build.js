// dist/ 생성: <script>용(IIFE), ESM, CommonJS, TypeScript 타입
import { execFileSync } from 'node:child_process';
import { copyFile, readFile, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));

await rm(dist, { recursive: true, force: true });

const common = {
  absWorkingDir: root,
  entryPoints: ['src/index.ts'],
  bundle: true,
  target: 'es2020',
  charset: 'utf8',
  define: { __VERSION__: JSON.stringify(version) },
};

// 한글이 깨지지 않도록 <script>용 파일은 ASCII로만 출력한다(EUC-KR 페이지 대응).
const browser = {
  ...common,
  format: 'iife',
  globalName: 'JosaFix',
  charset: 'ascii',
  banner: { js: `/*! josa-fix v${version} | MIT License */` },
};

await Promise.all([
  build({ ...common, format: 'esm', outfile: 'dist/index.js' }),
  build({ ...common, format: 'cjs', outfile: 'dist/index.cjs' }),
  build({ ...browser, outfile: 'dist/josa-fix.js' }),
  build({ ...browser, minify: true, sourcemap: true, outfile: 'dist/josa-fix.min.js' }),
]);

const tscPackage = createRequire(import.meta.url).resolve('typescript/package.json');
const { bin } = JSON.parse(await readFile(tscPackage, 'utf8'));
execFileSync(
  process.execPath,
  [path.join(path.dirname(tscPackage), bin.tsc), '--declaration', '--emitDeclarationOnly'],
  { cwd: root, stdio: 'inherit' },
);
await copyFile(path.join(dist, 'index.d.ts'), path.join(dist, 'index.d.cts'));
