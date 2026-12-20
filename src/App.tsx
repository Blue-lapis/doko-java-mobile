import { useCallback, useEffect, useState } from 'react';
import { ChaptersScreen } from './components/Chapters/ChaptersScreen';
import { EditorScreen } from './components/Editor/EditorScreen';
import { GuideScreen } from './components/Guide/GuideScreen';
import { ConfirmModal, type ConfirmRequest } from './components/Layout/Modal';
import { BottomTabBar, Header } from './components/Layout/Navigation';
import { useToast } from './components/Layout/Toast';
import { SettingsScreen } from './components/Settings/SettingsScreen';
import { BLANK_TEMPLATE, CHAPTERS } from './data/chapters';
import { type EditorDoc, useAppState } from './hooks/useAppState';
import { useOnline } from './hooks/useOnline';
import { useRunner } from './hooks/useRunner';
import type { TabId } from './types/models';

export default function App() {
  const toast = useToast();
  const app = useAppState((msg) => toast.show(msg, 'error'));
  const runner = useRunner();
  const online = useOnline();
  const [tab, setTab] = useState<TabId>('editor');
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const [editorFocused, setEditorFocused] = useState(false);
  const { state } = app;

  useEffect(() => {
    const dark = state.settings.theme === 'dark';
    document.documentElement.classList.toggle('dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#020617' : '#0f766e');
  }, [state.settings.theme]);

  const changeTab = useCallback((t: TabId) => {
    setTab(t);
    window.scrollTo({ top: 0 });
  }, []);

  /** 編集中のコードが、保存済み・教材の初期コードのどれとも一致しないか */
  const isDirty = useCallback(() => {
    const code = state.activeCode;
    if (!code.trim() || code === BLANK_TEMPLATE) return false;
    if (state.snippets.some((s) => s.code === code)) return false;
    if (state.customItems.some((i) => i.code === code)) return false;
    if (CHAPTERS.some((c) => c.starterCode === code)) return false;
    return true;
  }, [state.activeCode, state.snippets, state.customItems]);

  const requestOpen = useCallback(
    (doc: EditorDoc) => {
      const open = () => {
        app.openDoc(doc);
        runner.clear();
        changeTab('editor');
      };
      if (!isDirty()) {
        open();
        return;
      }
      setConfirm({
        title: '編集中のコードがあります',
        message: `「${state.activeTitle || '無題'}」は保存一覧に保存されていません。開くと編集中の内容は置き換わります。`,
        actions: [
          { label: '上書きして開く', tone: 'danger', onClick: open },
          {
            label: '保存してから開く',
            tone: 'primary',
            onClick: () => {
              app.saveSnippet();
              toast.show('保存一覧に保存しました', 'success');
              open();
            },
          },
        ],
      });
    },
    [app, runner, changeTab, isDirty, state.activeTitle, toast],
  );

  const onNewDoc = useCallback(() => {
    requestOpen({ chapterId: state.activeChapterId, title: '無題', code: BLANK_TEMPLATE, stdin: '' });
  }, [requestOpen, state.activeChapterId]);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <Header active={tab} onChange={changeTab} />
      {!online && (
        <div className="bg-amber-100 px-4 py-1.5 text-center text-xs font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200" role="status">
          オフラインです。コードの編集・閲覧はできますが、Java の実行には通信が必要です。
        </div>
      )}
      <main className="mx-auto max-w-5xl px-3 pt-3 pb-[calc(5rem+env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] md:px-6 md:pb-10">
        {tab === 'editor' && (
          <EditorScreen
            app={app}
            runner={runner}
            requestConfirm={setConfirm}
            requestOpen={requestOpen}
            onNewDoc={onNewDoc}
            onEditorFocusChange={setEditorFocused}
          />
        )}
        {tab === 'chapters' && <ChaptersScreen app={app} requestOpen={requestOpen} requestConfirm={setConfirm} />}
        {tab === 'guide' && <GuideScreen />}
        {tab === 'settings' && <SettingsScreen app={app} requestConfirm={setConfirm} />}
      </main>
      <BottomTabBar active={tab} onChange={changeTab} hidden={tab === 'editor' && editorFocused} />
      <ConfirmModal request={confirm} onClose={() => setConfirm(null)} />
    </div>
  );
}
