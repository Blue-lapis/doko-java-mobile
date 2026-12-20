import { useEffect, useState } from 'react';
import { CHAPTERS } from '../../data/chapters';
import type { CustomChapterItem } from '../../types/models';
import { Button, Modal } from '../Layout/Modal';

interface Props {
  open: boolean;
  initialChapterId: number;
  currentCode: string;
  currentStdin: string;
  onClose: () => void;
  onSubmit: (item: Omit<CustomChapterItem, 'id'>) => void;
}

const fieldClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[16px] dark:border-slate-700 dark:bg-slate-950';

/** 自作の課題・メモを章に追加するモーダル */
export function CustomItemModal({ open, initialChapterId, currentCode, currentStdin, onClose, onSubmit }: Props) {
  const [chapterId, setChapterId] = useState(initialChapterId);
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  const [stdin, setStdin] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setChapterId(initialChapterId);
      setTitle('');
      setNote('');
      setCode('');
      setStdin('');
      setError('');
    }
  }, [open, initialChapterId]);

  const submit = () => {
    if (!title.trim()) {
      setError('タイトルを入力してください。');
      return;
    }
    onSubmit({ chapterId, title: title.trim(), note, code, stdin });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="課題・メモを追加"
      footer={
        <>
          <Button tone="neutral" onClick={onClose}>
            キャンセル
          </Button>
          <Button onClick={submit}>追加する</Button>
        </>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <span className="text-xs font-semibold text-slate-500">章</span>
          <select value={chapterId} onChange={(e) => setChapterId(Number(e.target.value))} className={fieldClass}>
            {CHAPTERS.map((c) => (
              <option key={c.id} value={c.id}>
                第{c.id}章 {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-500">タイトル（必須）</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} className={fieldClass} placeholder="例: 練習問題 8-1" />
        </label>
        <label className="block">
          <span className="text-xs font-semibold text-slate-500">メモ・問題文</span>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className={fieldClass} />
        </label>
        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">コード（任意）</span>
            <button
              type="button"
              onClick={() => {
                setCode(currentCode);
                setStdin(currentStdin);
              }}
              className="text-xs font-semibold text-teal-700 underline dark:text-teal-300"
            >
              エディタの内容を取り込む
            </button>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={6}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            wrap="off"
            className={`${fieldClass} font-mono text-[13px]`}
          />
        </div>
        <label className="block">
          <span className="text-xs font-semibold text-slate-500">標準入力（任意）</span>
          <input
            value={stdin}
            onChange={(e) => setStdin(e.target.value)}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className={`${fieldClass} font-mono`}
          />
        </label>
        {error && <p className="text-sm font-semibold text-rose-600">{error}</p>}
      </div>
    </Modal>
  );
}
