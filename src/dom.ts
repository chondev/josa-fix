import { findDisplayedEnding, isInlineTag, MAX_LOOKBEHIND } from './ending.js';
import { choose, NOTATION } from './josa.js';

const TEXT_NODE = 3;

/** 화면에 보이지 않아 앞 단어를 찾을 때도 건너뛰는 요소 */
const INVISIBLE = 'script, style, template, noscript';

/** 바꾸지 않는 요소. value가 없는 option은 글자가 곧 전송되는 값이다. */
const IGNORED =
  'code, pre, textarea, option:not([value]), [contenteditable]:not([contenteditable="false" i]), [data-josa-ignore]';

/** 글자가 아닌 것이 보이는 요소. 바로 뒤의 조사는 판별할 수 없다. */
const REPLACED = 'img, input, select, textarea, button, svg, math, canvas, video, audio, iframe, object, embed';

function isInline(node: Node): boolean {
  return node.nodeType === TEXT_NODE || isInlineTag((node as Element).localName ?? '');
}

/** root 안의 텍스트 노드에서 조사 표기를 바꾼다. 요소는 새로 만들지 않으므로 이벤트가 유지된다. */
export function applyTo(root: Node, ignore?: string): void {
  const ignored = ignore ? `${IGNORED}, ${ignore}` : IGNORED;
  const element = root.nodeType === TEXT_NODE ? root.parentElement : (root as Element);
  if (element?.closest?.(`${INVISIBLE}, ${ignored}`)) return;

  // root가 문단 일부면 문단 처음부터 읽어 root 앞의 단어도 찾는다.
  let start = root;
  while (isInline(start) && start.parentNode) start = start.parentNode;

  /** 지금까지 읽은, 화면에 보이는 글자 */
  let before = '';
  const read = (text: string) => {
    before = (before + text).slice(-MAX_LOOKBEHIND);
  };

  const visit = (node: Node, inRoot: boolean, editable: boolean): void => {
    inRoot ||= node === root;

    if (node.nodeType === TEXT_NODE) {
      const { data } = node as Text;
      if (inRoot && editable) {
        const fixed = data.replace(NOTATION, (notation: string, offset: number) => {
          const ending = findDisplayedEnding((before + data.slice(0, offset)).slice(-MAX_LOOKBEHIND));
          return ending ? choose(notation, ending) : notation;
        });
        if (fixed !== data) (node as Text).data = fixed;
      }
      // 소스의 줄바꿈은 화면에서 공백이다.
      read(data.slice(-MAX_LOOKBEHIND).replace(/\s/g, ' '));
      return;
    }

    const el = node as Element;
    if (el.matches) {
      if (el.matches(INVISIBLE)) return;
      if (editable && el.matches(ignored)) editable = false;
    } else if (!node.firstChild) {
      return; // 주석
    }

    const inline = isInline(node);
    if (!inline) read('\n');
    // 바꾸는 동안 목록이 달라져도 안전하도록 다음 노드를 하나씩 찾는다.
    for (let child = node.firstChild; child; child = child.nextSibling) visit(child, inRoot, editable);
    if (el.matches?.(REPLACED)) read('\ufffc');
    else if (!inline) read('\n');
  };

  visit(start, false, true);
}
