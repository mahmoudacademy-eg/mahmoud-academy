module.exports = `
:root{--navy:#0F1F4A;--gold:#E9C46A;--bg:#0a1634;--card:#14264f;--ink:#f4f1e6;--mute:#aab3cf;--ok:#4cc38a;--bad:#ef6b6b;--line:rgba(233,196,106,.18);--field:#0d1c40;--hdr:rgba(10,22,52,.97);--shadow:rgba(0,0,0,.35)}
html[data-theme="light"]{--navy:#0F1F4A;--gold:#a97a1f;--bg:#f5f3ec;--card:#ffffff;--ink:#152040;--mute:#5a6689;--ok:#1f7a52;--bad:#b3352f;--line:rgba(15,31,74,.14);--field:#ffffff;--hdr:rgba(255,255,255,.96);--shadow:rgba(15,31,74,.12)}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:'Noto Naskh Arabic','Noto Sans Arabic',system-ui,serif;font-size:17px;line-height:1.65}
a{color:var(--gold);text-decoration:none}
img{max-width:100%}
h1{font-size:22px;margin:6px 0 10px;line-height:1.4}
h2{font-size:19px;margin:20px 0 8px;color:var(--gold)}
h3{font-size:17px;margin:0 0 6px}
p{margin:0 0 8px}
hr{border:0;border-top:1px solid var(--line);margin:14px 0}
.wrap{max-width:820px;margin:0 auto;padding:14px 14px 80px}
.hdr{position:sticky;top:0;z-index:30;background:var(--hdr);border-bottom:1px solid var(--line);backdrop-filter:blur(8px)}
.hdr .in{max-width:820px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:8px 12px}
.hdr-actions{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.hdr-actions>a{font-size:13px;color:var(--mute);white-space:nowrap;padding:6px 4px}
.hdr-actions>a:hover{color:var(--gold)}
.brand{display:flex;align-items:center;gap:8px;font-weight:700;color:var(--gold);font-size:15px;line-height:1.2;flex:0 0 auto}
.brand img{width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid var(--line)}
.brand small{display:block;color:var(--mute);font-weight:400;font-size:11px}
nav.top{margin-inline-start:auto;min-width:0;flex:1 1 auto;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding-block:2px}
nav.top::-webkit-scrollbar{display:none}
nav.top a{white-space:nowrap;padding:6px 10px;border-radius:99px;font-size:13.5px;color:var(--mute)}
nav.top a.on{background:rgba(233,196,106,.16);color:var(--gold)}
.card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;margin:12px 0}
.card.tight{padding:12px}
.muted{color:var(--mute);font-size:14px}
.small{font-size:13px}
.center{text-align:center}
.btn{display:inline-block;background:var(--gold);color:var(--navy);font-weight:700;padding:11px 18px;border-radius:12px;font-size:16px;border:0;cursor:pointer;text-align:center;font-family:inherit;line-height:1.3}
.btn:active{transform:translateY(1px)}
.btn.ghost{background:transparent;color:var(--gold);border:1.5px solid var(--gold)}
.btn.sm{padding:7px 12px;font-size:14px;border-radius:9px}
.btn.danger{background:transparent;color:var(--bad);border:1.5px solid rgba(239,107,107,.5)}
.btn.block{display:block;width:100%}
.btn[disabled]{opacity:.5;cursor:default}
.stack{display:grid;gap:12px}
label.f{display:block;font-size:14px;color:var(--mute);margin-bottom:4px}
input,select,textarea{width:100%;background:var(--field);border:1px solid rgba(170,179,207,.3);color:var(--ink);border-radius:11px;padding:11px 12px;font-size:16px;font-family:inherit}
input:focus,select:focus,textarea:focus{outline:2px solid rgba(233,196,106,.45);outline-offset:1px}
input[type=file]{padding:9px;font-size:14px}
input[type=checkbox],input[type=radio]{width:auto;accent-color:var(--gold)}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
@media(max-width:430px){.row2,.row3{grid-template-columns:1fr}}
.flash{border-radius:12px;padding:10px 14px;margin:10px 0;font-size:15px}
.flash.ok{background:rgba(76,195,138,.14);border:1px solid rgba(76,195,138,.45);color:var(--ink)}
.flash.err{background:rgba(239,107,107,.12);border:1px solid rgba(239,107,107,.45);color:var(--ink)}
.pill{display:inline-block;font-size:12.5px;padding:2px 9px;border-radius:99px;border:1px solid transparent;white-space:nowrap}
.pill.ok{background:rgba(76,195,138,.16);color:var(--ok);border-color:rgba(76,195,138,.35)}
.pill.warn{background:rgba(233,196,106,.16);color:var(--gold);border-color:rgba(233,196,106,.35)}
.pill.no{background:rgba(170,179,207,.12);color:var(--mute);border-color:rgba(170,179,207,.25)}
.pill.bad{background:rgba(239,107,107,.14);color:var(--bad);border-color:rgba(239,107,107,.35)}
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
@media(min-width:560px){.stats{grid-template-columns:repeat(4,1fr)}}
.stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;text-align:center}
.stat b{display:block;font-size:22px;color:var(--gold)}
.stat span{font-size:13px;color:var(--mute)}
.tblwrap{overflow-x:auto;border:1px solid var(--line);border-radius:14px;margin:10px 0}
table{width:100%;border-collapse:collapse;font-size:14.5px;min-width:460px}
th,td{padding:9px 10px;text-align:right;border-bottom:1px solid rgba(170,179,207,.14);vertical-align:middle}
th{color:var(--gold);font-weight:600;font-size:13.5px;background:rgba(233,196,106,.10);white-space:nowrap}
tr:last-child td{border-bottom:0}
.lesson{display:flex;gap:12px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:13px;margin:10px 0}
.lesson .num{flex:0 0 38px;height:38px;border-radius:50%;background:rgba(233,196,106,.14);color:var(--gold);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px}
.lesson .body{flex:1;min-width:0}
.lesson .body h3{font-size:16.5px;margin-bottom:2px}
.lesson .body p{font-size:13.5px;color:var(--mute);margin:0 0 6px}
.lesson a.open{position:absolute;inset:0}
.lesson{position:relative}
.lesson.locked{opacity:.85}
.q{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px;margin:10px 0}
.q .qt{font-weight:600;margin-bottom:10px}
.opt{display:flex;gap:9px;align-items:flex-start;padding:9px 10px;border-radius:10px;border:1px solid rgba(170,179,207,.2);margin-bottom:7px;cursor:pointer}
.opt:hover{background:rgba(233,196,106,.06)}
.opt input{margin-top:6px;flex:0 0 auto}
.opt.correct{border-color:rgba(76,195,138,.6);background:rgba(76,195,138,.1)}
.opt.wrong{border-color:rgba(239,107,107,.6);background:rgba(239,107,107,.1)}
.navbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.hero{display:grid;gap:14px;align-items:center;margin:8px 0 4px}
@media(min-width:760px){.hero{grid-template-columns:1fr 380px}.hero .frame{width:380px}.hero .glow{width:600px}}
.hero-media{order:-1}
@media(min-width:760px){.hero-media{order:0}}
.hero-media{position:relative;display:flex;align-items:center;justify-content:center;padding:12px 0 6px;will-change:transform}
.glow{position:absolute;z-index:0;width:min(330px,92vw);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(233,196,106,.38),rgba(233,196,106,.10) 52%,transparent 72%);background:radial-gradient(circle,color-mix(in srgb,var(--gold) 38%,transparent),color-mix(in srgb,var(--gold) 10%,transparent) 52%,transparent 72%);filter:blur(16px);pointer-events:none;animation:glowpulse 14s ease-in-out infinite alternate}
.frame{position:relative;z-index:2;width:min(230px,62vw);aspect-ratio:4/5;padding:3px;border-radius:24px;overflow:hidden;background:rgba(233,196,106,.5);background:color-mix(in srgb,var(--gold) 50%,transparent);box-shadow:0 20px 45px rgba(0,0,0,.5),0 0 0 6px rgba(233,196,106,.05);animation:breathe 8s ease-in-out infinite alternate}
.frame:before{content:"";position:absolute;inset:-62%;z-index:0;background:conic-gradient(from 0deg,rgba(233,196,106,0) 0deg,rgba(233,196,106,0) 238deg,rgba(233,196,106,.85) 288deg,#fffbe8 322deg,rgba(233,196,106,.85) 350deg,rgba(233,196,106,0) 360deg);background:conic-gradient(from 0deg,color-mix(in srgb,var(--gold) 0%,transparent) 0deg,color-mix(in srgb,var(--gold) 0%,transparent) 238deg,color-mix(in srgb,var(--gold) 85%,transparent) 288deg,#fffbe8 322deg,color-mix(in srgb,var(--gold) 85%,transparent) 350deg,color-mix(in srgb,var(--gold) 0%,transparent) 360deg);animation:spin 9s linear infinite;will-change:transform}
.portrait{position:relative;z-index:1;margin:0;width:100%;height:100%;border-radius:22px;overflow:hidden;background:var(--bg)}
.portrait img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 0;transform-origin:50% 22%;animation:kenburns 20s ease-in-out infinite alternate;will-change:transform}
.sheen{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(105deg,rgba(255,255,255,0) 36%,rgba(255,246,214,.20) 48%,rgba(255,255,255,0) 60%);transform:translateX(-130%);animation:sheen 11s ease-in-out infinite}
@keyframes kenburns{0%{transform:scale(1)}100%{transform:scale(1.06)}}
@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@keyframes breathe{from{transform:translateY(0)}to{transform:translateY(-7px)}}
@keyframes sheen{0%,52%{transform:translateX(-130%)}84%,100%{transform:translateX(130%)}}
@keyframes glowpulse{0%{opacity:.5;transform:scale(.95)}100%{opacity:.9;transform:scale(1.05)}}
@media(prefers-reduced-motion:reduce){.portrait img,.glow,.frame,.frame:before,.sheen{animation:none}.sheen{opacity:0}}
.eyebrow{color:var(--gold);font-size:13px;letter-spacing:.5px;margin:0 0 2px}
.hero h1{font-size:30px;margin:0 0 6px}
.hero-sub{font-size:16.5px}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin:14px 0 6px}
.feat{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:16px 0}
@media(min-width:620px){.feat{grid-template-columns:repeat(4,1fr)}}
.feat div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;text-align:center;font-size:13.5px}
.steps{list-style:none;padding:0;display:grid;gap:10px}
.steps li{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.steps .n{display:inline-flex;width:26px;height:26px;border-radius:50%;background:var(--gold);color:var(--navy);align-items:center;justify-content:center;font-weight:700;margin-inline-end:8px;font-size:14px}
.grades{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:8px}
@media(min-width:620px){.grades{grid-template-columns:repeat(3,1fr)}}
.grades a{display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px;text-align:center;font-size:14.5px;color:var(--ink)}
.qa{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:8px 0}
.qa h3{font-size:15.5px;color:var(--gold)}
.qa p{font-size:14.5px;color:var(--ink);margin:0}
.theme-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;padding:0;background:transparent;border:1px solid var(--line);color:var(--mute);border-radius:99px;cursor:pointer;font-family:inherit;line-height:1}
.theme-btn:hover{color:var(--gold);border-color:var(--gold)}
.theme-btn .i-moon{display:none}
html[data-theme="light"] .theme-btn .i-sun{display:none}
html[data-theme="light"] .theme-btn .i-moon{display:block}
.sec-block{margin:26px 0 10px}
.sec-block>h2{margin-top:0}
.sec-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;flex-wrap:wrap}
@media(max-width:430px){.brand{font-size:13px}.brand img{width:32px;height:32px}nav.top a{padding:5px 8px;font-size:12.5px}.hdr .in{gap:8px;padding:7px 10px}}
.hero.no-media{grid-template-columns:1fr}
@media(min-width:760px){.hero.no-media{grid-template-columns:1fr}}
.prod-grid{display:grid;gap:12px;margin:12px 0}
@media(min-width:700px){.prod-grid{grid-template-columns:1fr 1fr}}
.prod{background:var(--card);border:1px solid var(--line);border-radius:18px;overflow:hidden;display:flex;flex-direction:column}
.prod img.cover{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:var(--field);border-bottom:1px solid var(--line)}
.prod img.cover-wide{display:block;width:100%;max-height:280px;object-fit:cover;background:var(--field)}
.prod-body{padding:14px;display:flex;flex-direction:column;gap:6px;flex:1}
.prod-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.prod-top h3{margin:0;font-size:17px}
.prod .btn{margin-top:auto}
.prod-detail{display:grid;gap:14px}
@media(min-width:700px){.prod-detail{grid-template-columns:1fr 1fr;align-items:start}}
.hero-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.hero-badges span{font-size:12.5px;color:var(--mute);border:1px solid var(--line);border-radius:99px;padding:4px 10px;background:rgba(233,196,106,.06)}
.pkg-grid{display:grid;gap:12px;margin:12px 0}
@media(min-width:700px){.pkg-grid{grid-template-columns:1fr 1fr}}
.pkg{position:relative;background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:8px;overflow:hidden}
.pkg:before{content:"";position:absolute;inset-inline:0;top:0;height:3px;background:linear-gradient(90deg,transparent,var(--gold),transparent);opacity:.8}
.pkg-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.pkg-top h3{font-size:18px;margin:0;color:var(--ink)}
.price{display:flex;align-items:baseline;gap:3px;white-space:nowrap;color:var(--gold)}
.price b{font-size:26px;line-height:1}
.price span{font-size:12.5px;color:var(--mute)}
.pkg-meta{font-size:13.5px;color:var(--mute)}
.pkg-list{list-style:none;margin:2px 0 6px;padding:0;display:grid;gap:5px;font-size:14.5px}
.pkg-list li{position:relative;padding-inline-start:16px}
.pkg-list li:before{content:"\\2713";position:absolute;inset-inline-start:0;color:var(--ok);font-size:12.5px}
.pkg .btn{margin-top:auto}
.unit-card{margin:10px 0}
.unit-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.unit-head h3{margin:0;font-size:17px;color:var(--gold)}
.lesson-list{list-style:none;margin:0;padding:0}
.lesson-row{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;padding:9px 0;border-bottom:1px solid rgba(170,179,207,.12)}
.lesson-row:last-child{border-bottom:0}
.lr-main{display:grid;gap:1px;min-width:0}
.lr-main b{font-size:15.5px}
.lr-main .small{line-height:1.45}
.lr-tags{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;flex:0 0 auto}
footer{border-top:1px solid var(--line);padding:18px 14px 30px;text-align:center;color:var(--mute);font-size:13.5px}
footer img{width:52px;height:52px;border-radius:50%;margin-bottom:6px}
.kv{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed rgba(170,179,207,.16);font-size:15px}
.kv:last-child{border-bottom:0}
.kv span:first-child{color:var(--mute)}
.code{font-family:ui-monospace,Menlo,Consolas,monospace;background:var(--field);border:1px dashed rgba(233,196,106,.5);color:var(--gold);padding:8px 12px;border-radius:10px;font-size:16px;letter-spacing:1px;display:inline-block}
.tabs{display:flex;gap:6px;overflow-x:auto;margin:10px 0;scrollbar-width:none}
.tabs::-webkit-scrollbar{display:none}
.tabs a{white-space:nowrap;padding:7px 12px;border-radius:99px;background:rgba(170,179,207,.1);color:var(--mute);font-size:14px}
.tabs a.on{background:var(--gold);color:var(--navy);font-weight:700}
.video{position:relative;padding-top:56.25%;border-radius:14px;overflow:hidden;border:1px solid var(--line);margin:10px 0}
.video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.inline{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.list-plain{list-style:none;padding:0;margin:0}
.list-plain li{padding:9px 0;border-bottom:1px solid rgba(170,179,207,.12);display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap}
.list-plain li:last-child{border-bottom:0}

.att-row{display:grid;gap:6px;padding:10px 0;border-bottom:1px solid rgba(170,179,207,.12)}
.att-row:last-child{border-bottom:0}
.att-name{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.att-note{font-size:14px;padding:8px 10px}
@media(min-width:620px){.att-row{grid-template-columns:1.1fr 1.6fr 1fr;align-items:center;gap:10px}}
h1{letter-spacing:-.2px}
.card{border-radius:18px}
.btn{box-shadow:0 2px 12px rgba(233,196,106,.16)}
.btn.ghost,.btn.danger{box-shadow:none}
.stat{border-radius:16px}
.pill{font-weight:600}
.tblwrap{border-radius:16px}
.card + .card{margin-top:10px}
.report{background:transparent}
.report-head{display:flex;flex-direction:column;align-items:flex-start;gap:2px}
.report table{min-width:0;font-size:13.5px}
.report th,.report td{padding:7px 6px}
@media print{
  body{background:#fff;color:#111}
  .hdr,footer,.tabs,.navbtns,.no-print,.flash{display:none !important}
  .wrap{max-width:none;padding:0}
  .card,.stat,.qa,.tblwrap{background:#fff !important;border-color:#bbb !important;box-shadow:none !important;color:#111 !important}
  h1,h2,h3,th{color:#0F1F4A !important}
  th{background:#eee !important}
  td,th{border-color:#ccc !important}
  .pill{border-color:#999 !important;color:#111 !important;background:#f2f2f2 !important}
  .stat b{color:#0F1F4A !important}
  .muted,.small{color:#444 !important}
  a{color:#0F1F4A !important}
}
`;
