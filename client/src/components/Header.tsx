interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  const isDark = theme === 'dark';

  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand-group">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              B
            </span>
            <h1 className="brand-title">BrieflyAI</h1>
          </div>
          <p className="brand-tagline">
            Analyze articles, PDFs, and emails into clear, structured summaries.
          </p>
        </div>

        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={isDark}
        >
          <span aria-hidden="true">{isDark ? '☀' : '☾'}</span>
          <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
      </div>
    </header>
  );
}
