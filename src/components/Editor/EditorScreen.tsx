import { useRef, useState } from 'react';
import { findChapter } from '../../data/chapters';
import type { AppStateApi, EditorDoc } from '../../hooks/useAppState';
import { useKeyboardInset } from '../../hooks/useKeyboardInset';
import type { useRunner } from '../../hooks/useRunner';
import { extractLineNumber } from '../../services/errorParser';
import type { EngineMode } from '../../types/models';
import type { ConfirmRequest } from '../Layout/Modal';
import { useToast } from '../Layout/Toast';
import { CodeEditor, type CodeEditorHandle } from './CodeEditor';
import { OutputConsole } from './OutputConsole';
import { SnippetsModal } from './SnippetsModal';
import { StdinPanel } from './StdinPanel';
import { SymbolBar } from './SymbolBar';

export const ENGINE_OPTIONS: { id: EngineMode; label: string }[] = [
  { id: 'auto', label: '自動（Judge0→Wandbox）' },
  { id: 'judge0', label: 'Judge0（JDK 17）' },
  { id: 'wandbox', label: 'Wandbox（OpenJDK）' },
];

interface Props {
  app: AppStateApi;
  runner: ReturnType<typeof useRunner>;
  requestConfirm: (req: ConfirmRequest) => void;
  requestOpen: (doc: EditorDoc) => void;
  onNewDoc: () => void;
  onEditorFocusChange: (focused: boolean) => void;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 下のフォールバックへ */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

export function EditorScreen({ app, runner, requestConfirm, requestOpen, onNewDoc, onEditorFocusChange }: Props) {
  const { state } = app;
  const toast = useToast();
  const editorRef = useRef<CodeEditorHandle>(null);
  const [focused, setFocused] = useState(false);
  const [snippetsOpen, setSnippetsOpen] = useState(false);
  const keyboardInset = useKeyboardInset();
  const chapter = findChapter(state.activeChapterId);
  const errorLine =
    runner.result && runner.result.statusType !== 'ok' && runner.ranCode === state.activeCode
      ? extractLineNumber(runner.result.rawError || runner.result.output)
      : null;

  const handleFocus = (f: boolean) => {
    setFocused(f);
    onEditorFocusChange(f);
  };

  const handleSave = () => {
    const r = app.saveSnippet();
    toast.show(r === 'updated' ? `「${state.activeTitle || '無題'}」を上書き保存しました` : '保存一覧に追加しました', 'success');
  };

  const handleCopy = async () => {
    const ok = await copyText(state.activeCode);
    toast.show(ok ? 'コードをコピーしました' : 'コピーできませんでした。長押しで選択してコピーしてください。', ok ? 'success' : 'error');
  };

  const handleRun = () => {
    if (!state.activeCode.trim()) {
      toast.show('コードが空です。', 'error');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      toast.show('オフラインのため実行できません。通信できる場所で再度お試しください。', 'error');
      return;
    }
    void runner.run(state.activeCode, state.activeStdin, state.settings.engine);
  };

  return (
    <div className="space-y-3">
      {/* 上段バー */}
      <div className="flex items-center gap-2">
        <span className="shrink-0 rounded-md bg-teal-700 px-2 py-1 text-xs font-bold text-white">
          第{state.activeChapterId}章
        </span>
        <button
          type="button"
          onClick={() => setSnippetsOpen(true)}
          className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
          title={chapter?.title}
        >
          {state.activeTitle || '無題'} <span className="text-xs text-slate-400">▾</span>
        </button>
        <div className="flex shrink-0 gap-1">
          {[
            { label: '保存', onClick: handleSave },
            { label: 'コピー', onClick: () => void handleCopy() },
            { label: '新規', onClick: onNewDoc },
          ].map((b) => (
            <button
              key={b.label}
              type="button"
              onClick={b.onClick}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* 実行バー */}
      <div className="flex items-center gap-2">
        <select
          value={state.settings.engine}
          onChange={(e) => app.updateSettings({ engine: e.target.value as EngineMode })}
          aria-label="実行環境"
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-2 text-[16px] text-slate-700 md:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          {ENGINE_OPTIONS.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        {runner.running ? (
          <button
            type="button"
            onClick={runner.cancel}
            className="flex shrink-0 items-center gap-2 rounded-lg bg-slate-600 px-4 py-2 text-sm font-bold text-white"
          >
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
            中止
          </button>
        ) : (
          <button
            type="button"
            onClick={handleRun}
            className="shrink-0 rounded-lg bg-teal-700 px-5 py-2 text-sm font-bold text-white shadow hover:bg-teal-800"
          >
            ▶ 実行
          </button>
        )}
      </div>

      <SymbolBar
        onInsert={(t) => editorRef.current?.insert(t)}
        floatingBottom={focused && keyboardInset > 0 ? keyboardInset : null}
      />

      <CodeEditor
        ref={editorRef}
        value={state.activeCode}
        onChange={app.setCode}
        fontSize={state.settings.fontSize}
        tabSize={state.settings.tabSize}
        errorLine={errorLine}
        onFocusChange={handleFocus}
      />

      <StdinPanel value={state.activeStdin} onChange={app.setStdin} />

      <OutputConsole
        running={runner.running}
        result={runner.result}
        stale={runner.ranCode !== null && runner.ranCode !== state.activeCode}
        onJumpLine={(n) => editorRef.current?.focusLine(n)}
        onClear={runner.clear}
      />

      {/* キーボード表示中に固定した記号バーで最下部が隠れないための余白 */}
      {focused && keyboardInset > 0 && <div className="h-14" aria-hidden="true" />}

      <SnippetsModal
        open={snippetsOpen}
        onClose={() => setSnippetsOpen(false)}
        title={state.activeTitle}
        chapterId={state.activeChapterId}
        onRename={app.setTitle}
        onChangeChapter={(id) =>
          app.openDoc({ chapterId: id, title: state.activeTitle, code: state.activeCode, stdin: state.activeStdin })
        }
        snippets={state.snippets}
        onOpenSnippet={(s) => {
          setSnippetsOpen(false);
          requestOpen({ chapterId: s.chapterId, title: s.title, code: s.code, stdin: s.stdin });
        }}
        onDeleteSnippet={(s) =>
          requestConfirm({
            title: '保存コードの削除',
            message: `「${s.title}」を削除します。この操作は元に戻せません。`,
            actions: [
              {
                label: '削除する',
                tone: 'danger',
                onClick: () => {
                  app.deleteSnippet(s.id);
                  toast.show('削除しました');
                },
              },
            ],
          })
        }
      />
    </div>
  );
}
