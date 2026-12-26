module.exports = `
:root{
  --navy:#0F1F4A;
  --gold:#E9C46A;
  --gold-ink:#0B1530;
  --bg:#08122B;
  --bg2:#0C1936;
  --card:#111F42;
  --card2:#16264C;
  --ink:#F6F2E7;
  --mute:#A6B0CC;
  --ok:#57CD92;
  --bad:#F0796F;
  --line:rgba(255,255,255,.10);
  --line2:rgba(233,196,106,.22);
  --field:#0C1A38;
  --hdr:rgba(8,18,43,.88);
  --shadow:rgba(0,0,0,.45);
  --soft:rgba(233,196,106,.10);
  --r-lg:26px;
  --r-md:18px;
  --r-sm:14px;
  --ff:'IBM Plex Sans Arabic',system-ui,sans-serif;
  --fd:'Tajawal','IBM Plex Sans Arabic',system-ui,sans-serif;
}
html[data-theme="light"]{
  --navy:#0F1F4A;
  --gold:#9C6F14;
  --gold-ink:#FFFDF6;
  --bg:#F7F3E9;
  --bg2:#EFE8D8;
  --card:#FFFFFF;
  --card2:#FBF8F0;
  --ink:#17223F;
  --mute:#5D6787;
  --ok:#1F7A52;
  --bad:#B3352F;
  --line:rgba(23,34,63,.11);
  --line2:rgba(156,111,20,.24);
  --field:#FFFFFF;
  --hdr:rgba(247,243,233,.9);
  --shadow:rgba(23,34,63,.10);
  --soft:rgba(156,111,20,.09);
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{
  margin:0;background:var(--bg);color:var(--ink);
  font-family:var(--ff);font-size:16.5px;line-height:1.9;
  -webkit-font-smoothing:antialiased;
}
a{color:var(--gold);text-decoration:none}
img{max-width:100%}
h1,h2,h3,h4{font-family:var(--fd);font-weight:800;letter-spacing:-.01em}
h1{font-size:clamp(30px,8.4vw,44px);line-height:1.14;margin:6px 0 14px}
h2{font-size:clamp(21px,5.4vw,27px);line-height:1.25;margin:0 0 12px;color:var(--ink)}
.card>h2,.card h2{font-size:19px;margin:0 0 10px}
.card>h1{font-size:clamp(26px,7vw,34px)}
h3{font-size:18px;line-height:1.35;margin:0 0 8px;font-weight:700}
p{margin:0 0 10px}
hr{border:0;border-top:1px solid var(--line);margin:20px 0}
.wrap{max-width:780px;margin:0 auto;padding:22px 18px 96px}

/* header */
.hdr{position:sticky;top:0;z-index:30;background:var(--hdr);border-bottom:1px solid var(--line);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.hdr .in{max-width:780px;margin:0 auto;display:flex;align-items:center;gap:10px;padding:10px 16px}
.brand{display:flex;align-items:center;gap:9px;font-family:var(--fd);font-weight:800;color:var(--ink);font-size:15px;line-height:1.2;flex:0 0 auto}
.brand img{width:40px;height:40px;border-radius:50%;object-fit:cover;border:1px solid var(--line2)}
.brand small{display:block;color:var(--mute);font-weight:500;font-size:11px;font-family:var(--ff)}
.hdr-actions{display:flex;align-items:center;gap:6px;flex:0 0 auto}
.hdr-actions>a{font-size:13px;color:var(--mute);white-space:nowrap;padding:7px 6px;font-weight:500}
.hdr-actions>a:hover{color:var(--gold)}
nav.top{margin-inline-start:auto;min-width:0;flex:1 1 auto;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-block:2px;mask-image:linear-gradient(to right,transparent 0,#000 10px,#000 calc(100% - 10px),transparent 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 10px,#000 calc(100% - 10px),transparent 100%)}
nav.top::-webkit-scrollbar{display:none}
nav.top a{white-space:nowrap;padding:7px 13px;border-radius:999px;font-size:13.5px;color:var(--mute);font-weight:500;transition:color .18s,background .18s}
nav.top a.on{background:var(--soft);color:var(--gold);font-weight:700}
.theme-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;background:transparent;border:1px solid var(--line);color:var(--mute);border-radius:999px;cursor:pointer;font-family:inherit;line-height:1;transition:color .18s,border-color .18s,transform .18s}
.theme-btn:hover{color:var(--gold);border-color:var(--line2)}
.theme-btn:active{transform:scale(.94)}
.theme-btn .i-moon{display:none}
html[data-theme="light"] .theme-btn .i-sun{display:none}
html[data-theme="light"] .theme-btn .i-moon{display:block}

/* surfaces */
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:20px;margin:16px 0}
.card.tight{padding:14px 16px}
.card>h1:first-child,.card>h2:first-child{margin-top:0}
.muted{color:var(--mute);font-size:14.5px}
.small{font-size:13.5px;line-height:1.75}
.center{text-align:center}
.inline{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.stack{display:grid;gap:14px}

/* type helpers */
.eyebrow2{display:inline-flex;align-items:center;gap:8px;font-family:var(--ff);font-size:12.5px;font-weight:600;letter-spacing:.06em;color:var(--gold);text-transform:none;margin:0 0 10px}
.eyebrow2:before{content:"";width:22px;height:1px;background:currentColor;opacity:.7}

/* buttons */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--gold);color:var(--gold-ink);font-family:var(--fd);font-weight:700;padding:14px 24px;border-radius:999px;font-size:16px;border:1px solid transparent;cursor:pointer;text-align:center;line-height:1.2;transition:transform .16s,box-shadow .18s,background .18s,border-color .18s;box-shadow:0 6px 20px rgba(233,196,106,.16)}
html[data-theme="light"] .btn{box-shadow:0 6px 18px rgba(156,111,20,.16)}
.btn:hover{transform:translateY(-1px)}
.btn:active{transform:translateY(1px)}
.btn.ghost{background:transparent;color:var(--gold);border:1px solid var(--line2);box-shadow:none}
.btn.ghost:hover{border-color:var(--gold);background:var(--soft)}
.btn.sm{padding:9px 16px;font-size:14px;border-radius:999px}
.btn.danger{background:transparent;color:var(--bad);border:1px solid rgba(240,121,111,.45);box-shadow:none}
.btn.block{display:flex;width:100%}
.btn[disabled]{opacity:.5;cursor:default;transform:none}
.navbtns{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}

/* forms */
label.f{display:block;font-size:13.5px;color:var(--mute);margin-bottom:6px;font-weight:500}
input,select,textarea{width:100%;background:var(--field);border:1px solid var(--line);color:var(--ink);border-radius:var(--r-sm);padding:13px 14px;font-size:16px;font-family:inherit;transition:border-color .18s,box-shadow .18s}
input:focus,select:focus,textarea:focus{outline:0;border-color:var(--line2);box-shadow:0 0 0 3px var(--soft)}
input[type=file]{padding:11px;font-size:14px}
input[type=checkbox],input[type=radio]{width:auto;accent-color:var(--gold)}
.row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.row3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px}
@media(max-width:430px){.row2,.row3{grid-template-columns:1fr}}

/* flash + pills */
.flash{border-radius:var(--r-sm);padding:13px 16px;margin:14px 0;font-size:15px;border:1px solid var(--line)}
.flash.ok{background:rgba(87,205,146,.12);border-color:rgba(87,205,146,.4)}
.flash.err{background:rgba(240,121,111,.12);border-color:rgba(240,121,111,.4)}
.pill{display:inline-block;font-size:12.5px;font-weight:600;padding:3px 11px;border-radius:999px;border:1px solid transparent;white-space:nowrap}
.pill.ok{background:rgba(87,205,146,.14);color:var(--ok);border-color:rgba(87,205,146,.3)}
.pill.warn{background:var(--soft);color:var(--gold);border-color:var(--line2)}
.pill.no{background:rgba(166,176,204,.10);color:var(--mute);border-color:var(--line)}
.pill.bad{background:rgba(240,121,111,.13);color:var(--bad);border-color:rgba(240,121,111,.32)}

/* stats */
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:16px 0}
@media(min-width:560px){.stats{grid-template-columns:repeat(4,1fr)}}
.stat{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:16px 12px;text-align:center}
.stat b{display:block;font-family:var(--fd);font-size:24px;font-weight:800;color:var(--gold);line-height:1.3}
.stat > span{font-size:12.5px;color:var(--mute)}

/* tables */
.tblwrap{overflow-x:auto;border:1px solid var(--line);border-radius:var(--r-md);margin:14px 0;background:var(--card)}
table{width:100%;border-collapse:collapse;font-size:14px;min-width:0}
th,td{padding:11px 10px;text-align:right;border-bottom:1px solid var(--line);vertical-align:middle}
td{word-break:break-word}
th{color:var(--mute);font-weight:600;font-size:12.5px;letter-spacing:.02em;background:var(--bg2);white-space:nowrap}
tr:last-child td{border-bottom:0}

/* lists */
.list-plain{list-style:none;padding:0;margin:0}
.list-plain li{padding:14px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}
.list-plain li:last-child{border-bottom:0}
.kv{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px dashed var(--line);font-size:15px}
.kv:last-child{border-bottom:0}
.kv span:first-child{color:var(--mute)}
.code{font-family:ui-monospace,Menlo,Consolas,monospace;background:var(--field);border:1px dashed var(--line2);color:var(--gold);padding:9px 14px;border-radius:12px;font-size:16px;letter-spacing:1px;display:inline-block}
.tabs{display:flex;gap:8px;overflow-x:auto;margin:14px 0 20px;scrollbar-width:none;padding-bottom:2px;mask-image:linear-gradient(to right,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 16px,#000 calc(100% - 16px),transparent 100%)}
.tabs::-webkit-scrollbar{display:none}
.tabs a{white-space:nowrap;padding:9px 15px;border-radius:999px;background:transparent;border:1px solid var(--line);color:var(--mute);font-size:14px;font-weight:500;transition:all .18s}
.tabs a.on{background:var(--gold);border-color:var(--gold);color:var(--gold-ink);font-weight:700}
.video{position:relative;padding-top:56.25%;border-radius:var(--r-md);overflow:hidden;border:1px solid var(--line);margin:14px 0}
.video iframe{position:absolute;inset:0;width:100%;height:100%;border:0}

/* lesson list (student + admin) */
.lesson{position:relative;display:flex;gap:14px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:16px;margin:12px 0;transition:border-color .18s,transform .18s}
.lesson .num{flex:0 0 40px;height:40px;border-radius:50%;background:var(--soft);color:var(--gold);display:flex;align-items:center;justify-content:center;font-family:var(--fd);font-weight:800;font-size:15px}
.lesson .body{flex:1;min-width:0}
.lesson .body h3{font-size:17px;margin-bottom:4px}
.lesson .body p{font-size:14px;color:var(--mute);margin:0 0 8px}
.lesson.locked{opacity:.8}

/* quiz */
.q{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:20px;margin:14px 0}
.q .qt{font-family:var(--fd);font-weight:700;font-size:17px;margin-bottom:14px}
.opt{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:var(--r-sm);border:1px solid var(--line);margin-bottom:9px;cursor:pointer;transition:border-color .16s,background .16s}
.opt:hover{background:var(--soft)}
.opt input{margin-top:6px;flex:0 0 auto}
.opt.correct{border-color:rgba(87,205,146,.55);background:rgba(87,205,146,.1)}
.opt.wrong{border-color:rgba(240,121,111,.55);background:rgba(240,121,111,.1)}

/* hero */
.hero{position:relative;display:grid;gap:22px;align-items:center;margin:8px 0 12px}
@media(min-width:760px){.hero{grid-template-columns:1fr 360px;gap:30px}.hero.no-media{grid-template-columns:1fr}}
.hero-media{order:-1;position:relative;display:flex;align-items:center;justify-content:center;padding:6px 0 0;will-change:transform}
@media(min-width:760px){.hero-media{order:0}}
.glow{position:absolute;z-index:0;width:min(340px,94vw);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--gold) 34%,transparent),color-mix(in srgb,var(--gold) 8%,transparent) 55%,transparent 74%);filter:blur(22px);pointer-events:none;animation:glowpulse 16s ease-in-out infinite alternate}
.frame{position:relative;z-index:2;width:min(268px,74vw);aspect-ratio:4/4.7;border-radius:28px;overflow:hidden;background:transparent;animation:breathe 9s ease-in-out infinite alternate}
.portrait{position:relative;z-index:1;margin:0;width:100%;height:100%;border-radius:28px;overflow:hidden;background:linear-gradient(180deg,var(--card2),var(--bg2))}
.portrait img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 0;transform-origin:50% 24%;animation:kenburns 22s ease-in-out infinite alternate;will-change:transform;
  -webkit-mask-image:linear-gradient(180deg,#000 68%,rgba(0,0,0,.35) 88%,transparent 100%);
  mask-image:linear-gradient(180deg,#000 68%,rgba(0,0,0,.35) 88%,transparent 100%)}
.sheen{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(105deg,rgba(255,255,255,0) 38%,rgba(255,246,214,.14) 50%,rgba(255,255,255,0) 62%);transform:translateX(-130%);animation:sheen 13s ease-in-out infinite}
@keyframes kenburns{0%{transform:scale(1)}100%{transform:scale(1.05)}}
@keyframes breathe{from{transform:translateY(0)}to{transform:translateY(-6px)}}
@keyframes sheen{0%,56%{transform:translateX(-130%)}88%,100%{transform:translateX(130%)}}
@keyframes glowpulse{0%{opacity:.45;transform:scale(.94)}100%{opacity:.85;transform:scale(1.06)}}
@media(prefers-reduced-motion:reduce){.portrait img,.glow,.frame,.sheen{animation:none}.sheen{opacity:0}}
.eyebrow{display:inline-block;color:var(--gold);font-size:12.5px;font-weight:600;letter-spacing:.05em;margin:0 0 12px;border:1px solid var(--line2);background:var(--soft);padding:5px 14px;border-radius:999px}
.hero h1{font-size:clamp(34px,9.6vw,54px);margin:0 0 14px;line-height:1.08}
.hero-sub{font-size:16.5px;color:var(--ink);opacity:.92;margin:0 0 8px}
.hero-note{font-size:14.5px;line-height:1.85}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin:20px 0 6px}
.hero-badges{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.hero-badges span{font-size:12.5px;color:var(--mute);border:1px solid var(--line);border-radius:999px;padding:6px 13px;background:var(--card)}
.feat{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin:18px 0}
@media(min-width:620px){.feat{grid-template-columns:repeat(4,1fr)}}
.feat div{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:16px 12px;text-align:center;font-size:13.5px;color:var(--ink)}
.steps{list-style:none;padding:0;margin:0;display:grid;gap:12px}
.steps li{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:18px}
.steps .n{display:inline-flex;width:28px;height:28px;border-radius:50%;background:var(--gold);color:var(--gold-ink);align-items:center;justify-content:center;font-family:var(--fd);font-weight:800;margin-inline-end:10px;font-size:14px}
.steps b{font-family:var(--fd);font-size:17px;font-weight:700}
.steps p{margin:6px 0 0;font-size:14.5px;color:var(--mute)}
.grades{list-style:none;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:10px}
@media(min-width:620px){.grades{grid-template-columns:repeat(3,1fr)}}
.grades a{display:block;background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:14px;text-align:center;font-size:14.5px;color:var(--ink)}
.qa{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:18px 20px;margin:12px 0}
.qa h3{font-size:16.5px;color:var(--gold);margin-bottom:6px}
.qa p{font-size:14.5px;color:var(--ink);margin:0;line-height:1.85}

/* sections */
.sec-block{margin:56px 0 0}
.sec-block>h2{margin-top:0}
.sec-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.sec-head h2{margin:0;font-size:clamp(23px,6vw,30px)}
.sec-head a{font-size:13.5px}

/* packages */
.pkg-grid{display:grid;gap:16px;margin:18px 0 12px}
@media(min-width:700px){.pkg-grid{grid-template-columns:1fr 1fr}}
.pkg{position:relative;background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:22px;display:flex;flex-direction:column;gap:10px;overflow:hidden;transition:border-color .2s,transform .2s}
.pkg:before{content:"";position:absolute;inset-inline:0;top:0;height:2px;background:linear-gradient(90deg,transparent,var(--gold),transparent);opacity:.7}
.pkg-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.pkg-top h3{font-size:19px;margin:0;color:var(--ink)}
.price{display:flex;align-items:baseline;gap:4px;white-space:nowrap;color:var(--gold)}
.price b{font-family:var(--fd);font-size:30px;font-weight:800;line-height:1}
.price span{font-size:12.5px;color:var(--mute)}
.pkg-meta{font-size:13.5px;color:var(--mute)}
.pkg-list{list-style:none;margin:4px 0 8px;padding:0;display:grid;gap:7px;font-size:14.5px}
.pkg-list li{position:relative;padding-inline-start:18px}
.pkg-list li:before{content:"\\2713";position:absolute;inset-inline-start:0;color:var(--ok);font-size:12.5px}
.pkg .btn{margin-top:auto}

/* units + lessons showcase */
.unit-card{margin:14px 0}
.unit-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px}
.unit-head h3{margin:0;font-size:18px;color:var(--gold)}
.lesson-list{list-style:none;margin:0;padding:0}
.lesson-row{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line)}
.lesson-row:last-child{border-bottom:0;padding-bottom:0}
.lr-main{display:grid;gap:2px;min-width:0}
.lr-main b{font-size:15.5px;font-weight:700}
.lr-main .small{line-height:1.7}
.lr-tags{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;flex:0 0 auto}

/* store */
.prod-grid{display:grid;gap:16px;margin:18px 0}
@media(min-width:700px){.prod-grid{grid-template-columns:1fr 1fr}}
.prod{background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden;display:flex;flex-direction:column;transition:border-color .2s,transform .2s}
.prod img.cover{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;background:var(--bg2);border-bottom:1px solid var(--line)}
.prod img.cover-wide{display:block;width:100%;max-height:300px;object-fit:cover;background:var(--bg2)}
.prod-body{padding:18px;display:flex;flex-direction:column;gap:8px;flex:1}
.prod-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.prod-top h3{margin:0;font-size:18px}
.prod .btn{margin-top:auto}
.prod-detail{display:grid;gap:16px}
@media(min-width:700px){.prod-detail{grid-template-columns:1fr 1fr;align-items:start}}

/* attendance */
.att-row{display:grid;gap:8px;padding:14px 0;border-bottom:1px solid var(--line)}
.att-row:last-child{border-bottom:0}
.att-name{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.att-note{font-size:14px;padding:9px 12px}
@media(min-width:620px){.att-row{grid-template-columns:1.1fr 1.6fr 1fr;align-items:center;gap:12px}}

/* reveal on scroll */
.rv{opacity:0;transform:translateY(16px);transition:opacity .55s cubic-bezier(.22,.7,.3,1),transform .55s cubic-bezier(.22,.7,.3,1)}
.rv.in{opacity:1;transform:none}
@media(prefers-reduced-motion:reduce){.rv{opacity:1;transform:none;transition:none}}
@media(hover:hover){
  .pkg:hover,.prod:hover,.lesson:hover,.qa:hover{border-color:var(--line2)}
  .pkg:hover,.prod:hover{transform:translateY(-2px)}
}

/* footer */
footer{border-top:1px solid var(--line);padding:34px 18px 44px;text-align:center;color:var(--mute);font-size:13.5px;background:var(--bg2)}
footer img{width:56px;height:56px;border-radius:50%;margin-bottom:10px;border:1px solid var(--line2)}
footer .small{margin-top:8px}

@media(max-width:430px){
th,td{padding:9px 7px;font-size:12.5px}th{font-size:11.5px}
.hdr .in{flex-wrap:wrap;padding:9px 12px 0;gap:6px}
.brand{font-size:13.5px;gap:7px;flex:1 1 auto}.brand img{width:34px;height:34px}.brand small{font-size:10px;letter-spacing:.02em}
nav.top{order:3;flex:1 0 100%;margin:0 -12px;padding:6px 12px 8px;gap:6px}
nav.top a{padding:7px 12px;font-size:13px}
nav.top a.sec{display:none}
nav.top.one{order:0;flex:0 0 auto;margin:0;padding:0;mask-image:none;-webkit-mask-image:none}
.tabs{mask-image:linear-gradient(to right,transparent 0,#000 26px,#000 calc(100% - 26px),transparent 100%);-webkit-mask-image:linear-gradient(to right,transparent 0,#000 26px,#000 calc(100% - 26px),transparent 100%)}
}

/* ---- animated hero portrait ---- */
@keyframes kb{from{transform:scale(1.03) translate3d(0,0,0)}to{transform:scale(1.1) translate3d(0,-2.5%,0)}}
@keyframes heroFade{0%{opacity:0}4%{opacity:1}30%{opacity:1}34%{opacity:0}100%{opacity:0}}
.portrait.kb img{animation:kb 22s ease-in-out infinite alternate;will-change:transform}
.portrait.multi img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;animation:heroFade 18s linear infinite,kb 18s ease-in-out infinite alternate}
@media(prefers-reduced-motion:reduce){
.portrait img{animation:none!important}
.portrait.multi img{opacity:0}
.portrait.multi img:first-child{opacity:1}
}

/* ---- stats / counters ---- */
.stats{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.stat{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:18px 14px;text-align:center;box-shadow:var(--sh)}
.stat b{display:block;font-family:var(--fd);font-weight:800;font-size:clamp(26px,7.4vw,34px);line-height:1;color:var(--gold);letter-spacing:-.01em}
.stat > span{display:block;margin-top:7px;font-size:12.5px;color:var(--mute)}
@media(min-width:560px){.stats{grid-template-columns:repeat(4,1fr)}}

/* ---- why choose ---- */
.why-grid{display:grid;gap:12px}
.why{display:flex;gap:13px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:16px 15px;box-shadow:var(--sh)}
.why .wi{flex:0 0 auto;width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--soft);color:var(--gold)}
.why .wi svg{width:20px;height:20px}
.why b{display:block;font-size:15.5px;margin-bottom:3px}
.why p{margin:0;line-height:1.6}
@media(min-width:560px){.why-grid{grid-template-columns:repeat(2,1fr)}}

/* ---- image bands ---- */
.band{position:relative;margin:34px 0;border-radius:var(--r-lg);overflow:hidden;border:1px solid var(--line);box-shadow:var(--sh-lg);isolation:isolate}
.band img{width:100%;height:340px;object-fit:cover;object-position:50% 22%;display:block}
.band img.crop-a{object-position:50% 5%}
.band img.crop-b{object-position:50% 14%;filter:saturate(1.02)}
.band::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(6,12,30,.97) 14%,rgba(6,12,30,.86) 50%,rgba(6,12,30,.4) 100%);z-index:1}
.band-copy{position:absolute;inset:auto 0 0 0;z-index:2;padding:22px 18px 20px;color:#fff}
.band-copy h2{color:#fff;margin:6px 0 8px;font-size:clamp(21px,5.6vw,28px);line-height:1.28}
.band-copy .small{color:rgba(255,255,255,.82);margin:0 0 14px;line-height:1.6}
.band-copy .eyebrow2{color:#E9C46A}
.band-copy .eyebrow2::after{background:rgba(233,196,106,.5)}
.band-copy .btn{width:100%}
.band-copy .btn.ghost{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.4);color:#fff}

/* ---- accordion ---- */
.acc{display:grid;gap:10px}
.acc .qa{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);overflow:hidden;box-shadow:var(--sh)}
.acc summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 16px;font-weight:700;font-size:15px;color:var(--ink)}
.acc summary::-webkit-details-marker{display:none}
.acc summary .chev{flex:0 0 auto;color:var(--gold);transition:transform .25s ease}
.acc details[open] summary .chev{transform:rotate(180deg)}
.acc .qa-body{padding:0 16px 16px;color:var(--mute)}
.acc .qa-body p{margin:0;line-height:1.7;font-size:14.5px}
.acc details[open]{border-color:var(--line2);box-shadow:var(--sh-lg)}

/* ---- moving buttons ---- */
.btn{position:relative;overflow:hidden}
.btn::after{content:"";position:absolute;top:0;bottom:0;width:38%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.42),transparent);transform:skewX(-14deg);transition:none;pointer-events:none}
.btn:hover::after,.btn:focus-visible::after{animation:sweep .9s ease}
@keyframes sweep{from{left:-60%}to{left:120%}}
.btn.free{display:inline-flex;align-items:center;justify-content:center;gap:8px;animation:pulse 3.6s ease-in-out infinite}
@keyframes pulse{0%,100%{box-shadow:0 8px 22px rgba(233,196,106,.28)}50%{box-shadow:0 10px 30px rgba(233,196,106,.5)}}
@media(prefers-reduced-motion:reduce){.btn::after{display:none}.btn.free{animation:none}}

/* ---- support ---- */
.support{display:grid;gap:14px;background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:18px 16px;box-shadow:var(--sh);margin-bottom:14px}
.support b{font-size:16px}
.support p{margin:6px 0 0}
.support-actions{display:flex;gap:10px;flex-wrap:wrap}
.support-actions .btn{flex:1 1 auto;min-width:120px}
.foot-support{margin-top:14px;padding-top:14px;border-top:1px solid var(--line);font-size:13px}
.foot-support b{display:block;color:var(--ink);font-size:13.5px;margin-bottom:8px}
.foot-support .foot-links{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.foot-support a{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:999px;border:1px solid var(--line2);color:var(--ink)}
.foot-support a.wa{color:var(--gold);border-color:rgba(233,196,106,.5)}

/* ---- poster hero ---- */
.hero-poster{display:block;padding-top:4px}
.poster-wrap{position:relative;border-radius:var(--r-lg);overflow:hidden;border:1px solid var(--line2);box-shadow:var(--sh-lg);background:var(--card);isolation:isolate}
.poster-wrap::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(233,196,106,.18);pointer-events:none}
.poster{width:100%;height:auto;display:block;transform-origin:52% 34%;animation:kb 26s ease-in-out infinite alternate}
.hero-poster .hero-copy{padding-top:22px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 16px}
.chips span{font-size:12.5px;padding:7px 13px;border-radius:999px;border:1px solid var(--line2);background:var(--soft);color:var(--ink);white-space:nowrap}
@media(prefers-reduced-motion:reduce){.poster{animation:none}}

.band.band-tall img{height:400px;object-position:50% 22%}
.band-tall .band-copy h2{font-size:clamp(20px,5.2vw,26px)}
/* ---- reel band ---- */
.reel-band{display:grid;gap:0}
.reel{margin:10px auto 0;max-width:420px;border-radius:22px;overflow:hidden;border:1px solid var(--line);box-shadow:var(--shadow);background:#0b142e;position:relative}
.reel-v,.reel-still,.reel-gif{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover}
/* five stills cross-fading in place of the old reel video */
.reel{width:100%}
.reel-slides{position:relative;width:100%;aspect-ratio:4/5}
.reel-slide{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1.1s ease}
.reel-slide.on{opacity:1}
@media(prefers-reduced-motion:reduce){.reel-slide{transition:none}}
.reel-still{display:none}
.reel-gif{display:none}
.reel.fallback .reel-v{display:none}
.reel.fallback .reel-gif{display:block}
.reel-cap{margin:10px 2px 0;color:var(--muted);font-size:15px;line-height:1.7}
.reel-cta{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
/* reduced motion stops decorative movement only; the reel clip is the product, so it still plays */
.reel.broken .reel-v{display:none}
.reel.broken .reel-still{display:block}
.unit-grid{display:grid;gap:0}
.card.narrow{max-width:560px;margin-inline:auto}
.reel-chips{display:none}
.lesson{flex-wrap:wrap}
.lesson-act{flex:1 0 100%;margin-top:8px}

/* ---- tour card ---- */
.tour{border-color:rgba(233,196,106,.45)}
.tour-top{display:flex;align-items:center;justify-content:space-between}
.tour-x{border:0;background:transparent;color:var(--muted);font-size:26px;line-height:1;cursor:pointer;padding:0 4px}
.tour-video{margin:10px 0 12px;border-radius:16px;overflow:hidden;background:#0b142e;aspect-ratio:16/9}
.tour-video iframe{width:100%;height:100%;border:0;display:block}
.tour-empty{display:flex;align-items:center;justify-content:center;color:#cbd5f5;font-size:14px;padding:16px;text-align:center}

/* ---- support widget ---- */
.sup-btn{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;border-radius:999px;border:1px solid var(--line2);background:transparent;color:var(--gold);font-family:inherit;font-weight:800;font-size:18px;line-height:1;cursor:pointer;transition:color .18s,border-color .18s,background .18s,transform .18s}
.sup-btn:hover{background:var(--gold);color:#0F1F4A;border-color:var(--gold)}
.sup-btn:active{transform:scale(.94)}
.sup-wrap{position:fixed;inset:0;z-index:90;display:none;align-items:flex-end;justify-content:center;padding:14px;background:rgba(5,10,24,.62);-webkit-backdrop-filter:blur(2px);backdrop-filter:blur(2px)}
.sup-wrap.on{display:flex}
.sup-panel{width:min(94vw,400px);max-height:84vh;overflow:auto;background:var(--card);border:1px solid var(--line2);border-radius:20px;padding:16px;box-shadow:0 22px 60px rgba(0,0,0,.5);font-size:15px}
.sup-head{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.sup-head span{font-size:12px;color:var(--muted)}
.sup-x{margin-inline-start:auto;border:0;background:transparent;color:var(--muted);font-size:22px;line-height:1;cursor:pointer}
.sup-form{display:flex;flex-direction:column;gap:6px}
.sup-opt{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;font-size:14px;cursor:pointer}
.sup-opt input{accent-color:var(--gold)}
.sup-form textarea{width:100%;border:1px solid var(--line);border-radius:12px;padding:8px;background:transparent;color:inherit;font-family:inherit;font-size:14px}
.sup-wa{margin-top:8px}

/* ---- booklets ---- */
.bk-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;margin-top:12px}
@media(min-width:640px){.bk-grid{grid-template-columns:repeat(3,1fr)}}
.wrap{padding-bottom:96px}

.pkg.gold{border-color:rgba(233,196,106,.75);box-shadow:0 0 0 1px rgba(233,196,106,.35),0 18px 40px rgba(0,0,0,.28);position:relative}
.pkg-badge{display:inline-flex;align-self:flex-start;width:max-content;max-width:100%;align-items:center;gap:4px;background:var(--gold);color:#0F1F4A;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;margin:0 0 8px}
.pkg-perks{list-style:none;padding:0;margin:8px 0 0}
.pkg-perks li{padding-inline-start:22px;position:relative;font-size:14px}
.pkg-perks li::before{content:"✓";position:absolute;inset-inline-start:0;color:var(--gold);font-weight:800}
.goldbtn{background:var(--gold);color:#0F1F4A}


/* ================= wide screens ================= */
@media(min-width:1000px){
  body{font-size:17px}
  .wrap{max-width:1180px;padding:34px 32px 110px}
  .hdr{background:transparent;border-bottom:0;padding:14px 0 6px}
  .hdr .in{max-width:1180px;padding:10px 20px;gap:14px;background:var(--hdr);border:1px solid var(--line);border-radius:999px;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);box-shadow:0 10px 30px rgba(0,0,0,.18)}
  .brand{font-size:17px;gap:11px}
  .brand img{width:46px;height:46px}
  .brand small{font-size:11.5px}
  nav.top{gap:4px}
  nav.top a{font-size:14.5px;padding:9px 15px;border-radius:999px}
  nav.top a.on{background:var(--soft);color:var(--gold)}
  .hdr-actions>a{font-size:14px;padding:8px 10px}
  .theme-btn,.sup-btn{width:42px;height:42px}

  .hero-poster{display:grid;grid-template-columns:minmax(0,468px) minmax(0,1fr);gap:56px;align-items:center;padding-top:10px}
  .hero-poster .hero-copy{padding-top:0}
  .hero h1{font-size:clamp(48px,4.9vw,74px);line-height:1.03;margin-bottom:20px;letter-spacing:-.02em;text-wrap:balance}
  .hero-sub{font-size:20px;line-height:1.7}
  .hero-note{font-size:15.5px;max-width:52ch}
  .cta{margin-top:24px}
  .chips span{font-size:13px;padding:8px 15px}

  .sec-block{margin:96px 0 0}
  .sec-head{margin-bottom:22px}
  .sec-head h2{font-size:clamp(32px,3.2vw,46px);letter-spacing:-.02em}
  h2{font-size:30px;letter-spacing:-.01em}
  .eyebrow2{font-size:13px;margin-bottom:14px}

  .reel-band{grid-template-columns:minmax(0,470px) minmax(0,1fr);gap:56px;align-items:center}
  .reel-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px;max-width:34ch}
  .reel-chips span{font-size:12.5px;padding:7px 13px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--mute)}
  .lesson{display:grid;grid-template-columns:40px minmax(0,1fr) auto;align-items:center;column-gap:18px;padding:18px 20px}
  .lesson .num{width:40px;height:40px}
  .lesson-act{flex:none;margin:0;justify-self:center}
  .lesson .body p{margin-bottom:8px}
  .reel{margin:0;max-width:420px}
  .reel-cap{font-size:18px;margin:0 0 4px;max-width:32ch}
  .reel-cta{margin-top:22px}

  .stats{gap:16px}
  .stat{padding:24px 16px}
  .stat b{font-size:46px}
  .why-grid{grid-template-columns:repeat(3,1fr);gap:16px}
  .why{padding:22px 20px}

  .pkg-grid{grid-template-columns:1fr 1fr;gap:22px}
  .pkg{padding:26px 24px}
  .pkg-top h3{font-size:20px}
  .price b{font-size:34px}
  .pkg-list{font-size:14px}

  .prod-grid{grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px}

  .unit-grid{grid-template-columns:repeat(auto-fit,minmax(400px,1fr));gap:16px;align-items:start}
  .unit-card{margin:0}

  .band{display:grid;grid-template-columns:minmax(0,392px) minmax(0,1fr);align-items:stretch;margin:72px 0}
  .band::after{display:none}
  .band img{height:auto;width:100%;max-height:640px;min-height:0;object-fit:cover;align-self:center}
  .band.band-tall img{height:auto;width:100%;max-height:640px;min-height:0;align-self:center}
  .band-copy{position:static;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:44px 52px;background:var(--card);color:var(--ink)}
  .band-copy h2,.band-tall .band-copy h2{color:var(--ink);font-size:clamp(26px,2.3vw,34px);letter-spacing:-.02em;margin:8px 0 12px;line-height:1.25}
  .band-copy .small{color:var(--mute);font-size:15px;max-width:36ch;margin-bottom:20px}
  .band-copy .btn{width:auto}
  .band-copy .btn.ghost{background:transparent;border-color:var(--line2);color:var(--gold)}
  .band-copy .eyebrow2{color:var(--gold)}

  .steps{grid-template-columns:repeat(3,1fr);gap:16px}
  .feat{grid-template-columns:repeat(4,1fr);gap:14px}
  .acc{grid-template-columns:1fr 1fr;align-items:start}
  .support{grid-template-columns:1fr auto;align-items:center;gap:24px}
  .tour-video{height:420px;aspect-ratio:auto}
  .qa{padding:20px 22px}
  footer{padding:46px 32px 56px}
  .tblwrap{font-size:14.5px}
}

@media(max-width:560px){.pkg{padding:14px}
.pkg h3{font-size:16px;line-height:1.4}
.pkg .price b{font-size:26px}
.pkg-meta{font-size:12.5px}
.pkg-perks li,.pkg-list li{font-size:13.5px}
.pkg-badge{font-size:11px}}


/* ================= key-art scene: hero + bands ================= */
.scene{position:relative;isolation:isolate;overflow:hidden;border-radius:var(--r-lg);
  border:1px solid rgba(233,196,106,.20);
  background:radial-gradient(120% 92% at 50% 2%,#1b2f66 0%,#0d1b40 46%,#060d22 100%);
  box-shadow:0 26px 60px -22px rgba(3,8,22,.65),0 2px 0 rgba(255,255,255,.03) inset;
  --py:0}
.scene-art{position:absolute;inset:0;z-index:-1;pointer-events:none;translate:0 calc(var(--py) * -9px)}
.sa-map{position:absolute;inset:-10% -26% 30% -26%;
  background:url(/assets/world-map.svg) 50% 30%/contain no-repeat;opacity:.62;
  -webkit-mask-image:radial-gradient(64% 58% at 50% 40%,#000 0%,rgba(0,0,0,.5) 56%,transparent 80%);
  mask-image:radial-gradient(64% 58% at 50% 40%,#000 0%,rgba(0,0,0,.5) 56%,transparent 80%)}
.sa-globe{position:absolute;right:-13%;top:5%;width:70%;height:auto;fill:none;stroke:#E9C46A;
  stroke-width:1.2;opacity:.30;stroke-linecap:round}
.sa-haze{position:absolute;z-index:1;left:-4%;bottom:46%;width:52%;height:24%;
  background:radial-gradient(58% 100% at 42% 100%,rgba(233,196,106,.26) 0%,rgba(233,196,106,.07) 48%,rgba(233,196,106,0) 80%);
  filter:blur(12px)}
.sa-ground{position:absolute;z-index:1;left:0;right:0;bottom:0;height:58%;
  background:linear-gradient(180deg,rgba(2,5,14,0) 0%,rgba(2,5,14,.34) 26%,rgba(2,5,14,.78) 62%,#01040c 100%)}
.sa-pyr{position:absolute;z-index:2;left:1%;bottom:50%;width:34%;height:15%}
.sa-sun{position:absolute;z-index:0;left:2%;bottom:44%;width:34%;aspect-ratio:1;border-radius:50%;
  background:radial-gradient(circle,rgba(233,196,106,.40) 0%,rgba(233,196,106,.13) 34%,rgba(233,196,106,0) 66%);
  filter:blur(14px)}
.sa-grain{position:absolute;inset:0;opacity:.13;mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size:160px 160px}
.scene-glow{position:absolute;z-index:1;left:50%;top:42%;width:96%;aspect-ratio:1;border-radius:50%;pointer-events:none;
  background:radial-gradient(circle,rgba(233,196,106,.46) 0%,rgba(233,196,106,.16) 40%,rgba(233,196,106,0) 66%);
  filter:blur(16px);transform:translate(-50%,-50%);translate:0 calc(var(--py) * -15px);
  animation:sceneGlow 9.5s ease-in-out infinite alternate}
.scene-ground{position:absolute;z-index:4;left:50%;bottom:-10px;width:74%;height:34px;border-radius:50%;pointer-events:none;
  background:radial-gradient(50% 50% at 50% 50%,rgba(2,5,14,.92),rgba(2,5,14,.55) 46%,rgba(2,5,14,0) 76%);
  filter:blur(9px);transform:translateX(-50%)}
.scene-subject{position:absolute;z-index:4;left:50%;bottom:0;width:82%;transform:translateX(-50%);
  translate:0 calc(var(--py) * -26px)}
.scene-cut{display:block;width:100%;height:auto;animation:sceneFloat 8.5s ease-in-out infinite alternate;will-change:transform}
.scene-cut.is-video{aspect-ratio:.79;object-fit:cover;object-position:50% 0;border-radius:18px;background:#070d1e;
  box-shadow:0 26px 58px -30px rgba(2,5,14,.95),0 0 0 1px rgba(233,196,106,.16)}
.scene-still{display:none;margin:0}
.scene-still.on{display:block}
.ma-video.off{display:none}
.about-video{position:relative;z-index:2;display:block;width:100%;max-width:300px;height:auto;aspect-ratio:4/5;
  object-fit:cover;object-position:50% 0;border-radius:18px;background:#070d1e;
  box-shadow:0 24px 54px -28px rgba(2,5,14,.9),0 0 0 1px rgba(233,196,106,.16)}
.scene-vignette{position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;
  background:linear-gradient(180deg,rgba(4,9,24,.34) 0%,rgba(4,9,24,0) 24%,rgba(4,9,24,0) 68%,rgba(4,9,24,.42) 100%);
  box-shadow:inset 0 0 64px 14px rgba(4,9,24,.45)}
.hero-scene{width:100%;aspect-ratio:.84}
.scene.has-video .sa-pyr{display:none}
@keyframes sceneFloat{from{transform:translate3d(0,0,0)}to{transform:translate3d(0,-9px,0)}}
@keyframes sceneGlow{from{opacity:.55;transform:translate(-50%,-50%) scale(.95)}to{opacity:.95;transform:translate(-50%,-50%) scale(1.06)}}
@media(prefers-reduced-motion:reduce){
  /* Decorative motion only. The hero clip still plays: it is the product shot,
     not an animation, and hiding it here left desktop users staring at a still. */
  .scene-cut,.scene-glow{animation:none}
  .scene-art,.scene-subject,.scene-glow{translate:none}
}
html[data-theme="light"] .scene{border-color:rgba(156,111,20,.34);box-shadow:0 26px 54px -26px rgba(23,34,63,.45)}

/* ---- about block ---- */
.about-grid{display:grid;gap:16px;align-items:end}
.about-portrait{position:relative;display:flex;align-items:flex-end;justify-content:center;min-height:250px;--py:0}
.about-portrait .scene-glow{width:74%;top:52%;background:radial-gradient(circle,rgba(233,196,106,.30) 0%,rgba(233,196,106,.08) 44%,rgba(233,196,106,0) 70%)}
.about-portrait .scene-ground{bottom:2%;width:62%}
.about-cut{position:relative;z-index:2;display:block;width:100%;max-width:300px;height:auto;
  translate:0 calc(var(--py) * -18px);
  -webkit-mask-image:linear-gradient(180deg,#000 70%,rgba(0,0,0,.45) 88%,rgba(0,0,0,0) 100%),linear-gradient(90deg,rgba(0,0,0,0) 0%,#000 11%,#000 89%,rgba(0,0,0,0) 100%);
  -webkit-mask-composite:source-in;
  mask-image:linear-gradient(180deg,#000 70%,rgba(0,0,0,.45) 88%,rgba(0,0,0,0) 100%),linear-gradient(90deg,rgba(0,0,0,0) 0%,#000 11%,#000 89%,rgba(0,0,0,0) 100%);
  mask-composite:intersect;
  filter:drop-shadow(0 16px 24px rgba(2,6,18,.28))}
@media(min-width:760px){
  .about-grid{grid-template-columns:minmax(0,280px) minmax(0,1fr);gap:30px}
  .about-portrait{min-height:330px}
  .about-cut{max-width:100%}
  .about-video{max-width:100%}
}
html[data-theme="light"] .about-cut{filter:none!important}
html[data-theme="light"] .about-portrait .scene-ground,html[data-theme="light"] .about-portrait .scene-glow{display:none!important}


/* ---- composed bands: his own panel images, shown at native size with glow behind ---- */
.band.band-still{display:grid;gap:14px;margin:34px 0;border:0;border-radius:0;background:transparent;box-shadow:none;overflow:visible}
.band.band-still::after{display:none}
.band-still .band-visual{position:relative;overflow:hidden;border-radius:var(--r-lg);border:1px solid var(--line);
  display:flex;align-items:center;justify-content:center;min-height:0;padding:14px 10px 18px;
  background:radial-gradient(115% 85% at 50% 10%,#17244e 0%,#0c1433 52%,#070d20 100%)}
.band-still .bv-glow{position:absolute;left:50%;top:26%;width:72%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;
  background:radial-gradient(circle,rgba(233,196,106,.34),rgba(233,196,106,.08) 45%,rgba(233,196,106,0) 70%);filter:blur(14px);pointer-events:none}
.band-still .bv-warm{position:absolute;inset:auto 0 0 0;height:48%;pointer-events:none;
  background:linear-gradient(to top,rgba(126,82,22,.30),rgba(126,82,22,0))}
.band-still .band-art-img{position:relative;z-index:1;display:block;width:100%;max-width:100%;height:auto;object-fit:contain}
.band-still .band-copy{position:static;background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);padding:24px 20px;color:var(--ink)}
.band-still .band-copy,.band-still .band-copy h2{color:var(--ink)}
.band-still .band-copy .small{color:var(--mute)}
.band-still .band-copy .eyebrow2{color:var(--gold)}
.band-still .band-copy .btn.ghost{background:transparent;border-color:var(--line2);color:var(--gold)}
.band-still .band-copy .btn{width:auto}
@media(min-width:1000px){
  .band.band-still{grid-template-columns:minmax(0,440px) minmax(0,1fr);gap:26px;align-items:center;margin:72px 0}
  .band-still .band-visual{min-height:0;padding:18px 0}
  .band-still .band-copy{padding:44px 46px}
  .band-still .band-copy h2{font-size:clamp(26px,2.3vw,34px)}
}

/* ================= catalogue grammar (dense cards, big numbers) ================= */
.announce{margin:14px 0 0}
.ann-in{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,rgba(233,196,106,.14),rgba(233,196,106,.04));
  border:1px solid rgba(233,196,106,.28);border-radius:999px;padding:9px 12px 9px 14px;font-size:13.5px}
.ann-in p{margin:0;flex:1 1 auto;color:var(--ink);line-height:1.5}
.ann-dot{width:7px;height:7px;border-radius:50%;background:var(--gold);box-shadow:0 0 0 4px rgba(233,196,106,.16);flex:0 0 auto}
.ann-link{color:var(--gold);font-weight:700;white-space:nowrap;text-decoration:none}
.ann-x{border:0;background:transparent;color:var(--mute);font-size:19px;line-height:1;padding:2px 4px;cursor:pointer}
.cat-bar{display:flex;gap:8px;overflow-x:auto;padding:2px 0 10px;scrollbar-width:none}
.cat-bar::-webkit-scrollbar{display:none}
.chip{border:1px solid var(--line);background:var(--card);color:var(--mute);font:inherit;font-size:13px;
  padding:8px 15px;border-radius:999px;white-space:nowrap;cursor:pointer;transition:border-color .18s,color .18s,background .18s}
.chip.on{border-color:var(--gold);color:var(--gold-ink);background:var(--gold);font-weight:700}
.cat-grid{display:grid;gap:16px;margin:6px 0 4px;align-items:stretch}
@media(min-width:640px){.cat-grid{grid-template-columns:1fr 1fr}}
@media(min-width:1000px){.cat-grid{grid-template-columns:repeat(3,1fr);gap:20px}}
@media(min-width:1000px){.cat-grid.cols2{grid-template-columns:repeat(2,1fr);gap:20px}}
@media(min-width:640px){.cat-grid.cols1{grid-template-columns:minmax(0,420px);justify-content:center}}
@media(min-width:1200px){.cat-grid.cols4{grid-template-columns:repeat(4,1fr);gap:18px}
  .cat-grid.cols4 .cat-body h3{font-size:15px}.cat-grid.cols4 .cat-foot .btn{padding:8px 12px;font-size:12.5px}}
.cat-card{display:flex;flex-direction:column;height:100%;background:var(--card);border:1px solid var(--line);border-radius:var(--r-lg);
  overflow:hidden;box-shadow:var(--sh);transition:transform .2s,border-color .2s}
@media(hover:hover){.cat-card:hover{transform:translateY(-3px);border-color:var(--line2)}}
.cat-cover{position:relative;aspect-ratio:16/10;overflow:hidden;background:#0b142e}
.cat-cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 18%;display:block}
.cat-badge{position:absolute;inset-inline-start:12px;top:12px;background:var(--gold);color:var(--gold-ink);
  font-size:11.5px;font-weight:800;padding:5px 11px;border-radius:999px;letter-spacing:.01em}
.cat-badge.alt{background:rgba(10,20,48,.82);color:#fff;border:1px solid rgba(233,196,106,.45)}
.cat-body{display:flex;flex-direction:column;gap:6px;padding:14px 16px 16px;flex:1 1 auto}
.cat-body h3{font-size:16.5px;margin:0;line-height:1.4}
.cat-meta{margin:0;font-size:12.5px;color:var(--mute);display:flex;gap:8px;flex-wrap:wrap}
.cat-meta span{display:inline-flex;align-items:center;gap:5px}
.cat-meta span::before{content:"";width:3px;height:3px;border-radius:50%;background:var(--gold);opacity:.7}
.cat-meta span:first-child::before{display:none}
.cat-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;padding-top:10px}
.cat-foot .price{display:flex;align-items:baseline;gap:4px}
.cat-foot .price b{font-family:var(--fd);font-size:22px;color:var(--gold)}
.cat-foot .price span{font-size:12px;color:var(--mute)}
.cat-foot .btn{padding:9px 16px;font-size:13.5px}
.cat-empty{grid-column:1/-1;text-align:center;color:var(--mute);font-size:14px;padding:18px}
.numstrip{display:grid;grid-template-columns:repeat(2,1fr);gap:14px;margin:14px 0 0}
@media(min-width:640px){.numstrip{grid-template-columns:repeat(5,1fr)}}
.numstrip>div{background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:18px 12px;text-align:center}
.numstrip b{display:block;font-family:var(--fd);font-size:clamp(28px,4.6vw,38px);line-height:1;color:var(--gold)}
.numstrip span{display:block;margin-top:8px;font-size:12.5px;color:var(--mute)}
.why4{display:grid;gap:12px}
@media(min-width:560px){.why4{grid-template-columns:repeat(2,1fr)}}
@media(min-width:1000px){.why4{grid-template-columns:repeat(4,1fr);gap:16px}}
.why4 .why{align-items:flex-start;text-align:start;flex-direction:column;gap:10px;background:var(--card);
  border:1px solid var(--line);border-radius:var(--r-md);padding:16px 14px;box-shadow:var(--sh)}
.why4 .why .wi{width:38px;height:38px}
.exams-grid{display:grid;gap:16px;margin:16px 0 0}
@media(min-width:700px){.exams-grid{grid-template-columns:repeat(3,1fr)}}
@media(min-width:700px){.exams-grid.cols4{grid-template-columns:repeat(2,1fr)}}
@media(min-width:1200px){.exams-grid.cols4{grid-template-columns:repeat(4,1fr);gap:18px}}
.exam-card{display:flex;flex-direction:column;height:100%;gap:8px;background:var(--card);border:1px solid var(--line);
  border-radius:var(--r-lg);padding:18px 16px;box-shadow:var(--sh)}
.exam-card h3{font-size:16px;margin:0;line-height:1.4}
.exam-card .btn{margin-top:auto;width:100%}
.bigstat{display:flex;align-items:center;gap:14px;background:var(--card);border:1px solid var(--line2);
  border-radius:var(--r-lg);padding:16px 18px;margin-bottom:12px}
.bigstat b{font-family:var(--fd);font-size:clamp(40px,7vw,58px);line-height:.9;color:var(--gold)}
.bigstat span{font-size:13.5px;color:var(--mute);line-height:1.6}
@media(min-width:1000px){.sec-block{margin:72px 0 0}}

/* ---------- real parent messages: chat-bubble cards in the site's own colours ---------- */
.q-grid{display:grid;gap:16px;margin:16px 0 0;align-items:stretch}
@media(min-width:560px){.q-grid{grid-template-columns:repeat(2,1fr);grid-auto-rows:1fr}}
@media(min-width:1200px){.q-grid{grid-template-columns:repeat(4,1fr);gap:18px}}
.q-card{display:flex;flex-direction:column;height:100%;background:var(--card);border:1px solid var(--line);
  border-radius:var(--r-lg);padding:16px 16px 15px;box-shadow:var(--sh)}
.q-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.q-av{width:34px;height:34px;border-radius:50%;background:linear-gradient(180deg,var(--gold),#c99f3e);color:var(--gold-ink);
  display:grid;place-items:center;font-weight:800;font-size:15px;flex:0 0 auto}
.q-who{display:flex;flex-direction:column;gap:3px;min-width:0}
.q-who b{font-size:13.5px;line-height:1.2}
.q-stars{display:inline-flex;gap:1px;color:var(--gold);font-size:12px;line-height:1;letter-spacing:1px}
.q-bubble{position:relative;flex:1 1 auto;display:flex;align-items:center;background:var(--card2);
  border:1px solid var(--line);border-radius:18px;padding:14px 15px;margin-top:4px}
.q-bubble p{margin:0;font-size:14.5px;line-height:1.9;color:var(--ink);text-align:start}

/* Anchor jumps (the announcement bar's "شوف الباقات" and friends) must clear the
   sticky header instead of hiding the section heading underneath it. */
section[id]{scroll-margin-top:104px}
@media(max-width:700px){section[id]{scroll-margin-top:124px}}

/* ---------- electronic exams ---------- */
.exm-bar{position:sticky;top:0;z-index:60;background:var(--hdr);border-bottom:1px solid var(--line2);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.exm-barin{max-width:1080px;margin:0 auto;padding:10px 16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.exm-clock{display:flex;align-items:baseline;gap:8px}
.exm-clock span:first-child{font-family:var(--fd);font-size:26px;line-height:1;color:var(--gold);font-variant-numeric:tabular-nums}
.exm-clock.low span:first-child,.exm-clock span.low{color:var(--bad)}
.exm-clock .small{color:var(--mute)}
.exm-barmeta{color:var(--mute);margin-inline-start:auto}
.exm-qhead{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.exm-num{display:inline-grid;place-items:center;min-width:28px;height:28px;padding:0 8px;border-radius:9px;
  background:var(--soft);color:var(--gold);font-weight:800;font-size:13px}
.exm-qtext{margin:0 0 10px;font-size:16px;line-height:1.8;font-weight:600}
.exm-answer{margin:8px 0 10px;padding:12px 14px;border-radius:var(--r-sm);background:var(--field);
  border:1px solid var(--line);font-size:14.5px;line-height:1.85;white-space:pre-wrap}
.exm-qform .row2{align-items:end}
.exm-sum{display:flex;gap:22px;flex-wrap:wrap;margin:2px 0}
.exm-sum b{display:block;font-family:var(--fd);font-size:26px;color:var(--gold);line-height:1}
.exm-sum span{font-size:12.5px;color:var(--mute)}
.exm-result{text-align:center;padding:26px 18px}
.exm-score{display:flex;align-items:baseline;justify-content:center;gap:8px;margin:10px 0 4px}
.exm-score b{font-family:var(--fd);font-size:clamp(44px,9vw,64px);line-height:1;color:var(--gold)}
.exm-score span{color:var(--mute);font-size:15px}
.exm-verdict{font-size:14.5px;color:var(--ink);margin:6px 0 14px}
.exm-result.pass{border-color:color-mix(in srgb,var(--ok) 45%,var(--line))}
.exm-result.fail{border-color:color-mix(in srgb,var(--bad) 45%,var(--line))}
.exm-block .exm-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}
.exm-block .exm-row:last-child{border-bottom:0}
.exm-rowmain{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1 1 220px}
.exm-itemtop{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px}
.exm-itemtop h3{margin:0;font-size:17px}
.exm-item{display:flex;flex-direction:column;gap:8px}
.exm-item .btn{margin-top:auto}
.exm-grid{display:grid;gap:16px}
@media(min-width:760px){.exm-grid{grid-template-columns:1fr 1fr}}

/* exam grade picker */
.gp{margin:2px 0 4px}
.gp .f{display:block;margin-bottom:7px}
.gp-all{display:flex;gap:10px;align-items:center;padding:11px 13px;border:1px solid var(--line2);border-radius:var(--r-sm);margin:0 0 8px;cursor:pointer;font-weight:600;background:var(--soft)}
.gp-all input{flex:0 0 auto}
.gp-grid{display:grid;grid-template-columns:1fr;gap:4px;max-height:232px;overflow:auto;border:1px solid var(--line);border-radius:var(--r-sm);padding:8px;background:var(--field)}
@media(min-width:560px){.gp-grid{grid-template-columns:1fr 1fr}}
@media(min-width:1000px){.gp-grid{grid-template-columns:repeat(3,1fr)}}
.gp-item{display:flex;gap:9px;align-items:center;padding:7px 9px;border-radius:8px;font-size:13.5px;cursor:pointer;line-height:1.45}
.gp-item:hover{background:var(--soft)}
.gp-item input{flex:0 0 auto;margin:0}
.gp-item input:disabled + span{opacity:.45}

/* exam tables on phones: each row becomes a labelled card instead of squeezing
   seven columns into 390px until the names break one letter per line */
@media(max-width:640px){
.exm-rwrap{border:0;background:transparent;overflow:visible;margin:12px 0}
.exm-rtable{display:block;font-size:14px}
.exm-rtable thead{display:none}
.exm-rtable tbody{display:block}
.exm-rtable tr{display:block;background:var(--card);border:1px solid var(--line);border-radius:var(--r-md);padding:6px 2px;margin:0 0 10px}
.exm-rtable tr:last-child{margin-bottom:0}
.exm-rtable td{display:flex;align-items:center;justify-content:space-between;gap:14px;border:0;padding:7px 12px;word-break:normal}
.exm-rtable td[data-l]::before{content:attr(data-l);color:var(--mute);font-size:12px;font-weight:600;flex:0 0 auto}
.exm-rtable td:first-child{display:block;border-bottom:1px dashed var(--line);padding-bottom:9px;margin-bottom:5px}
.exm-rtable td:first-child::before{display:none}
.exm-rtable td:not([data-l])::before{display:none}
.exm-rtable td.exm-ra{border-top:1px dashed var(--line);margin-top:5px;padding-top:9px}
.exm-acts{display:flex;gap:6px;flex-wrap:nowrap}
}
@media(min-width:641px){
.exm-rtable td{white-space:nowrap}
.exm-rtable td:first-child{white-space:normal}
.exm-rtable td.exm-ra .inline{flex-wrap:nowrap}
}
`;
