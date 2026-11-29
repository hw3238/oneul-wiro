import { CalendarIcon, Pen, Person, WallIcon } from './Icons';

export type Tab = 'write' | 'wall' | 'calendar' | 'my';

export function BottomNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const items: Array<{ key: Tab; label: string; icon: JSX.Element }> = [
    { key: 'write', label: '쓰기', icon: <Pen /> },
    { key: 'wall', label: '오늘의 벽', icon: <WallIcon /> },
    { key: 'calendar', label: '마음 달력', icon: <CalendarIcon /> },
    { key: 'my', label: '내 마음', icon: <Person /> },
  ];

  return (
    <nav className="bottom-nav" aria-label="주요 화면">
      {items.map((item) => (
        <button
          key={item.key}
          type="button"
          className={`nav-item${tab === item.key ? ' sel' : ''}`}
          onClick={() => onTab(item.key)}
          aria-current={tab === item.key ? 'page' : undefined}
          data-testid={`nav-${item.key}`}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  );
}
