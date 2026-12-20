import { useState } from 'react';

interface Props {
  value: string;
  onChange: (v: string) => void;
}

/** 折りたたみ式の標準入力欄（Scanner 用） */
export function StdinPanel({ value, onChange }: Props) {
  const [open, setOpen] = useState(value.length > 0);
  const hasInput = value.trim().length > 0;
  return (
    <div className="rounded-xl border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-3 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200"
      >
        <span className="flex items-center gap-2">
          標準入力（stdin）
          {hasInput && (
            <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-bold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
              入力あり
            </span>
          )}
        </span>
        <span className="text-slate-400" aria-hidden="true">
          {open ? '▲' : '▼'}
        </span>
      </button>
      {open && (
        <div className="border-t border-slate-200 p-2 dark:border-slate-800">
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={3}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder={'Scanner で読み取る値を入力（例: 17 5）\n改行や半角スペースで区切ります'}
            aria-label="標準入力"
            className="w-full resize-y rounded-lg bg-slate-50 px-2 py-1.5 font-mono text-[16px] text-slate-800 outline-none focus:ring-2 focus:ring-teal-600 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      )}
    </div>
  );
}
