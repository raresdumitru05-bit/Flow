import { SimBadge } from '../components/Status'
import { Link, type Page } from './route'
import { useReveal, useScrollProgress } from './scroll'
import { CHAPTERS, RESULTS, SCENARIOS } from './storyText'

/** Povestea FLOW: linia devine firul poveștii și se umple cu derularea. Textul e în storyText.ts;
 *  locurile libere sunt ale echipei, iar cifrele sunt ale modelului, cu tot cu cele slabe. */
export function Story(props: { go: (p: Page) => void }) {
  const page = useReveal<HTMLDivElement>()
  const spine = useScrollProgress<HTMLDivElement>((p, el) => el.style.setProperty('--p', String(p)))
  return (
    <div className="p-page story" ref={page}>
      <header className="story-head">
        <p className="eyebrow">Povestea FLOW</p>
        <h1 className="display h-story">
          Cum am ajuns <span className="wide">aici.</span>
        </h1>
        <p className="story-lead">FLOW e prototipul nostru de la HACKSTAGE: un strat de crowd management pentru stațiunea NIBIRU.</p>
        <p className="ph">
          <strong>Pagină în lucru</strong>
          Povestea e a echipei și încă nu e scrisă. Ce vezi mai jos sunt locurile ei, faptele din jurnalul proiectului și cifrele modelului.
        </p>
      </header>

      <div className="spine" ref={spine}>
        <span className="spine-fill" aria-hidden="true" />
        {CHAPTERS.map((c, i) => (
          <section key={c.title} className="chapter" data-rv>
            <p className="eyebrow chapter-n">Capitolul {i + 1}</p>
            <h2 className="display h-chapter">{c.title}</h2>

            {c.log && (
              <ol className="journal">
                {c.log.map(([date, text], k) => (
                  <li key={k}>
                    <time>{date}</time>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
            )}
            {c.log && <p className="muted small">Din jurnalul proiectului.</p>}

            {c.results && (
              <>
                <dl className="model">
                  {RESULTS.map((r) => (
                    <div key={r.label}>
                      <dd>{r.value}</dd>
                      <dt>
                        {r.label}
                        {!r.good && <em> · mai slab</em>}
                      </dt>
                    </div>
                  ))}
                </dl>
                <p className="muted small">
                  <SimBadge /> Rezultate de model, nu date NIBIRU: 100.000 de oameni simulați pe seară, media pe 5 rulări, seara de festival, față
                  de aceeași seară fără FLOW.
                </p>
                <div className="model-table">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Pe scenarii</th>
                        {SCENARIOS.head.map((h) => (
                          <th key={h} scope="col">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {SCENARIOS.rows.map(([name, ...vals]) => (
                        <tr key={name}>
                          <th scope="row">{name}</th>
                          {vals.map((v, k) => (
                            <td key={k}>{v}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {c.facts && (
              <ul className="facts">
                {c.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            )}
            {c.todo && (
              <p className="ph">
                <strong>De scris de echipă</strong>
                {c.todo}
              </p>
            )}
            {c.photo && (
              <p className="ph ph-photo">
                <strong>Fotografie de adăugat</strong>
                {c.photo}
              </p>
            )}
          </section>
        ))}
      </div>

      <section className="chapter" data-rv>
        <p className="eyebrow">De ce FLOW</p>
        <h2 className="display h-chapter">
          Prima oară aici <span className="open-in">sau a zecea.</span>
        </h2>
        <ul className="reasons">
          <li>
            <strong>Vezi înainte să pornești.</strong>
            Știi cât de plină e zona spre care mergi înainte să faci drumul.
          </li>
          <li>
            <strong>Un om aprobă fiecare mesaj.</strong>
            Sugestia de a te muta ajunge la tine doar după ce o aprobă operatorul.
          </li>
          <li>
            <strong>Fără cont, fără poziția telefonului.</strong>
            În prototip, zona ta e simulată; nu îți citim locația.
          </li>
          <li>
            <strong>Ajutor la o atingere.</strong>
            „Urgență” trimite operatorului o cerere de ajutor și îți arată drumul spre cel mai apropiat punct de ajutor.
          </li>
        </ul>
      </section>

      <footer className="story-end" data-rv>
        <h2 className="display h-chapter">
          Restul se scrie <span className="open-in">în stațiune.</span>
        </h2>
        <div className="actions">
          <Link to="harta" go={props.go} className="btn btn-primary">
            Vezi harta
          </Link>
          <Link to="info" go={props.go} className="btn btn-secondary">
            Informații și siguranță
          </Link>
        </div>
      </footer>
    </div>
  )
}
