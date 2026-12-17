module.exports = `
:root{--navy:#0F1F4A;--gold:#E9C46A;--bg:#0a1634;--card:#14264f;--ink:#f4f1e6;--mute:#aab3cf;--ok:#4cc38a;--bad:#ef6b6b;--line:rgba(233,196,106,.18)}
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
.hdr{position:sticky;top:0;z-index:30;background:rgba(10,22,52,.97);border-bottom:1px solid var(--line);backdrop-filter:blur(8px)}
.hdr .in{max-width:820px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:8px 12px}
.brand{display:flex;align-items:center;gap:8px;font-weight:700;color:var(--gold);font-size:15px;line-height:1.2;flex:0 0 auto}
.brand img{width:38px;height:38px;border-radius:50%;object-fit:cover;border:1px solid var(--line)}
.brand small{display:block;color:var(--mute);font-weight:400;font-size:11px}
nav.top{margin-inline-start:auto;display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding-block:2px}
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
input,select,textarea{width:100%;background:#0d1c40;border:1px solid rgba(170,179,207,.3);color:var(--ink);border-radius:11px;padding:11px 12px;font-size:16px;font-family:inherit}
input:focus,select:focus,textarea:focus{outline:2px solid rgba(233,196,106,.45);outline-offset:1px}
input[type=file]{padding:9px;font-size:14px}
input[type=checkbox],input[type=radio]{width:auto;accent-color:var(--gold)}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px}
@media(max-width:430px){.row2,.row3{grid-template-columns:1fr}}
.flash{border-radius:12px;padding:10px 14px;margin:10px 0;font-size:15px}
.flash.ok{background:rgba(76,195,138,.14);border:1px solid rgba(76,195,138,.45);color:#b8f0d3}
.flash.err{background:rgba(239,107,107,.12);border:1px solid rgba(239,107,107,.45);color:#ffd0d0}
.pill{display:inline-block;font-size:12.5px;padding:2px 9px;border-radius:99px;border:1px solid transparent;white-space:nowrap}
.pill.ok{background:rgba(76,195,138,.16);color:#8ff0bd;border-color:rgba(76,195,138,.35)}
.pill.warn{background:rgba(233,196,106,.16);color:var(--gold);border-color:rgba(233,196,106,.35)}
.pill.no{background:rgba(170,179,207,.12);color:var(--mute);border-color:rgba(170,179,207,.25)}
.pill.bad{background:rgba(239,107,107,.14);color:#ffb3b3;border-color:rgba(239,107,107,.35)}
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
@media(min-width:560px){.stats{grid-template-columns:repeat(4,1fr)}}
.stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;text-align:center}
.stat b{display:block;font-size:22px;color:var(--gold)}
.stat span{font-size:13px;color:var(--mute)}
.tblwrap{overflow-x:auto;border:1px solid var(--line);border-radius:14px;margin:10px 0}
table{width:100%;border-collapse:collapse;font-size:14.5px;min-width:460px}
th,td{padding:9px 10px;text-align:right;border-bottom:1px solid rgba(170,179,207,.14);vertical-align:middle}
th{color:var(--gold);font-weight:600;font-size:13.5px;background:rgba(233,196,106,.06);white-space:nowrap}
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
@media(min-width:760px){.hero{grid-template-columns:1fr 340px}}
.hero-media{order:-1}
@media(min-width:760px){.hero-media{order:0}}
.portrait{position:relative;border-radius:22px;overflow:hidden;border:1px solid var(--line);box-shadow:0 18px 50px rgba(0,0,0,.35);max-width:320px;margin:0 auto}
.portrait img{display:block;width:100%;height:auto}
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
footer{border-top:1px solid var(--line);padding:18px 14px 30px;text-align:center;color:var(--mute);font-size:13.5px}
footer img{width:52px;height:52px;border-radius:50%;margin-bottom:6px}
.kv{display:flex;justify-content:space-between;gap:10px;padding:7px 0;border-bottom:1px dashed rgba(170,179,207,.16);font-size:15px}
.kv:last-child{border-bottom:0}
.kv span:first-child{color:var(--mute)}
.code{font-family:ui-monospace,Menlo,Consolas,monospace;background:#0d1c40;border:1px dashed rgba(233,196,106,.5);color:var(--gold);padding:8px 12px;border-radius:10px;font-size:16px;letter-spacing:1px;display:inline-block}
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
`;
