import { type ReactNode, useRef } from 'react';
import type { AppStateApi } from '../../hooks/useAppState';
import { clearState, createDefaultState, exportStateAsJson, importStateFromJson } from '../../services/storage';
import type { EngineMode, FontSize, TabSize, ThemeMode } from '../../types/models';
import { ENGINE_OPTIONS } from '../Editor/EditorScreen';
import { Button, type ConfirmRequest } from '../Layout/Modal';
import { useToast } from '../Layout/Toast';

interface Props {
  app: AppStateApi;
  requestConfirm: (req: ConfirmRequest) => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-3 text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h2>
      {children}
    </section>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm text-slate-600 dark:text-slate-300">{label}</span>
      <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-md px-3 py-1.5 text-sm font-semibold ${
              value === o.value
                ? 'bg-white text-teal-700 shadow dark:bg-slate-950 dark:text-teal-300'
                : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsScreen({ app, requestConfirm }: Props) {
  const { state, updateSettings } = app;
  const s = state.settings;
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const onImportFile = async (file: File | undefined) => {
    if (!file) return;
    let text = '';
    try {
      text = await file.text();
    } catch {
      toast.show('ファイルを読み込めませんでした。', 'error');
      return;
    }
    const res = importStateFromJson(text);
    if (!res.ok) {
      toast.show(res.message, 'error');
      return;
    }
    requestConfirm({
      title: 'バックアップの読み込み',
      message: `保存コード ${res.state.snippets.length} 件・自作項目 ${res.state.customItems.length} 件を含むバックアップで、現在のデータを上書きします。よろしいですか？`,
      actions: [
        {
          label: '上書きして読み込む',
          tone: 'danger',
          onClick: () => {
            app.replaceState(res.state);
            toast.show('バックアップを読み込みました', 'success');
          },
        },
      ],
    });
  };

  return (
    <div className="space-y-4">
      <Section title="外観・エディタ">
        <Segmented<ThemeMode>
          label="テーマ"
          value={s.theme}
          options={[
            { value: 'light', label: 'ライト' },
            { value: 'dark', label: 'ダーク' },
          ]}
          onChange={(theme) => updateSettings({ theme })}
        />
        <Segmented<FontSize>
          label="文字サイズ"
          value={s.fontSize}
          options={[
            { value: 12, label: '12px' },
            { value: 14, label: '14px' },
            { value: 16, label: '16px' },
          ]}
          onChange={(fontSize) => updateSettings({ fontSize })}
        />
        <Segmented<TabSize>
          label="インデント幅"
          value={s.tabSize}
          options={[
            { value: 2, label: '2' },
            { value: 4, label: '4' },
          ]}
          onChange={(tabSize) => updateSettings({ tabSize })}
        />
      </Section>

      <Section title="実行環境（デフォルト）">
        <div className="space-y-2">
          {ENGINE_OPTIONS.map((o) => (
            <label key={o.id} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="engine"
                checked={s.engine === o.id}
                onChange={() => updateSettings({ engine: o.id as EngineMode })}
                className="h-4 w-4 accent-teal-700"
              />
              {o.label}
            </label>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Judge0 CE（OpenJDK 17）と Wandbox はどちらも無料の公開サービスです。書いたコードはそれらのサーバーへ送信されるため、個人情報やパスワードは書かないでください。「自動」では Judge0
          に接続できないときだけ Wandbox に切り替えます。
        </p>
      </Section>

      <Section title="iPhone のホーム画面に追加する">
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
          <li>Safari でこのページを開きます。</li>
          <li>画面下部の共有ボタン（□に↑のアイコン）をタップします。</li>
          <li>メニューを下へスクロールし「ホーム画面に追加」を選びます。</li>
          <li>名前を確認して右上の「追加」をタップします。</li>
          <li>ホーム画面の DokoJava アイコンから起動すると、全画面のアプリとして使えます。</li>
        </ol>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          オフラインでも画面・保存コード・虎の巻は表示できますが、Java の実行には通信が必要です。
        </p>
      </Section>

      <Section title="データのバックアップ">
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          データはこの端末のブラウザ内にのみ保存されます。機種変更や Safari のデータ削除に備えて、定期的に書き出してください。
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => {
              const r = exportStateAsJson(state);
              toast.show(r.ok ? 'JSON を書き出しました' : r.message, r.ok ? 'success' : 'error');
            }}
          >
            JSON で書き出し
          </Button>
          <Button tone="neutral" onClick={() => fileRef.current?.click()}>
            JSON を読み込み
          </Button>
          <Button
            tone="danger"
            onClick={() =>
              requestConfirm({
                title: 'データの初期化',
                message: '保存コード・進捗・自作項目・設定をすべて削除して初期状態に戻します。この操作は元に戻せません。',
                actions: [
                  {
                    label: '初期化する',
                    tone: 'danger',
                    onClick: () => {
                      const r = clearState();
                      app.replaceState(createDefaultState());
                      toast.show(r.ok ? '初期化しました' : r.message, r.ok ? 'success' : 'error');
                    },
                  },
                ],
              })
            }
          >
            初期化
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            void onImportFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </Section>

      <p className="pb-2 text-center text-xs text-slate-400">
        DokoJava Mobile v{__APP_VERSION__} ・ 『スッキリわかるJava入門 第4版』の学習補助用の非公式アプリです。
      </p>
    </div>
  );
}
