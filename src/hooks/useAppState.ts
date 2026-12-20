import { useCallback, useEffect, useRef, useState } from 'react';
import { loadState, newId, saveState } from '../services/storage';
import type {
  AppSettings,
  CustomChapterItem,
  PersistedState,
  ProgressStatus,
  SavedSnippet,
} from '../types/models';

const SAVE_DEBOUNCE_MS = 300;

export interface EditorDoc {
  chapterId: number;
  title: string;
  code: string;
  stdin: string;
}

/** アプリ全体の状態管理と自動保存（300ms デバウンス） */
export function useAppState(onSaveError: (message: string) => void) {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(state);
  const lastErrorAt = useRef(0);
  const errorRef = useRef(onSaveError);
  errorRef.current = onSaveError;

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const res = saveState(latest.current);
    // 同じエラーを連続でトーストしない（10秒に1回まで）
    if (!res.ok && Date.now() - lastErrorAt.current > 10_000) {
      lastErrorAt.current = Date.now();
      errorRef.current(res.message);
    }
  }, []);

  useEffect(() => {
    latest.current = state;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DEBOUNCE_MS);
  }, [state, flush]);

  // アプリを閉じる・バックグラウンドに回る直前に確実に保存
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, [flush]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const setCode = useCallback((activeCode: string) => setState((s) => ({ ...s, activeCode })), []);
  const setStdin = useCallback((activeStdin: string) => setState((s) => ({ ...s, activeStdin })), []);
  const setTitle = useCallback((activeTitle: string) => setState((s) => ({ ...s, activeTitle })), []);

  const openDoc = useCallback((doc: EditorDoc) => {
    setState((s) => ({
      ...s,
      activeChapterId: doc.chapterId,
      activeTitle: doc.title,
      activeCode: doc.code,
      activeStdin: doc.stdin,
      progress:
        (s.progress[doc.chapterId] ?? 'todo') === 'todo'
          ? { ...s.progress, [doc.chapterId]: 'doing' }
          : s.progress,
    }));
  }, []);

  /** 現在のエディタ内容を保存（同名・同章があれば上書き） */
  const saveSnippet = useCallback((): 'created' | 'updated' => {
    const title = state.activeTitle.trim() || '無題';
    const existing = state.snippets.find((x) => x.title === title && x.chapterId === state.activeChapterId);
    const now = new Date().toISOString();
    if (existing) {
      setState((s) => ({
        ...s,
        snippets: s.snippets.map((x) =>
          x.id === existing.id ? { ...x, code: s.activeCode, stdin: s.activeStdin, updatedAt: now } : x,
        ),
      }));
      return 'updated';
    }
    const id = newId();
    setState((s) => {
      const snip: SavedSnippet = {
        id,
        title,
        chapterId: s.activeChapterId,
        code: s.activeCode,
        stdin: s.activeStdin,
        updatedAt: now,
      };
      return { ...s, snippets: [snip, ...s.snippets] };
    });
    return 'created';
  }, [state.activeTitle, state.activeChapterId, state.snippets]);

  const deleteSnippet = useCallback((id: string) => {
    setState((s) => ({ ...s, snippets: s.snippets.filter((x) => x.id !== id) }));
  }, []);

  const setProgress = useCallback((chapterId: number, status: ProgressStatus) => {
    setState((s) => ({ ...s, progress: { ...s.progress, [chapterId]: status } }));
  }, []);

  const addCustomItem = useCallback((item: Omit<CustomChapterItem, 'id'>) => {
    setState((s) => ({ ...s, customItems: [...s.customItems, { ...item, id: newId() }] }));
  }, []);

  const deleteCustomItem = useCallback((id: string) => {
    setState((s) => ({ ...s, customItems: s.customItems.filter((x) => x.id !== id) }));
  }, []);

  const replaceState = useCallback((next: PersistedState) => setState(next), []);

  return {
    state,
    updateSettings,
    setCode,
    setStdin,
    setTitle,
    openDoc,
    saveSnippet,
    deleteSnippet,
    setProgress,
    addCustomItem,
    deleteCustomItem,
    replaceState,
  };
}

export type AppStateApi = ReturnType<typeof useAppState>;
