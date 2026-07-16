'use client'

const LOCALES = [
  { code: 'es', label: 'ES', full: 'Español' },
  { code: 'en', label: 'EN', full: 'English' },
  { code: 'pt', label: 'PT', full: 'Português' },
]

export function LanguageSwitcher({ current }: { current: string }) {
  function setLocale(locale: string) {
    document.cookie = `locale=${locale}; path=/; max-age=31536000`
    window.location.reload()
  }

  return (
    <div className="flex gap-1">
      {LOCALES.map(l => (
        <button key={l.code} onClick={() => setLocale(l.code)} title={l.full}
          className="text-xs px-2 py-1 rounded transition-colors"
          style={{
            backgroundColor: current === l.code ? 'rgba(123,91,242,0.3)' : 'transparent',
            color: current === l.code ? '#C4B5FD' : 'rgba(255,255,255,0.4)',
            fontWeight: current === l.code ? 600 : 400,
          }}>
          {l.label}
        </button>
      ))}
    </div>
  )
}
