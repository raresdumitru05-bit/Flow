// Simularea pe zile rulează pe un fir separat: e calcul greu și altfel ar ține pe loc și demo-ul live,
// care răspunde din același proces (paginile se încărcau în 10+ secunde cât timp rula).
import { parentPort, workerData } from 'node:worker_threads'
import { runAll, type SimConfig } from './daysim'

runAll(workerData as SimConfig, (main) => parentPort!.postMessage({ main })).then((done) => parentPort!.postMessage({ done }))
