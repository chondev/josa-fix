import { isInlineTag } from './html.js';
import { applyEdits, TextRun } from './run.js';

const TEXT_NODE = 3;

/** 내용이 화면에 나오지 않는 요소 */
const INVISIBLE = 'script, style, template, noscript';

/**
 * 바꾸지 않는 요소. value가 없는 option은 글자가 곧 전송되는 값이다.
 * 코드 편집기는 코드를 일반 div에 그린다. .CodeMirror는 5, .cm-editor는 6 버전이다.
 */
const IGNORED =
  'code, pre, textarea, option:not([value]), [contenteditable]:not([contenteditable="false" i]), [role="textbox" i], ' +
  '.monaco-editor, .ace_editor, .CodeMirror, .cm-editor, [data-josa-ignore]';

/** 글자가 아닌 것이 보이는 요소. 바로 뒤의 조사는 판별할 수 없다. */
const REPLACED = 'img, input, select, textarea, button, svg, math, canvas, video, audio, iframe, object, embed';

/**
 * 요소가 앞뒤 글과 놓이는 방식.
 * inline: 이어진다, block: 줄이 나뉜다, apart: 숨어 있거나 따로 떠 있어 앞뒤 글에 끼지 않는다
 */
type Flow = 'inline' | 'block' | 'apart';

function flowOf(node: Node): Flow {
  if (node.nodeType === TEXT_NODE) return 'inline';
  const el = node as Element;
  if (!el.matches || el.matches(`br, hr, ${REPLACED}`)) return 'block';

  const byName = isInlineTag(el.localName) ? 'inline' : 'block';
  const view = el.ownerDocument.defaultView;
  const style = view?.getComputedStyle(el);
  // 문서에 붙지 않은 요소는 display가 비어 있다.
  if (!style?.display) return el.hasAttribute('hidden') ? 'apart' : byName;

  const { display, position } = style;
  if (display === 'none' || position === 'absolute' || position === 'fixed') return 'apart';
  if (display === 'contents' || display.startsWith('inline')) return 'inline';
  // flex, grid의 자식은 span이어도 block으로 계산되므로 태그 이름으로 판단한다.
  const parent = el.parentElement;
  if (parent && /flex|grid/.test(view!.getComputedStyle(parent).display)) return byName;
  return 'block';
}

/** root 안의 텍스트 노드에서 조사 표기를 바꾼다. 요소는 새로 만들지 않으므로 이벤트가 유지된다. */
export function applyTo(root: Node, ignore?: string): void {
  const ignored = ignore?.trim() ? `${IGNORED}, ${ignore}` : IGNORED;
  const element = root.nodeType === TEXT_NODE ? root.parentElement : (root as Element);
  if (element?.closest?.(`${INVISIBLE}, ${ignored}`)) return;

  // root가 문단 일부면 문단 처음부터 읽어 root 앞의 단어도 찾는다.
  let start = root;
  while (start.parentNode && flowOf(start) === 'inline') start = start.parentNode;

  let run = new TextRun();
  /** 스타일을 읽는 동안 화면이 달라지지 않도록 다 읽은 뒤에 한꺼번에 바꾼다. */
  const changes: [node: Text, data: string][] = [];

  const visit = (node: Node, inRoot: boolean, editable: boolean): void => {
    inRoot ||= node === root;

    if (node.nodeType === TEXT_NODE) {
      const { data } = node as Text;
      run.add(
        data.replace(/\s/g, ' '), // 소스의 줄바꿈은 화면에서 공백이다.
        inRoot && editable ? (edits) => changes.push([node as Text, applyEdits(data, edits)]) : undefined,
      );
      return;
    }

    const el = node as Element;
    if (el.matches) {
      if (el.matches(INVISIBLE)) return;
      if (editable && el.matches(ignored)) editable = false;
    } else if (!node.firstChild) {
      return; // 주석
    }

    const flow = flowOf(node);
    const outer = run;
    // 숨은 글자는 앞 단어로 읽지 않는다. 나중에 보일 수 있으므로 안쪽 문구는 바꾼다.
    if (flow === 'apart') run = new TextRun();
    else if (flow === 'block') run.flush();

    for (let child = node.firstChild; child; child = child.nextSibling) visit(child, inRoot, editable);

    if (flow !== 'inline') run.flush();
    run = outer;
    if (el.matches?.(REPLACED)) run.add('\ufffc');
  };

  visit(start, false, true);
  run.flush();
  for (const [node, data] of changes) node.data = data;
}
