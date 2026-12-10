import type { ReactNode } from 'react'

const ICONS = {
  home: 'M12 3 2.5 11.5h3V20h5v-5.5h3V20h5v-8.5h3z',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 15h-2v-6h2v6Zm0-8h-2V7h2v2Z',
  map: 'M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z',
  deals: 'M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7c0 .5.2 1 .6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8ZM6.5 8A1.5 1.5 0 1 1 6.5 5a1.5 1.5 0 0 1 0 3Z',
  program: 'M7 2v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2H7Zm12 8v10H5V10h14Z',
}

export interface PhoneTab<T extends string> {
  id: T
  label: string
  icon: keyof typeof ICONS
  /** Un punct pe tab când e ceva nou acolo. */
  badge?: boolean
}

/** Bara de taburi de jos: navighează între secțiuni, cu pictogramă și etichetă, mereu vizibilă. */
export function TabBar<T extends string>(props: { tabs: PhoneTab<T>[]; value: T; onChange: (id: T) => void }) {
  const at = props.tabs.findIndex((t) => t.id === props.value)
  return (
    <nav className="tabbar" aria-label="Secțiuni" style={{ ['--n' as string]: props.tabs.length, ['--i' as string]: at }}>
      {/* pastila tabului curent: alunecă de la un tab la altul */}
      {at >= 0 && <span className="tab-pill" aria-hidden="true" />}
      {props.tabs.map((t) => (
        <button
          key={t.id}
          className={props.value === t.id ? 'active' : ''}
          aria-current={props.value === t.id ? 'page' : undefined}
          onClick={() => props.onChange(t.id)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICONS[t.icon]} />
          </svg>
          {t.label}
          {t.badge && <span className="dot" aria-label="noutăți" />}
        </button>
      ))}
    </nav>
  )
}

/** Rama de telefon din HUD, cu bara de stare. Doar pentru previzualizare: aplicația reală de la /p nu o desenează. */
export function PhoneFrame({ clock, children }: { clock: string; children: ReactNode }) {
  return (
    <div className="device">
      <span className="device-island" aria-hidden="true" />
      <div className="device-status" aria-hidden="true">
        <span>{clock}</span>
        <svg viewBox="0 0 54 14" width="54" height="14">
          <rect x="0" y="8" width="3" height="6" rx="1" />
          <rect x="5" y="5" width="3" height="9" rx="1" />
          <rect x="10" y="2" width="3" height="12" rx="1" />
          <rect x="15" y="0" width="3" height="14" rx="1" opacity=".35" />
          <rect x="28" y="1" width="22" height="12" rx="3.5" fill="none" stroke="currentColor" />
          <rect x="30" y="3" width="13" height="8" rx="2" />
          <rect x="51.5" y="5" width="2" height="4" rx="1" />
        </svg>
      </div>
      {children}
    </div>
  )
}
