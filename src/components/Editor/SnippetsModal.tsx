import { CHAPTERS } from '../../data/chapters';
import type { SavedSnippet } from '../../types/models';
import { Button, Modal } from '../Layout/Modal';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  chapterId: number;
  onRename: (title: string) => void;
  onChangeChapter: (chapterId: number) => void;
  snippets: SavedSnippet[];
  onOpenSnippet: (s: SavedSnippet) => void;
  onDeleteSnippet: (s: SavedSnippet) => void;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function SnippetsModal(props: Props) {
  const { open, onClose, title, chapterId, onRename, onChangeChapter, snippets, onOpenSnippet, onDeleteSnippet } =
    props;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="コード名と保存一覧"
      footer={
        <Button tone="neutral" onClick={onClose}>
          閉じる
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="text-xs font-semibold text-slate-500">編集中のコード名</span>
          <input
            value={title}
            onChange={(e) => onRename(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[16px] dark:border-slate-700 dark:bg-slate-950"
            placeholder="例: 第3章 FizzBuzz 練習"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-500">関連する章</span>
          <select
            value={chapterId}
            onChange={(e) => onChangeChapter(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[16px] dark:border-slate-700 dark:bg-slate-950"
          >
            {CHAPTERS.map((c) => (
              <option key={c.id} value={c.id}>
                第{c.id}章 {c.title}
              </option>
            ))}
          </select>
        </label>

        <h3 className="pt-2 text-sm font-bold">保存したコード（{snippets.length}件）</h3>
        {snippets.length === 0 ? (
          <p className="text-slate-500">まだ保存したコードはありません。エディタの「保存」で追加できます。</p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {snippets.map((s) => (
              <li key={s.id} className="flex items-center gap-2 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{s.title}</p>
                  <p className="text-xs text-slate-500">
                    第{s.chapterId}章 ・ {formatDate(s.updatedAt)}
                  </p>
                </div>
                <Button tone="ghost" onClick={() => onOpenSnippet(s)}>
                  開く
                </Button>
                <Button tone="neutral" onClick={() => onDeleteSnippet(s)} aria-label={`${s.title} を削除`}>
                  削除
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
