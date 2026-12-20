import type { TabId } from '../../types/models';

export const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'editor', label: 'エディタ', icon: '⌨️' },
  { id: 'chapters', label: '学習章', icon: '📘' },
  { id: 'guide', label: '虎の巻', icon: '🐯' },
  { id: 'settings', label: '設定', icon: '⚙️' },
];

interface NavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
}

export function Header({ active, onChange }: NavProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 pt-safe pl-safe pr-safe backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-4">
        <h1 className="flex items-center gap-2 text-base font-extrabold tracking-tight text-teal-700 dark:text-teal-300">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-teal-700 font-mono text-sm text-white">{'{J}'}</span>
          DokoJava <span className="font-medium text-slate-500 dark:text-slate-400">Mobile</span>
        </h1>
        <nav className="hidden gap-1 md:flex" aria-label="メインナビゲーション">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChange(t.id)}
              aria-current={active === t.id ? 'page' : undefined}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${
                active === t.id
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function BottomTabBar({ active, onChange, hidden }: NavProps & { hidden: boolean }) {
  if (hidden) return null;
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-safe pl-safe pr-safe backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95"
      aria-label="メインナビゲーション"
    >
      <div className="grid grid-cols-4">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-current={active === t.id ? 'page' : undefined}
            className={`flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${
              active === t.id ? 'text-teal-700 dark:text-teal-300' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            <span className="text-lg leading-none" aria-hidden="true">
              {t.icon}
            </span>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
