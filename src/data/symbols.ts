/** iPhone 用のワンタップ記号アシストバー定義 */
export interface SymbolKey {
  label: string;
  /** 挿入する文字列。'\t' は設定のインデント幅のスペースに変換される */
  insert: string;
  /** 挿入後のカーソル位置（insert 先頭からのオフセット）。省略時は末尾 */
  cursorOffset?: number;
  aria?: string;
}

export const SYMBOL_KEYS: SymbolKey[] = [
  { label: 'Tab', insert: '\t', aria: 'インデント' },
  { label: '{', insert: '{' },
  { label: '}', insert: '}' },
  { label: ';', insert: ';' },
  { label: '(', insert: '(' },
  { label: ')', insert: ')' },
  { label: '"', insert: '"' },
  { label: "'", insert: "'" },
  { label: '=', insert: '=' },
  { label: '<', insert: '<' },
  { label: '>', insert: '>' },
  { label: '[', insert: '[' },
  { label: ']', insert: ']' },
  { label: '&&', insert: '&&' },
  { label: '||', insert: '||' },
  { label: '!=', insert: '!=' },
  { label: '->', insert: '->' },
  { label: '+', insert: '+' },
  { label: '-', insert: '-' },
  { label: '.', insert: '.' },
  { label: ',', insert: ',' },
  { label: '!', insert: '!' },
  { label: '%', insert: '%' },
  { label: '/', insert: '/' },
  { label: '*', insert: '*' },
];
