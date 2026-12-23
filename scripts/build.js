// dist/ 생성: <script>용(IIFE), ESM, CommonJS, TypeScript 타입
import { execFileSync } from 'node:child_process';
import { copyFile, readFile, readdir, rm, writeFile } from 'node:fs/promises';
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

const browser = {
  ...common,
  format: 'iife',
  globalName: 'JosaFix',
  banner: { js: `/*! josa-fix v${version} | MIT License */` },
};

await Promise.all([
  build({ ...common, format: 'esm', outfile: 'dist/index.js' }),
  build({ ...common, format: 'cjs', outfile: 'dist/index.cjs' }),
  build({ ...browser, outfile: 'dist/josa-fix.js' }),
  build({ ...browser, minify: true, outfile: 'dist/josa-fix.min.js' }),
]);

// 한글이 깨지지 않도록 <script>용 파일은 ASCII로만 출력한다(EUC-KR 페이지 대응).
// esbuild의 charset 옵션은 정규식 안의 한글을 바꾸지 않아 직접 처리한다.
for (const file of ['josa-fix.js', 'josa-fix.min.js']) {
  const code = await readFile(path.join(dist, file), 'utf8');
  const ascii = code.replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  await writeFile(path.join(dist, file), ascii);
}

const tscPackage = createRequire(import.meta.url).resolve('typescript/package.json');
const { bin } = JSON.parse(await readFile(tscPackage, 'utf8'));
execFileSync(
  process.execPath,
  [path.join(path.dirname(tscPackage), bin.tsc), '--declaration', '--emitDeclarationOnly'],
  { cwd: root, stdio: 'inherit' },
);
// 공개 타입은 index.d.ts 하나에 모두 있으므로 내부 모듈의 타입은 배포하지 않는다.
for (const file of await readdir(dist)) {
  if (file.endsWith('.d.ts') && file !== 'index.d.ts') await rm(path.join(dist, file));
}
// 데모 페이지는 파일로 바로 열어도 동작하도록 같은 폴더의 파일을 쓴다.
await copyFile(path.join(dist, 'josa-fix.min.js'), path.join(root, 'demo', 'josa-fix.min.js'));
await copyFile(path.join(dist, 'index.d.ts'), path.join(dist, 'index.d.cts'));
