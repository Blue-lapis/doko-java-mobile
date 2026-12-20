import { useMemo, useState } from 'react';
import { ERROR_GUIDE } from '../../data/errorGuide';
import { searchGuide } from '../../services/errorParser';

/** 虎の巻: よくあるエラーの日本語解説を検索・一覧表示する */
export function GuideScreen() {
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchGuide(query), [query]);

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-extrabold text-slate-800 dark:text-slate-100">🐯 エラー虎の巻</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          よくあるコンパイルエラー・実行時エラー {ERROR_GUIDE.length} 件。英語のエラー文でも日本語でも検索できます。
        </p>
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="例: expected / シンボル / 全角 / Scanner"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[16px] dark:border-slate-700 dark:bg-slate-900"
      />
      <p className="text-xs text-slate-500">{results.length} 件</p>
      <ul className="space-y-3">
        {results.map((e) => (
          <li key={e.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <p className="break-all font-mono text-xs text-rose-600 dark:text-rose-400">{e.title}</p>
            <h3 className="mt-0.5 font-bold text-slate-800 dark:text-slate-100">{e.jp}</h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div>
                <dt className="inline font-semibold text-slate-700 dark:text-slate-200">原因: </dt>
                <dd className="inline text-slate-600 dark:text-slate-300">{e.cause}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700 dark:text-slate-200">直し方: </dt>
                <dd className="inline text-slate-600 dark:text-slate-300">{e.fix}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p className="text-center text-sm text-slate-500">見つかりませんでした。エラー文の一部（英単語）で検索してみてください。</p>
      )}
    </div>
  );
}
