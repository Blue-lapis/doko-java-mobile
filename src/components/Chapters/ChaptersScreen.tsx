import { useMemo, useState } from 'react';
import { BLANK_TEMPLATE, CHAPTERS, PART_FILTERS, TOTAL_CHAPTERS } from '../../data/chapters';
import type { AppStateApi, EditorDoc } from '../../hooks/useAppState';
import type { ChapterPart, ProgressStatus } from '../../types/models';
import { Button, type ConfirmRequest } from '../Layout/Modal';
import { useToast } from '../Layout/Toast';
import { CustomItemModal } from './CustomItemModal';

const NEXT_STATUS: Record<ProgressStatus, ProgressStatus> = { todo: 'doing', doing: 'done', done: 'todo' };
const STATUS_VIEW: Record<ProgressStatus, { label: string; cls: string }> = {
  todo: { label: '未着手', cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
  doing: { label: '学習中', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  done: { label: '✓ 完了', cls: 'bg-teal-700 text-white' },
};

interface Props {
  app: AppStateApi;
  requestOpen: (doc: EditorDoc) => void;
  requestConfirm: (req: ConfirmRequest) => void;
}

export function ChaptersScreen({ app, requestOpen, requestConfirm }: Props) {
  const { state } = app;
  const toast = useToast();
  const [filter, setFilter] = useState<'all' | ChapterPart>('all');
  const [query, setQuery] = useState('');
  const [modalChapter, setModalChapter] = useState<number | null>(null);

  const doneCount = CHAPTERS.filter((c) => state.progress[c.id] === 'done').length;
  const percent = Math.round((doneCount / TOTAL_CHAPTERS) * 100);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHAPTERS.filter((c) => {
      if (filter !== 'all' && c.part !== filter) return false;
      if (!q) return true;
      const customText = state.customItems
        .filter((i) => i.chapterId === c.id)
        .map((i) => `${i.title} ${i.note}`)
        .join(' ');
      return [`第${c.id}章`, c.title, c.summary, c.challenge ?? '', customText].some((t) => t.toLowerCase().includes(q));
    });
  }, [filter, query, state.customItems]);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">全体の進捗</p>
            <p className="text-2xl font-extrabold text-slate-800 dark:text-slate-100">
              {doneCount} <span className="text-base font-semibold text-slate-400">/ {TOTAL_CHAPTERS}章</span>
              <span className="ml-2 text-base text-teal-700 dark:text-teal-300">{percent}%</span>
            </p>
          </div>
          <Button onClick={() => setModalChapter(state.activeChapterId)}>＋ 課題・メモ追加</Button>
        </div>
        <div
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="完了した章の割合"
        >
          <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${percent}%` }} />
        </div>
      </section>

      <div className="space-y-2">
        <div className="scrollbar-none flex gap-1.5 overflow-x-auto">
          {PART_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-semibold ${
                filter === f.id
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="キーワードで章を検索（例: 配列、継承）"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-[16px] dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      {visible.length === 0 && <p className="text-center text-sm text-slate-500">該当する章がありません。</p>}

      <ul className="space-y-3">
        {visible.map((c) => {
          const status = state.progress[c.id] ?? 'todo';
          const items = state.customItems.filter((i) => i.chapterId === c.id);
          return (
            <li
              key={c.id}
              className={`rounded-2xl border bg-white p-4 dark:bg-slate-900 ${
                c.id === state.activeChapterId
                  ? 'border-teal-500 dark:border-teal-600'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-500">
                    {c.partLabel} ・ 第{c.id}章
                  </p>
                  <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">{c.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => app.setProgress(c.id, NEXT_STATUS[status])}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${STATUS_VIEW[status].cls}`}
                  aria-label={`第${c.id}章の進捗: ${STATUS_VIEW[status].label}（タップで変更）`}
                >
                  {STATUS_VIEW[status].label}
                </button>
              </div>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{c.summary}</p>

              {c.challenge && (
                <p className="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-900 dark:bg-teal-950/50 dark:text-teal-200">
                  <span className="font-bold">演習: </span>
                  {c.challenge}
                </p>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                {c.starterCode ? (
                  <Button
                    onClick={() =>
                      requestOpen({
                        chapterId: c.id,
                        title: c.starterTitle ?? c.title,
                        code: c.starterCode ?? BLANK_TEMPLATE,
                        stdin: c.starterStdin ?? '',
                      })
                    }
                  >
                    エディタで開く{c.starterTitle ? `：${c.starterTitle}` : ''}
                  </Button>
                ) : (
                  <Button
                    tone="neutral"
                    onClick={() => requestOpen({ chapterId: c.id, title: `第${c.id}章 練習`, code: BLANK_TEMPLATE, stdin: '' })}
                  >
                    白紙で練習を始める
                  </Button>
                )}
                <Button tone="ghost" onClick={() => setModalChapter(c.id)}>
                  ＋ 自作の課題
                </Button>
              </div>

              {items.length > 0 && (
                <ul className="mt-3 space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  {items.map((i) => (
                    <li key={i.id} className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">
                      <div className="flex items-center gap-2">
                        <p className="min-w-0 flex-1 truncate text-sm font-semibold">📝 {i.title}</p>
                        {i.code.trim() && (
                          <Button
                            tone="ghost"
                            className="!px-2 !py-1 text-xs"
                            onClick={() => requestOpen({ chapterId: i.chapterId, title: i.title, code: i.code, stdin: i.stdin })}
                          >
                            読込
                          </Button>
                        )}
                        <Button
                          tone="neutral"
                          className="!px-2 !py-1 text-xs"
                          onClick={() =>
                            requestConfirm({
                              title: '自作項目の削除',
                              message: `「${i.title}」を削除します。この操作は元に戻せません。`,
                              actions: [
                                {
                                  label: '削除する',
                                  tone: 'danger',
                                  onClick: () => {
                                    app.deleteCustomItem(i.id);
                                    toast.show('削除しました');
                                  },
                                },
                              ],
                            })
                          }
                        >
                          削除
                        </Button>
                      </div>
                      {i.note && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600 dark:text-slate-400">{i.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <CustomItemModal
        open={modalChapter !== null}
        initialChapterId={modalChapter ?? 0}
        currentCode={state.activeCode}
        currentStdin={state.activeStdin}
        onClose={() => setModalChapter(null)}
        onSubmit={(item) => {
          app.addCustomItem(item);
          toast.show(`第${item.chapterId}章に「${item.title}」を追加しました`, 'success');
        }}
      />
    </div>
  );
}
