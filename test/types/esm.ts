import i18next from 'i18next';
import { addWords, apply, attach, fix, i18next as josaFix, version } from 'josa-fix';

i18next.use(josaFix).init({ postProcess: [josaFix.name] });

addWords({ LaTeX: '레이텍' });
const results: string[] = [fix('사과은(는)'), attach(3, '을/를'), version];
export default results;

apply(document.querySelector('#message'));
apply(document.body, { ignore: '.editor' });

// @ts-expect-error 조사 표기가 필요하다
attach('사과');
