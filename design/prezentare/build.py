# Construiește design/prezentare/FLOW-concept.html din textul de mai jos și din harta din design/schite/harta-detaliata.html.
# PDF-ul se face cu Chrome: vezi comanda din CLAUDE.md.
import io, re
src = io.open('design/schite/harta-detaliata.html', encoding='utf-8').read()
a = src.index('<svg width="0" height="0"')
b = src.index('</svg>', src.rindex('</defs>', 0, src.index('<svg viewBox="520 -330 2600 1950"'))) + 6
harta = src[a:b]

CSS = r'''
@page { size: 1280px 720px; margin: 0; }
* { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
html, body { margin: 0; background: #000; }
body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #fff; }
.s { width: 1280px; height: 720px; position: relative; overflow: hidden; page-break-after: always; break-after: page; background: #07070a; padding: 64px 72px 56px; display: flex; flex-direction: column; }
.s:last-child { page-break-after: auto; break-after: auto; }
.kicker { font-size: 15px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #bce7ff; margin: 0 0 14px; }
h1 { font-size: 54px; line-height: 1.06; font-weight: 800; letter-spacing: -.01em; margin: 0 0 18px; max-width: 980px; }
h1 em { font-style: normal; color: #ffa0d1; }
.lead { font-size: 24px; line-height: 1.4; color: #d7d7de; max-width: 900px; margin: 0; }
.foot { position: absolute; left: 72px; right: 72px; bottom: 26px; display: flex; justify-content: space-between; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #77778a; }
.foot b { color: #bce7ff; font-weight: 800; }
.grid { display: grid; gap: 18px; margin-top: 34px; }
.g2 { grid-template-columns: 1fr 1fr; } .g3 { grid-template-columns: repeat(3, 1fr); } .g4 { grid-template-columns: repeat(4, 1fr); } .g5 { grid-template-columns: repeat(5, 1fr); }
.card { background: #121218; border: 1px solid #2a2a36; border-radius: 22px; padding: 22px 22px 20px; }
.card h3 { margin: 0 0 8px; font-size: 21px; line-height: 1.2; }
.card p { margin: 0; font-size: 16.5px; line-height: 1.45; color: #c4c4cf; }
.num { font-size: 15px; font-weight: 800; color: #000; background: #ffa0d1; width: 34px; height: 34px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 12px; }
.blue .num { background: #bce7ff; } .purple .num { background: #c1a5fc; } .green .num { background: #74ca3b; }
.big { font-size: 64px; font-weight: 800; line-height: 1; letter-spacing: -.02em; color: #ffa0d1; margin: 0 0 10px; }
.big.b { color: #bce7ff; } .big.g { color: #74ca3b; } .big.y { color: #f5b83d; }
.card p.big { font-size: 60px; line-height: 1; color: #ffa0d1; margin: 0 0 12px; }
.card p.big.b { color: #bce7ff; } .card p.big.g { color: #74ca3b; } .card p.big.y { color: #f5b83d; }
.g4 .card p.big { font-size: 46px; } .card p.big.sm { font-size: 34px; padding: 6px 0; }
.mid { align-items: center; }
.sim { display: inline-block; font-size: 12px; font-weight: 800; letter-spacing: .1em; padding: 5px 10px; border-radius: 7px; border: 1.5px dashed #fff; }
.note { margin-top: auto; font-size: 15px; color: #9a9aad; max-width: 1000px; line-height: 1.45; padding-bottom: 22px; }
.two { display: grid; grid-template-columns: 1.05fr .95fr; gap: 44px; align-items: start; margin-top: 8px; flex: 1; }
ul.clean { list-style: none; margin: 22px 0 0; padding: 0; display: flex; flex-direction: column; gap: 13px; }
ul.clean li { font-size: 19px; line-height: 1.38; color: #dcdce4; padding-left: 30px; position: relative; }
ul.clean li::before { content: ""; position: absolute; left: 4px; top: 10px; width: 10px; height: 10px; border-radius: 50%; background: #ffa0d1; }
ul.clean li b { color: #fff; }
/* copertă */
.cover { padding: 0; justify-content: flex-end; }
.cover svg.map { position: absolute; inset: 0; width: 100%; height: 100%; }
.cover::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,0,0,.94) 0%, rgba(0,0,0,.78) 46%, rgba(0,0,0,.25) 100%), linear-gradient(0deg, rgba(0,0,0,.85), rgba(0,0,0,0) 45%); }
.cover .in { position: relative; z-index: 2; padding: 0 72px 70px; }
.word { font-size: 150px; font-weight: 800; letter-spacing: .02em; line-height: .9; color: #bce7ff; margin: 0 0 18px; }
.cover .lead { font-size: 30px; color: #fff; max-width: 760px; }
.cover .meta { margin-top: 26px; font-size: 16px; color: #b9b9c8; letter-spacing: .04em; }
/* bare */
.bars { display: flex; flex-direction: column; gap: 12px; margin-top: 6px; }
.bar { display: grid; grid-template-columns: 190px 1fr 58px; gap: 12px; align-items: center; font-size: 16px; color: #d7d7de; }
.bar i { display: block; height: 18px; border-radius: 9px; background: #1d1d27; position: relative; overflow: hidden; }
.bar i b { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 9px; }
.bar span:last-child { font-weight: 800; text-align: right; font-variant-numeric: tabular-nums; }
.c-l { background: #74ca3b; } .c-a { background: #f5b83d; } .c-f { background: #ff6a6a; }
.t-l { color: #74ca3b; } .t-a { color: #f5b83d; } .t-f { color: #ff6a6a; }
/* pași */
.steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0; margin-top: 40px; }
.step { padding: 0 22px 0 0; position: relative; }
.step .n { font-size: 84px; font-weight: 800; line-height: .9; color: #34344a; }
.step h3 { font-size: 26px; margin: 10px 0 8px; color: #ffa0d1; text-transform: uppercase; letter-spacing: .03em; }
.step:nth-child(2) h3 { color: #bce7ff; } .step:nth-child(3) h3 { color: #c1a5fc; } .step:nth-child(4) h3 { color: #74ca3b; }
.step p { margin: 0; font-size: 17px; line-height: 1.45; color: #c9c9d4; }
.step::after { content: "→"; position: absolute; right: 14px; top: 18px; font-size: 40px; color: #3a3a4a; }
.step:last-child::after { content: none; }
/* linie de timp */
.tl { position: relative; height: 120px; margin: 46px 20px 0; border-bottom: 3px solid #2a2a36; }
.tl .p { position: absolute; bottom: -9px; width: 16px; height: 16px; border-radius: 50%; transform: translateX(-50%); }
.tl .lab { position: absolute; bottom: 22px; transform: translateX(-50%); text-align: center; font-size: 16px; line-height: 1.3; white-space: nowrap; }
.tl .lab b { display: block; font-size: 26px; }
.tl .tick { position: absolute; bottom: -34px; transform: translateX(-50%); font-size: 14px; color: #8a8a9c; font-variant-numeric: tabular-nums; }
.tl .span { position: absolute; bottom: -3px; height: 3px; background: #ffa0d1; }
/* telefon */
.phone { width: 340px; border: 9px solid #1b1b22; outline: 2px solid #34343f; border-radius: 42px; background: #000; padding: 16px 13px 14px; display: flex; flex-direction: column; gap: 9px; margin: 0 auto; }
.phone .bar0 { display: flex; justify-content: space-between; align-items: center; }
.phone .w { font-weight: 800; color: #bce7ff; font-size: 19px; letter-spacing: .03em; }
.phone .sos { font-size: 12px; font-weight: 800; color: #ff6a6a; border: 1.5px solid #ff6a6a; border-radius: 999px; padding: 4px 10px; }
.phone .mapbox { border-radius: 16px; overflow: hidden; height: 170px; position: relative; border: 1px solid #2a2a36; }
.phone .mapbox svg { width: 100%; height: 100%; display: block; }
.pc { background: #121218; border: 1px solid #2a2a36; border-radius: 16px; padding: 10px 12px; }
.pc h4 { margin: 0 0 4px; font-size: 16px; }
.pc p { margin: 0; font-size: 13.5px; line-height: 1.35; color: #b9b9c8; }
.pc .row { display: flex; justify-content: space-between; font-size: 14px; padding: 5px 0; border-top: 1px solid #23232e; }
.pc .row:first-of-type { border-top: 0; }
.pc .row b { color: #bce7ff; }
.tabs { display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; font-size: 11px; color: #8a8a9c; padding-top: 4px; }
.tabs b { color: #ffa0d1; }
/* panou operator */
.ops { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.oc { background: #121218; border: 1px solid #2a2a36; border-radius: 18px; padding: 18px 20px; }
.oc.hot { border: 2px solid #f5b83d; }
.oc h4 { margin: 0 0 10px; font-size: 18px; display: flex; justify-content: space-between; align-items: center; }
.oc h4 span { font-size: 11px; font-weight: 700; color: #b9b9c8; border: 1px solid #34343f; border-radius: 999px; padding: 2px 8px; }
.oc p { margin: 0; font-size: 15.5px; line-height: 1.45; color: #c4c4cf; }
.oc .r { display: grid; grid-template-columns: 62px 1fr; gap: 8px; font-size: 15px; line-height: 1.35; padding: 7px 0; border-top: 1px solid #23232e; }
.oc .r b { font-size: 17px; }
.btnp { display: inline-block; margin-top: 10px; background: #ffa0d1; color: #000; font-weight: 800; font-size: 13px; border-radius: 999px; padding: 7px 14px; }
.quote { margin-top: 26px; border-left: 5px solid #ffa0d1; padding: 6px 0 6px 20px; font-size: 24px; line-height: 1.35; font-weight: 700; max-width: 520px; }
.src { display: flex; flex-direction: column; gap: 8px; }
.src .ic { font-size: 13px; font-weight: 800; letter-spacing: .1em; color: #bce7ff; }
.sum { margin-top: 26px; display: grid; grid-template-columns: 1.3fr 1fr; gap: 18px; align-items: stretch; }
.sum .card { display: flex; flex-direction: column; justify-content: center; }
.flowline { display: grid; grid-template-columns: 1fr auto 1fr auto 1fr; gap: 14px; align-items: center; margin-top: 36px; }
.flowline .arr { font-size: 44px; color: #3a3a4a; }
.flowline .card { text-align: center; padding: 26px 18px; }
.flowline .card p { font-size: 16px; }
.flowline .card p.big { font-size: 58px; }
'''

def foot(n, title):
    return f'<div class="foot"><span><b>FLOW</b> · {title}</span><span>prototip · date simulate · {n:02d}</span></div>'

MAP = '<svg class="map" viewBox="685 221 1250 703" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><use href="#harta"/></svg>'
MAPSMALL = '<svg viewBox="900 330 900 450" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><use href="#harta"/></svg>'

slides = []

slides.append(f'''<section class="s cover">{MAP}
<div class="in">
  <p class="kicker">HACKSTAGE · stațiunea NIBIRU</p>
  <p class="word">FLOW</p>
  <p class="lead">Mai puțină înghesuială, aceeași distracție.</p>
  <p class="meta">Cum funcționează și cum a fost gândit · prototip, decembrie 2026 &nbsp; <span class="sim">AGLOMERAȚIA ESTE SIMULATĂ</span></p>
</div></section>''')

slides.append(f'''<section class="s">
<p class="kicker">Problema</p>
<h1>Seara, toată lumea vrea în <em>același loc</em>, în același timp.</h1>
<div class="two">
  <div>
    <ul class="clean">
      <li><b>Locuri pline lângă locuri goale.</b> La două minute de o zonă sufocată e una liberă, dar nimeni nu știe.</li>
      <li><b>Afli că e plin abia când ajungi.</b> Drum făcut degeaba, coadă, nervi.</li>
      <li><b>Organizatorul vede târziu.</b> Când se vede cu ochiul liber, e deja aglomerat.</li>
      <li><b>Cel mai delicat moment e plecarea.</b> După concert, mii de oameni pornesc deodată spre aceeași poartă.</li>
    </ul>
  </div>
  <div class="card">
    <h3>Aceeași seară, ora 21:30</h3>
    <p style="margin-bottom:16px">Cât de pline sunt câteva zone, în simularea noastră.</p>
    <div class="bars">
      <div class="bar"><span>Food &amp; Fashion</span><i><b class="c-f" style="width:100%"></b></i><span class="t-f">106%</span></div>
      <div class="bar"><span>Promenada</span><i><b class="c-f" style="width:89%"></b></i><span class="t-f">89%</span></div>
      <div class="bar"><span>Arena</span><i><b class="c-a" style="width:80%"></b></i><span class="t-a">80%</span></div>
      <div class="bar"><span>Hype Play</span><i><b class="c-l" style="width:25%"></b></i><span class="t-l">25%</span></div>
      <div class="bar"><span>Magazin Lidl</span><i><b class="c-l" style="width:22%"></b></i><span class="t-l">22%</span></div>
      <div class="bar"><span>Central Stage</span><i><b class="c-l" style="width:1%"></b></i><span class="t-l">0%</span></div>
    </div>
    <p style="margin-top:16px;font-size:14px">Peste o jumătate de oră începe concertul de la Central Stage, iar zona ajunge de la 0% la 85%.</p>
  </div>
</div>
{foot(2, 'Problema')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Ideea, într-o frază</p>
<h1>FLOW află unde se strânge lumea, anunță <em>din timp</em> și trimite <em>doar câți trebuie</em> spre locurile libere.</h1>
<p class="lead">Fiecare mesaj către public este aprobat de un om.</p>
<div class="grid g3">
  <div class="card"><h3>Pentru participant</h3><p>O sugestie utilă, nu o alarmă: „aici se aglomerează, la 3 minute e un loc liber pe gustul tău”.</p></div>
  <div class="card"><h3>Pentru organizator</h3><p>Vede problema înainte să apară și are un plan gata făcut: câți oameni, încotro.</p></div>
  <div class="card"><h3>Pentru standuri</h3><p>Primesc clienți când au loc să-i servească, nu când sunt deja pline.</p></div>
</div>
{foot(3, 'Ideea')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Cum funcționează</p>
<h1>Patru pași, din 5 în 5 minute.</h1>
<div class="steps">
  <div class="step"><div class="n">1</div><h3>Știe</h3><p>Numără câți oameni sunt în fiecare zonă, din cinci surse puse cap la cap.</p></div>
  <div class="step"><div class="n">2</div><h3>Prevede</h3><p>Vede cu un sfert de oră înainte care zonă se umple. Din program, știe și ce urmează în ora următoare.</p></div>
  <div class="step"><div class="n">3</div><h3>Întreabă</h3><p>Îi arată operatorului alerta și planul. Fără aprobarea lui, nu pleacă niciun mesaj.</p></div>
  <div class="step"><div class="n">4</div><h3>Mută puțin</h3><p>Trimite sugestia doar câtor oameni trebuie și îi împarte pe două-trei zone libere.</p></div>
</div>
<p class="note">Aplicația nu mută pe nimeni cu forța. Arată starea zonelor și propune alternative; fiecare om alege.</p>
{foot(4, 'Cum funcționează')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Pasul 1 · Știe</p>
<h1>De unde știe unde sunt oamenii?</h1>
<div class="grid g5" style="margin-top:22px">
  <div class="card src"><span class="ic">PORȚI</span><h3>Totalul exact</h3><p>Numără cine intră și cine iese.</p></div>
  <div class="card src"><span class="ic">CAMERE</span><h3>Zonele mari</h3><p>Numără oameni; din cameră pleacă doar numărul.</p></div>
  <div class="card src"><span class="ic">WI-FI</span><h3>Telefoane</h3><p>Câte dispozitive sunt în fiecare zonă.</p></div>
  <div class="card src"><span class="ic">BRĂȚARĂ</span><h3>Plăți</h3><p>Cât vinde fiecare stand, față de cât poate servi.</p></div>
  <div class="card src"><span class="ic">APLICAȚIE</span><h3>Zona</h3><p>Doar zona celor care au acceptat, nu poziția exactă.</p></div>
</div>
<div class="sum">
  <div class="card"><h3>Le combină într-o singură estimare, cu marja ei</h3><p style="font-size:26px;color:#fff;font-weight:800;margin-top:6px">~14.600 de oameni <span style="color:#9a9aad;font-weight:600">(14.100–15.000)</span></p><p style="margin-top:8px">Fiecare sursă cântărește după cât de precisă e, iar suma zonelor trebuie să dea totalul de la porți.</p></div>
  <div class="card"><p class="big b">~4%</p><p>atât greșește estimarea, în medie, față de adevărul din simulare. FLOW ia toate deciziile pe estimare, nu pe adevăr.</p></div>
</div>
{foot(5, 'De unde știe')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Pasul 2 · Prevede</p>
<h1>Vede aglomerația cu <em>~17 minute</em> înainte.</h1>
<p class="lead">Se uită la cât de repede se umple o zonă și la program: știe când începe fiecare concert.</p>
<div class="tl">
  <span class="span" style="left:24%;width:42%"></span>
  <span class="p" style="left:24%;background:#ffa0d1"></span><span class="lab" style="left:24%"><b>−17 min</b>operatorul primește alerta</span>
  <span class="p" style="left:36%;background:#c1a5fc"></span><span class="lab" style="left:43%;bottom:70px;color:#c1a5fc">−12 min · aprobă, pleacă sugestiile</span>
  <span class="p" style="left:66%;background:#ff6a6a"></span><span class="lab" style="left:66%"><b>acum</b>zona ar fi trecut de 85%</span>
  <span class="tick" style="left:24%">în medie, în simulare</span>
</div>
<div class="grid g3" style="margin-top:64px">
  <div class="card"><h3>Următoarea oră</h3><p>O listă de „atenție” pentru operator, făcută din program.</p></div>
  <div class="card"><p style="color:#fff;font-size:18px"><b>~22:15 Central Stage</b></p><p>Irina Rimes începe la 22:00</p><p style="color:#fff;font-size:18px;margin-top:8px"><b>~22:25 Arena</b></p><p>ora de vârf Galaxia, de la 22:30</p></div>
  <div class="card"><p>În exemplul acesta, Central Stage trece de 85% cam la ora anunțată, iar Arena rămâne sub. Nu e mereu așa: se aglomerează de fapt între jumătate și 3 din 5 dintre zonele anunțate, după seară.</p></div>
</div>
{foot(6, 'Prevede')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Pasul 4 · Mută puțin</p>
<h1>Nu anunță pe toată lumea. Doar <em>câți trebuie</em>.</h1>
<p class="lead">Dacă le spui tuturor „mergeți dincolo”, muți înghesuiala în altă parte.</p>
<div class="flowline">
  <div class="card"><p class="big">~1.100</p><p>de oameni ar trebui să plece ca zona să rămână sub 85%.</p></div>
  <div class="arr">→</div>
  <div class="card"><p class="big b">~4.500</p><p>primesc sugestia, pentru că doar <b style="color:#fff">1 din 4</b> o urmează.</p></div>
  <div class="arr">→</div>
  <div class="card"><p class="big g">3 zone</p><p>libere din apropiere îi primesc, după cât loc are fiecare.</p></div>
</div>
<p class="note">Exemplu din simulare (Arena, seara de festival, 21:25). Când prea puțini au aplicația în zonă, sugestia ajunge la toți cei care o au: în seara de festival, la cam 6 din 10 alerte. „1 din 4 urmează sugestia” este o ipoteză, la marginea de sus a ce am găsit în studii, nu o măsurătoare făcută la NIBIRU.</p>
{foot(7, 'Mută puțin')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Ce vede omul pe telefon</p>
<div class="two mid" style="grid-template-columns:.8fr 1.2fr">
  <div class="phone">
    <div class="bar0"><span class="w">FLOW</span><span class="sos">+ Urgență</span></div>
    <div class="mapbox">{MAPSMALL}</div>
    <div class="pc"><h4>Ne întâlnim?</h4><p>Hype Play · tu 4 min, prietenul 3 min · liber până la 22:00</p></div>
    <div class="pc"><h4>Cel mai rapid loc pentru mâncare</h4>
      <div class="row"><span>Trenta Pizza</span><b>~8 min</b></div>
      <div class="row"><span>American Ice Cream</span><b>~10 min</b></div>
    </div>
    <div class="tabs"><b>Hartă</b><span>Oferte</span><span>Program</span></div>
  </div>
  <div>
    <h1 style="font-size:44px">Un ghid, nu o alarmă.</h1>
    <ul class="clean">
      <li><b>Harta cu zonele colorate:</b> liber, aglomerat, foarte aglomerat.</li>
      <li><b>O alternativă pe gustul lui,</b> cu drumul pe aleile reale și minutele de mers.</li>
      <li><b>Cel mai rapid loc pentru mâncare:</b> mers plus coadă.</li>
      <li><b>„Ne întâlnim?”</b> propune un loc liber între tine și prieteni.</li>
      <li><b>Oferte și Jackpot,</b> doar la standuri din zone libere.</li>
      <li><b>Butonul Urgență</b> merge oricând și arată drumul spre cel mai apropiat punct de ajutor.</li>
    </ul>
  </div>
</div>
{foot(8, 'Telefonul')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Ce vede organizatorul</p>
<div class="two mid" style="grid-template-columns:1.2fr .8fr">
  <div class="ops">
    <div class="oc hot" style="grid-column:1/3"><h4>Alertă · NIBIRU Arena <span>așteaptă decizia</span></h4>
      <p>Zona a trecut de 85%. <b style="color:#fff">~1.100 de redirecționat → sugestie la ~4.500</b>, împărțită: Muzeul Planetelor 59%, Hype Play 30%, Lidl 12%.</p><span class="btnp">Aprobă mesajul</span></div>
    <div class="oc"><h4>Următoarea oră <span>din program</span></h4>
      <div class="r"><b>~22:15</b><span>Central Stage · începe Irina Rimes</span></div>
      <div class="r"><b>~22:25</b><span>Arena · ora de vârf Galaxia</span></div></div>
    <div class="oc"><h4>Ieșirea <span>porți</span></h4>
      <div class="r"><b>00:30</b><span>se termină concertul: ~8.200 de oameni pleacă în 30 de minute, cei mai mulți pe Poarta 2</span></div></div>
    <div class="oc" style="grid-column:1/3"><h4>Zone <span>estimare din senzori</span></h4>
      <p>Arena · 80% · ~19.500 de oameni (19.000–20.000) · 1,6 oameni/m² &nbsp;|&nbsp; Promenada · 89% · 0,9 oameni/m²</p></div>
  </div>
  <div>
    <h1 style="font-size:44px">Vede din timp și are planul gata.</h1>
    <ul class="clean">
      <li>Câți oameni sunt în fiecare zonă, cu marja de eroare.</li>
      <li>Ce se aglomerează în ora următoare și de ce.</li>
      <li>Câți trebuie anunțați și spre ce zone.</li>
      <li>Coada la porți și valul de la plecare.</li>
    </ul>
    <p class="quote">Nimic nu ajunge la public până nu aprobă un om.</p>
  </div>
</div>
{foot(9, 'Operatorul')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Cum a fost gândită</p>
<h1>Șase reguli pe care nu le-am negociat.</h1>
<div class="grid g3" style="margin-top:26px">
  <div class="card"><span class="num">1</span><h3>Omul decide</h3><p>Aplicația propune, operatorul aprobă. Singura excepție: butonul de urgență al participantului.</p></div>
  <div class="card blue"><span class="num">2</span><h3>AI-ul doar formulează</h3><p>Pragurile, cifrele și deciziile vin din reguli clare. Inteligența artificială scrie mesajul, atât.</p></div>
  <div class="card purple"><span class="num">3</span><h3>Doar câți trebuie</h3><p>Fiecare alertă are un calcul: câți pleacă, câți anunțăm, încotro.</p></div>
  <div class="card green"><span class="num">4</span><h3>Oferte doar unde e loc</h3><p>Niciodată spre o zonă aglomerată, niciodată către cineva dintr-o zonă sufocată.</p></div>
  <div class="card"><span class="num">5</span><h3>Numere, nu persoane</h3><p>Din aplicație pleacă doar zona. Ce se păstrează și cât timp se stabilește cu organizatorii.</p></div>
  <div class="card blue"><span class="num">6</span><h3>Cinstit cu cifrele</h3><p>Tot ce ține de aglomerație e marcat „simulat”. Raportăm și ce iese prost.</p></div>
</div>
{foot(10, 'Principii')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Cum am testat-o</p>
<h1>Am construit o stațiune de probă, pe calculator.</h1>
<div class="grid g4" style="margin-top:26px">
  <div class="card"><p class="big">100.000</p><p>de oameni simulați pe seară, fiecare cu gusturi, un fel al lui de a alege, buget și oră de plecare.</p></div>
  <div class="card"><p class="big b">146</p><p>de locuri de pe harta stațiunii: scene, standuri, baruri, magazine.</p></div>
  <div class="card"><p class="big g">4 × 5</p><p>patru feluri de seri, fiecare repetată de cinci ori cu alt noroc.</p></div>
  <div class="card"><p class="big y">2×</p><p>aceeași seară, cu același public: o dată fără FLOW, o dată cu FLOW.</p></div>
</div>
<ul class="clean" style="max-width:1050px">
  <li><b>Harta e pe date reale:</b> conturul, aleile și porțile vin din OpenStreetMap; drumurile merg pe aleile adevărate.</li>
  <li><b>Construită după festivaluri reale:</b> câți încap în fiecare zonă, după suprafața ei; coadă la intrare, la standuri și la toalete; mers mai lent prin mulțime.</li>
  <li><b>FLOW nu „trișează”:</b> vede doar ce ar vedea senzorii, cu erorile lor, nu adevărul din simulare.</li>
  <li><b>Ziua fără FLOW e înghețată:</b> nu am umblat la ea ca să iasă FLOW mai bine.</li>
</ul>
{foot(11, 'Testare')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Ce a ieșit, în simulare</p>
<h1>Mai puțină înghesuială, cu vânzările pe loc.</h1>
<div class="grid g4" style="margin-top:26px">
  <div class="card"><p class="big g sm">−17…−26%</p><h3>timp în înghesuială</h3><p>Atât scade timpul petrecut în zone foarte aglomerate, dacă 40% au aplicația. Cu 10–20%: −4…−13%.</p></div>
  <div class="card"><p class="big b sm">~17 min</p><h3>avertizare</h3><p>Cu atât mai devreme află operatorul. Cu o regulă simplă: 12–15 minute.</p></div>
  <div class="card"><p class="big sm">până la −40%</p><h3>coadă la ieșire</h3><p>În seara cu plecare după concert, FLOW împarte oamenii pe cele două porți.</p></div>
  <div class="card"><p class="big y sm">~0%</p><h3>vânzări</h3><p>Rămân pe loc. Prețul: mai mulți renunță la coadă, pentru că standurile libere se umplu.</p></div>
</div>
<p class="note">Media pe 5 rulări, pentru 4 feluri de seri. Sunt rezultatele unui model, nu măsurători la NIBIRU: depind de ipoteze precum „40% din public are aplicația” și „1 din 4 urmează sugestia”.</p>
{foot(12, 'Rezultate')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Ce am învățat</p>
<h1>Ce nu face FLOW și unde nu suntem siguri.</h1>
<div class="grid g2" style="margin-top:24px">
  <div class="card"><h3>Nu împiedică aglomerarea, o scurtează</h3><p>Zonele se umplu cam la fel de des. Diferența: stau pline mai puțin timp și prind mai puțini oameni.</p></div>
  <div class="card"><h3>Mută coada în altă parte</h3><p>Vânzările rămân pe loc, dar mai mulți oameni renunță la coadă: îi trimitem spre standuri libere, iar acelea se umplu. Jackpot (premii de la sponsor în loc de reduceri) iese puțin mai bine, dar numai cu premii destule.</p></div>
  <div class="card"><h3>Depinde de ipoteze</h3><p>Cel mai mult contează câți au aplicația: cu 10–20% în loc de 40%, înghesuiala scade doar cu −4…−13%. Le-am scris pe toate și se pot schimba din setări.</p></div>
  <div class="card"><h3>Am respins ce nu a ajutat</h3><p>Am încercat cinci îmbunătățiri, cu criterii fixate dinainte. Două le-au trecut și au rămas; pe celelalte trei le-am scos.</p></div>
</div>
{foot(13, 'Ce am învățat')}</section>''')

slides.append(f'''<section class="s">
<p class="kicker">Ce urmează</p>
<h1>De la model la o seară adevărată.</h1>
<div class="two" style="margin-top:14px">
  <div>
    <p class="lead" style="font-size:20px;color:#bce7ff;font-weight:700">Ce ne trebuie de la organizatori</p>
    <ul class="clean" style="margin-top:14px">
      <li>Câți intră pe oră, la fiecare poartă.</li>
      <li>Capacitatea reală a zonelor și a porților.</li>
      <li>Biletele vândute pe fiecare concert.</li>
      <li>Plățile cu brățara, adunate pe stand, fără nume.</li>
      <li>Pe unde pleacă lumea: parcări, autobuz, cazare.</li>
      <li>Permisiunea scrisă pentru numele și harta NIBIRU.</li>
    </ul>
  </div>
  <div>
    <p class="lead" style="font-size:20px;color:#ffa0d1;font-weight:700">Pașii următori</p>
    <ul class="clean" style="margin-top:14px">
      <li><b>1.</b> Refacem calculele cu datele reale în locul ipotezelor.</li>
      <li><b>2.</b> Probă într-o seară liniștită, doar cu panoul operatorului.</li>
      <li><b>3.</b> Probă cu aplicația la un grup mic de participanți.</li>
      <li><b>4.</b> Măsurăm ce s-a întâmplat și comparăm cu modelul.</li>
    </ul>
  </div>
</div>
{foot(14, 'Ce urmează')}</section>''')

slides.append(f'''<section class="s cover">{MAP}
<div class="in">
  <p class="word">FLOW</p>
  <p class="lead">Știe unde sunt oamenii, vede ce urmează și mută doar câți trebuie. Cu un om care aprobă.</p>
  <p class="meta">Prototip HACKSTAGE · stațiunea NIBIRU · decembrie 2026 &nbsp; <span class="sim">AGLOMERAȚIA ESTE SIMULATĂ</span></p>
</div></section>''')

html = f'<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><title>FLOW · conceptul</title><style>{CSS}</style></head><body>{harta}{"".join(slides)}</body></html>'
io.open('design/prezentare/FLOW-concept.html', 'w', encoding='utf-8').write(html)
print('ok', len(slides), 'pagini', len(html))
