// Pornește un tunel public Cloudflare spre adresa demo-ului live și apoi serverul, cu linkul public pus în codul QR.
// Prin link se văd doar operatorul demo-ului live și aplicația de telefon; HUD-ul cu simularea rămâne doar pe laptop.
// Pentru rețele Wi-Fi care nu lasă telefoanele să ajungă la laptop. Linkul se schimbă la fiecare pornire.
// Traficul trece prin Cloudflare, iar oricine are linkul poate deschide și pagina operatorului dacă nu e setat OPS_KEY.
// (localhost.run prin SSH, fără instalare, a fost încercat pe 8.12: mergea, dar cu 1–4 KB/s.)
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

const PORT = process.env.LIVE_PORT || '4000'
const EXE = 'tools/cloudflared/cloudflared.exe'
if (!existsSync(EXE)) {
  console.error(`[FLOW] Lipsește ${EXE}. Descarcă „cloudflared-windows-amd64.exe” de la github.com/cloudflare/cloudflared/releases și pune-l acolo cu acest nume.`)
  process.exit(1)
}

const tunnel = spawn(EXE, ['tunnel', '--no-autoupdate', '--url', `http://localhost:${PORT}`], { stdio: ['ignore', 'ignore', 'pipe'] })
let server
tunnel.stderr.on('data', (d) => {
  const url = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/)?.[0]
  if (!url || server) return
  console.log(`[FLOW] Link public: ${url}/p`)
  server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { stdio: 'inherit', env: { ...process.env, NODE_ENV: 'production', PUBLIC_URL: url } })
  server.on('exit', (code) => {
    tunnel.kill()
    process.exit(code ?? 0)
  })
})
tunnel.on('exit', () => {
  console.error('[FLOW] Tunelul s-a închis. Pornește din nou comanda ca să primești un link nou.')
  server?.kill()
  process.exit(1)
})
setTimeout(() => {
  if (!server) console.error('[FLOW] Încă aștept linkul de la Cloudflare. Verifică internetul.')
}, 20000)
