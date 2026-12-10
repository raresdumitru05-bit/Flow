import { useCallback, useEffect, useState, type ReactNode } from 'react'

export type Page = 'acasa' | 'harta' | 'oferte' | 'info' | 'poveste'
const PATH: Record<Page, string> = { acasa: '/p', harta: '/p/harta', oferte: '/p/oferte', info: '/p/info', poveste: '/p/poveste' }
const TITLE: Record<Page, string> = {
  acasa: 'FLOW · NIBIRU, Costinești',
  harta: 'Harta și standurile · FLOW',
  oferte: 'Oferte · FLOW',
  info: 'Informații și siguranță · FLOW',
  poveste: 'Povestea FLOW',
}
const pageOf = (path: string): Page => (Object.keys(PATH) as Page[]).find((k) => PATH[k] === path.replace(/\/$/, '')) ?? 'acasa'
export const hrefOf = (p: Page) => PATH[p] + location.search // ?pid= rămâne în adresă

// Ultimul tab folosit, ca /p să se redeschidă acolo. Telefoanele de probă (cu ?pid=) nu îl țin minte: împart același browser.
const LAST = 'flow-tab'
const own = !new URLSearchParams(location.search).has('pid')

/** Pagina curentă din adresă și navigarea între pagini (History API; fără bibliotecă de rutare). */
export function usePage(): [Page, (p: Page) => void] {
  const [page, setPage] = useState<Page>(() => {
    const here = pageOf(location.pathname)
    const last = own ? (localStorage.getItem(LAST) as Page | null) : null
    // prima deschidere arată Acasă; următoarele pornesc de unde ai rămas
    if (location.pathname === '/p' && last && last !== 'acasa' && last in PATH) {
      history.replaceState(null, '', hrefOf(last))
      return last
    }
    return here
  })
  useEffect(() => {
    const onPop = () => setPage(pageOf(location.pathname))
    addEventListener('popstate', onPop)
    return () => removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    document.title = TITLE[page]
    if (own && page !== 'poveste') localStorage.setItem(LAST, page)
  }, [page])
  const go = useCallback((p: Page) => {
    if (pageOf(location.pathname) !== p) history.pushState(null, '', hrefOf(p))
    setPage(p)
    scrollTo(0, 0)
  }, [])
  return [page, go]
}

/** Link adevărat (se poate deschide în tab nou), fără reîncărcarea paginii. */
export function Link(props: { to: Page; go: (p: Page) => void; className?: string; current?: boolean; children: ReactNode }) {
  return (
    <a
      href={hrefOf(props.to)}
      className={props.className}
      aria-current={props.current ? 'page' : undefined}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
        e.preventDefault()
        props.go(props.to)
      }}
    >
      {props.children}
    </a>
  )
}
