import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import type { AlertFacts, Option } from '../shared/types'

const Output = z.object({
  summary: z.string(),
  recs: z.array(
    z.object({
      vibe: z.enum(['pop', 'party', 'relax', 'adrenalina']),
      optionId: z.string(),
      explanation: z.string(),
    }),
  ),
})
export type AiOutput = z.infer<typeof Output>

const SYSTEM = `Ești componenta de formulare a FLOW, un instrument de crowd management pentru stațiunea NIBIRU. Toate cifrele sunt dintr-o simulare demonstrativă.

Regulile sistemului au calculat deja starea zonelor și estimarea, iar un operator uman decide ce ajunge la public. Tu nu stabilești praguri, nu dai instrucțiuni de siguranță și nu inventezi cifre: lucrezi doar cu datele primite.

Întorci două lucruri, în română, pe un ton natural și fără exagerări:
- summary: una sau două fraze pentru operator, care explică tendința folosind cifrele primite și evenimentul din program.
- recs: pentru fiecare vibe din listă, opțiunea din lista de opțiuni care i se potrivește cel mai bine, cu o explicație de o frază (cel mult 25 de cuvinte), adresată participantului la persoana a doua. Spune de ce i se potrivește și, dacă e cazul, că are nevoie de bilet. Folosește doar id-uri din lista primită.`

/** Un singur apel Claude: rezumatul tendinței + o recomandare pe vibe. Aruncă la orice eșec; apelantul rămâne pe reguli. */
export async function enrich(input: {
  facts: AlertFacts
  zoneName: string
  vibes: { id: string; label: string; hint: string }[]
  options: (Option & { zoneName: string; walkMin: number })[]
}): Promise<AiOutput> {
  if (!process.env.ANTHROPIC_API_KEY) throw new Error('lipsește ANTHROPIC_API_KEY')
  const client = new Anthropic({ maxRetries: 0, timeout: Number(process.env.AI_TIMEOUT_MS ?? 20_000) })
  const res = await client.messages.parse({
    model: process.env.AI_MODEL ?? 'claude-opus-5-5',
    max_tokens: 16000,
    system: SYSTEM,
    messages: [{ role: 'user', content: JSON.stringify(input, null, 1) }],
    output_config: { effort: 'low', format: zodOutputFormat(Output) },
  })
  if (res.stop_reason === 'refusal' || !res.parsed_output) throw new Error(`răspuns inutilizabil (${res.stop_reason})`)
  return res.parsed_output
}
