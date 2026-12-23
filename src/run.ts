import { findEnding } from './ending.js';
import { choose, NOTATION } from './josa.js';

/** 조각 안에서 바꿀 범위와 조사 */
export type Edit = [start: number, end: number, josa: string];

interface Piece {
  start: number;
  end: number;
  write?: (edits: Edit[]) => void;
}

const NOTATIONS = new RegExp(NOTATION, 'g');

/**
 * 화면에서 줄이 나뉘지 않고 이어지는 글. 태그나 텍스트 노드로 나뉜 조각을 이어 붙여,
 * 조사 표기의 앞 단어와 바로 뒤의 글자를 함께 본다.
 */
export class TextRun {
  text = '';
  private pieces: Piece[] = [];

  /** @param write 바꿀 수 있는 조각이면 결과를 받을 함수 */
  add(text: string, write?: (edits: Edit[]) => void): void {
    const start = this.text.length;
    this.text += text;
    this.pieces.push({ start, end: this.text.length, write });
  }

  /** 조사를 정해 조각마다 알리고 비운다. */
  flush(): void {
    const { text, pieces } = this;
    this.text = '';
    this.pieces = [];

    let index = 0;
    let edits: Edit[] = [];
    const finish = () => {
      if (edits.length) pieces[index]!.write!(edits);
      edits = [];
    };

    for (const match of text.matchAll(NOTATIONS)) {
      const end = match.index! + match[0].length;
      while (pieces[index]!.end <= match.index!) {
        finish();
        index++;
      }
      const piece = pieces[index]!;
      // 여러 조각에 걸친 표기는 바꾸지 않는다.
      if (!piece.write || end > piece.end) continue;
      const ending = findEnding(text, match.index!);
      if (ending) edits.push([match.index! - piece.start, end - piece.start, choose(match[0], ending)]);
    }
    finish();
  }
}

export function applyEdits(text: string, edits: Edit[]): string {
  let result = '';
  let last = 0;
  for (const [start, end, josa] of edits) {
    result += text.slice(last, start) + josa;
    last = end;
  }
  return result + text.slice(last);
}
