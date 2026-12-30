/* ============================================================
   platform-modules.js — Platform 档案模块注册表
   每个模块：{ key, title, init(el, album) }
   档案在 albums.json 中声明 "modules": ["gacha", ...] 即启用
   ============================================================ */
(function(){
  var NS = window.PLATFORM_MODULES = {};

  function esc(s){
    var d = document.createElement('div');
    d.textContent = String(s == null ? '' : s);
    return d.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function storeKey(prefix, albumId){ return prefix + '_' + albumId; }
  function load(key, fallback){
    try{
      var v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    }catch(err){ return fallback; }
  }
  function save(key, val){ try{ localStorage.setItem(key, JSON.stringify(val)); }catch(err){} }
  function today(){
    var d = new Date();
    var m = String(d.getMonth() + 1); var day = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (day.length < 2 ? '0' + day : day);
  }
  function downloadJSON(filename, data){
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 300);
  }
  function injectCSS(css){
    var el = document.createElement('style');
    el.textContent = css;
    document.head.appendChild(el);
  }

  var MODULE_CSS = '' +
  '.pm-block{ margin-top:58px; }' +
  '.pm-block-head{ display:flex; align-items:baseline; gap:14px; padding-bottom:16px; }' +
  '.pm-block-head .pm-num{ font-family:var(--font-mono); font-size:0.72rem; color:var(--av-accent, var(--accent-red)); letter-spacing:0.1em; }' +
  '.pm-block-head h2{ font-family:var(--font-display); font-weight:500; font-size:1.4rem; }' +
  '.pm-body{ position:relative; padding-top:24px; border-top:1px solid var(--paper-2); }' +
  '.pm-tools{ display:flex; gap:10px; flex-wrap:wrap; margin-top:20px; }' +
  '.pm-btn{ padding:8px 16px; background:var(--white); border:1px solid var(--fog); border-radius:var(--r-sm, 4px); ' +
    'font-family:var(--font-mono); font-size:0.68rem; letter-spacing:0.06em; color:var(--ink); cursor:pointer; transition:border-color 0.2s ease, color 0.2s ease; }' +
  '.pm-btn:hover{ border-color:var(--av-accent, var(--accent-red)); color:var(--av-accent, var(--accent-red)); }' +
  '.pm-input, .pm-select{ padding:8px 10px; border:1px solid var(--fog); border-radius:var(--r-sm, 4px); background:var(--white); ' +
    'font-family:var(--font-body); font-size:0.85rem; color:var(--ink); outline:none; transition:border-color 0.2s ease; }' +
  '.pm-input:focus, .pm-select:focus{ border-color:var(--av-accent, var(--accent-red)); }' +
  '.pm-label{ display:block; font-family:var(--font-mono); font-size:0.62rem; letter-spacing:0.08em; color:var(--steel); margin-bottom:6px; }' +
  '.pm-hint{ font-family:var(--font-mono); font-size:0.66rem; color:var(--steel); margin-top:10px; }' +

  /* ---- 抽卡统计 ---- */
  '.gacha-stats{ display:flex; gap:14px; flex-wrap:wrap; }' +
  '.gacha-stat{ flex:1; min-width:110px; padding:16px 18px; background:var(--white); border:1px solid var(--paper-2); border-radius:var(--r-sm, 4px); }' +
  '.gacha-stat .gs-num{ font-family:var(--font-display); font-weight:500; font-size:1.7rem; line-height:1.1; }' +
  '.gacha-stat .gs-label{ display:block; margin-top:6px; font-family:var(--font-mono); font-size:0.62rem; letter-spacing:0.1em; color:var(--steel); text-transform:uppercase; }' +
  '.gacha-stat.six .gs-num{ color:var(--av-accent, var(--accent-red)); }' +
  '.gacha-pity{ margin-top:22px; }' +
  '.gacha-pity .gp-head{ display:flex; justify-content:space-between; align-items:baseline; font-family:var(--font-mono); font-size:0.7rem; color:var(--steel); letter-spacing:0.05em; margin-bottom:10px; }' +
  '.gacha-pity .gp-bar{ height:4px; border-radius:var(--r-sm, 4px); background:var(--paper-2); overflow:hidden; }' +
  '.gacha-pity .gp-fill{ height:100%; border-radius:var(--r-sm, 4px); background:var(--av-accent, var(--accent-gold)); transition:width 0.4s ease; }' +
  '.gacha-pity.warm .gp-fill{ background:var(--accent-red); }' +
  '.gacha-form{ margin-top:26px; padding:20px 22px; background:var(--white); border:1px solid var(--paper-2); border-radius:var(--r-sm, 4px); }' +
  '.gacha-form .gf-row{ display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end; }' +
  '.gacha-form .gf-field{ display:flex; flex-direction:column; gap:6px; }' +
  '.gacha-form .gf-date{ width:130px; } .gacha-form .gf-pool{ width:170px; } .gacha-form .gf-pulls{ width:90px; } .gacha-form .gf-rarity{ width:110px; } .gacha-form .gf-char{ width:150px; }' +
  '.gacha-list{ margin-top:26px; }' +
  '.gacha-row{ position:relative; display:grid; grid-template-columns:96px 1fr auto auto auto 22px; gap:14px; align-items:baseline; padding:13px 0; }' +
  '.gacha-row::after{ content:\'\'; position:absolute; left:0; right:0; bottom:0; height:1px; background:var(--paper-2); }' +
  '.gacha-row .gr-date{ font-family:var(--font-mono); font-size:0.68rem; color:var(--steel); }' +
  '.gacha-row .gr-pool{ font-size:0.9rem; color:var(--charcoal); }' +
  '.gacha-row .gr-pulls{ font-family:var(--font-mono); font-size:0.72rem; color:var(--steel); }' +
  '.gacha-row .gr-rarity{ font-family:var(--font-mono); font-size:0.62rem; padding:3px 9px; border-radius:4px; background:var(--paper-2); color:var(--steel); letter-spacing:0.06em; }' +
  '.gacha-row .gr-rarity.six{ background:var(--accent-red); color:#faf9f6; }' +
  '.gacha-row .gr-rarity.five{ background:var(--accent-gold); color:#1c1c1b; }' +
  '.gacha-row .gr-char{ font-size:0.85rem; color:var(--ink); }' +
  '.gacha-row .gr-del{ background:none; border:none; cursor:pointer; color:var(--steel); font-family:var(--font-mono); font-size:0.8rem; padding:0; transition:color 0.2s ease; }' +
  '.gacha-row .gr-del:hover{ color:var(--accent-red); }' +

  /* ---- 游戏箱 ---- */
  '.gb-tabs{ display:flex; gap:8px; margin-bottom:20px; }' +
  '.gb-tabs button{ padding:6px 14px; background:var(--white); border:1px solid var(--fog); border-radius:var(--r-sm, 4px); ' +
    'font-family:var(--font-mono); font-size:0.66rem; letter-spacing:0.06em; color:var(--steel); cursor:pointer; transition:border-color 0.2s ease, color 0.2s ease; }' +
  '.gb-tabs button.on{ border-color:var(--av-accent, var(--accent-red)); color:var(--av-accent, var(--accent-red)); }' +
  '.gb-form{ padding:20px 22px; background:var(--white); border:1px solid var(--paper-2); border-radius:var(--r-sm, 4px); }' +
  '.gb-form .gf-row{ display:flex; gap:12px; flex-wrap:wrap; align-items:flex-end; }' +
  '.gb-form .gf-field{ display:flex; flex-direction:column; gap:6px; }' +
  '.gb-form .gb-name{ width:170px; } .gb-form .gb-plat{ width:110px; } .gb-form .gb-status{ width:110px; } .gb-form .gb-rating{ width:80px; } .gb-form .gb-note{ width:220px; }' +
  '.gb-grid{ display:grid; grid-template-columns:repeat(auto-fill, minmax(240px,1fr)); gap:14px; margin-top:24px; }' +
  '.gb-card{ position:relative; padding:18px 20px; background:var(--white); border:1px solid var(--paper-2); border-radius:var(--r-sm, 4px); transition:border-color 0.2s ease, transform 0.2s ease; }' +
  '.gb-card:hover{ border-color:var(--fog); transform:translateY(-2px); }' +
  '.gb-card .gb-top{ display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }' +
  '.gb-card .gb-name{ font-family:var(--font-display); font-weight:500; font-size:1.15rem; line-height:1.2; }' +
  '.gb-card .gb-stars{ display:inline-flex; gap:1px; flex-shrink:0; }' +
  '.gb-card .gb-star{ color:var(--fog); display:inline-flex; }' +
  '.gb-card .gb-star.on{ color:var(--accent-gold); }' +
  '.gb-card .gb-meta{ display:flex; gap:8px; margin-top:10px; flex-wrap:wrap; }' +
  '.gb-chip{ font-family:var(--font-mono); font-size:0.62rem; letter-spacing:0.05em; padding:3px 9px; border-radius:4px; background:var(--paper-2); color:var(--steel); }' +
  '.gb-chip.st-play{ background:var(--accent-gold); color:#1c1c1b; }' +
  '.gb-chip.st-done{ background:var(--accent-cobalt); color:#faf9f6; }' +
  '.gb-chip.st-wish{ background:var(--accent-red); color:#faf9f6; }' +
  '.gb-card .gb-note{ margin-top:10px; font-size:0.82rem; color:var(--steel); line-height:1.6; }' +
  '.gb-card .gb-actions{ display:flex; gap:14px; margin-top:14px; }' +
  '.gb-card .gb-edit, .gb-card .gb-del{ background:none; border:none; padding:0; cursor:pointer; ' +
    'font-family:var(--font-mono); font-size:0.68rem; color:var(--steel); transition:color 0.2s ease; }' +
  '.gb-card .gb-edit:hover{ color:var(--av-accent, var(--accent-red)); }' +
  '.gb-card .gb-del:hover{ color:var(--accent-red); }' +
  '.pm-empty{ font-family:var(--font-mono); font-size:0.78rem; color:var(--steel); padding:26px 0; }' +

  /* ---- 角色箱 ---- */
  '.ch-tools{ display:flex; gap:8px; flex-wrap:wrap; margin-bottom:20px; }' +
  '.ch-tools button{ padding:6px 14px; background:var(--white); border:1px solid var(--fog); border-radius:var(--r-sm, 4px); font-family:var(--font-mono); font-size:0.66rem; letter-spacing:0.06em; color:var(--steel); cursor:pointer; transition:border-color 0.2s ease, color 0.2s ease; }' +
  '.ch-tools button.on{ border-color:var(--av-accent, var(--accent-red)); color:var(--av-accent, var(--accent-red)); }' +
  '.ch-grid{ display:grid; grid-template-columns:repeat(auto-fill, minmax(160px,1fr)); gap:14px; }' +
  '.ch-card{ display:flex; flex-direction:column; background:var(--white); border:1px solid var(--paper-2); border-radius:var(--r-sm, 4px); overflow:hidden; padding:0; cursor:pointer; text-align:left; transition:transform 0.2s ease, border-color 0.2s ease; }' +
  '.ch-card:hover{ transform:translateY(-2px); border-color:var(--fog); }' +
  '.ch-img{ position:relative; display:flex; align-items:center; justify-content:center; aspect-ratio:1/1; background:var(--paper-2); overflow:hidden; }' +
  '.ch-img img{ width:100%; height:100%; object-fit:cover; }' +
  '.ch-img-empty{ font-family:var(--font-display); font-size:2.2rem; color:var(--steel); }' +
  '.ch-info{ display:flex; flex-direction:column; gap:8px; padding:12px 14px 14px; }' +
  '.ch-name{ font-family:var(--font-display); font-weight:500; font-size:1.02rem; color:var(--ink); line-height:1.15; }' +
  '.ch-name i{ display:block; font-family:var(--font-body); font-style:normal; font-weight:400; font-size:0.7rem; color:var(--steel); letter-spacing:0.02em; margin-top:3px; }' +
  '.ch-stars{ font-size:0.62rem; letter-spacing:1px; color:var(--fog); }' +
  '.ch-star.on{ color:var(--accent-gold); }' +
  '.ch-chips{ display:flex; gap:6px; flex-wrap:wrap; }' +
  '.ch-aff{ font-family:var(--font-mono); font-size:0.6rem; letter-spacing:0.05em; color:#faf9f6; padding:2px 8px; border-radius:4px; }' +
  '.ch-chip{ font-family:var(--font-mono); font-size:0.6rem; letter-spacing:0.05em; color:var(--steel); padding:2px 8px; border-radius:4px; background:var(--paper-2); }' +
  '.ch-overlay{ position:fixed; inset:0; z-index:600; background:rgba(28,28,27,0.92); display:flex; align-items:center; justify-content:center; padding:24px; }' +
  '.ch-ov-card{ position:relative; display:flex; flex-direction:row; max-width:760px; width:100%; max-height:88vh; background:var(--white); border:1px solid var(--fog); border-radius:var(--r-sm, 4px); overflow:auto; }' +
  '.ch-ov-img{ width:46%; max-width:360px; object-fit:cover; flex-shrink:0; }' +
  '.ch-ov-body{ padding:30px 28px; display:flex; flex-direction:column; gap:12px; min-width:0; }' +
  '.ch-ov-close{ position:absolute; top:14px; right:14px; z-index:1; font-family:var(--font-mono); font-size:0.72rem; color:var(--ink); background:var(--white); border:1px solid var(--fog); padding:7px 14px; border-radius:var(--r-sm, 4px); cursor:pointer; }' +
  '.ch-ov-name{ font-family:var(--font-display); font-weight:500; font-size:1.6rem; color:var(--ink); line-height:1.1; }' +
  '.ch-ov-name i{ display:block; font-style:normal; font-weight:400; font-size:0.78rem; color:var(--steel); margin-top:4px; }' +
  '.ch-ov-stars{ font-size:0.8rem; letter-spacing:2px; color:var(--fog); }' +
  '.ch-ov-stars .ch-star.on{ color:var(--accent-gold); }' +
  '.ch-ov-meta{ display:flex; gap:8px; flex-wrap:wrap; }' +
  '.ch-ov-desc{ font-size:0.92rem; line-height:1.7; color:var(--charcoal); }' +
  '.ch-ov-quote{ padding:14px 16px; border-left:2px solid var(--av-accent, var(--accent-red)); background:var(--paper); font-family:var(--font-display); font-style:italic; font-size:0.95rem; color:var(--charcoal); }' +
  '@media (max-width:640px){ .ch-ov-card{ flex-direction:column; } .ch-ov-img{ width:100%; max-width:none; aspect-ratio:16/10; } }' +

  /* ---- 观鸟名录（birding） ---- */
  '.bd-bar{ display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; margin-bottom:22px; }' +
  '.bd-filters{ display:flex; gap:8px; flex-wrap:wrap; }' +
  '.bd-filters button{ padding:6px 13px; background:var(--white); border:1px solid var(--fog); border-radius:var(--r-sm, 4px); font-family:var(--font-mono); font-size:0.68rem; letter-spacing:0.05em; color:var(--steel); cursor:pointer; transition:border-color 0.2s ease, color 0.2s ease; }' +
  '.bd-filters button:hover{ color:var(--ink); border-color:var(--charcoal); }' +
  '.bd-filters button.on{ border-color:var(--av-accent, var(--accent-red)); color:var(--av-accent, var(--accent-red)); }' +
  '.bd-summary{ font-family:var(--font-mono); font-size:0.7rem; letter-spacing:0.05em; color:var(--steel); }' +
  '.bd-grid{ display:grid; grid-template-columns:repeat(auto-fill, minmax(280px, 1fr)); gap:20px; }' +
  '.bd-card{ display:flex; flex-direction:column; padding:0; text-align:left; background:var(--white); border:1px solid var(--paper-2); border-radius:var(--r-sm, 4px); overflow:hidden; cursor:pointer; transition:border-color 0.2s ease, transform 0.2s ease; }' +
  '.bd-card:hover{ border-color:var(--fog); transform:translateY(-2px); }' +
  '.bd-thumb{ position:relative; width:100%; aspect-ratio:4/3; background:var(--paper-2); overflow:hidden; }' +
  '.bd-thumb img{ width:100%; height:100%; object-fit:cover; transition:transform 0.45s cubic-bezier(0.22, 1, 0.36, 1); }' +
  '.bd-card:hover .bd-thumb img{ transform:scale(1.025); }' +
  '.bd-thumb-empty{ width:100%; height:100%; display:flex; align-items:center; justify-content:center; font-family:var(--font-display); font-size:2rem; color:var(--steel); }' +
  '.bd-body{ display:flex; flex-direction:column; flex:1; gap:10px; padding:16px 18px 18px; }' +
  '.bd-names{ display:flex; flex-direction:column; gap:3px; }' +
  '.bd-cn{ font-family:var(--font-display); font-weight:500; font-size:1.2rem; line-height:1.2; color:var(--ink); transition:color 0.2s ease; }' +
  '.bd-card:hover .bd-cn{ color:var(--av-accent, var(--accent-red)); }' +
  '.bd-en{ font-size:0.78rem; color:var(--steel); line-height:1.35; }' +
  '.bd-latin{ font-family:var(--font-display); font-style:italic; font-size:0.78rem; color:var(--steel); line-height:1.35; }' +
  '.bd-tax{ display:flex; gap:6px; flex-wrap:wrap; }' +
  '.bd-chip{ font-family:var(--font-mono); font-size:0.62rem; letter-spacing:0.05em; color:var(--steel); background:var(--paper-2); padding:3px 8px; border-radius:var(--r-sm, 4px); }' +
  '.bd-note{ font-size:0.86rem; line-height:1.65; color:var(--charcoal); }' +
  '.bd-foot{ margin-top:auto; padding-top:10px; border-top:1px solid var(--paper-2); display:flex; justify-content:space-between; align-items:baseline; gap:10px; font-family:var(--font-mono); font-size:0.68rem; color:var(--steel); letter-spacing:0.04em; }' +

  /* 观鸟详情原生 <dialog> */
  'dialog.bd-dialog{ position:fixed; inset:0; width:100%; height:100%; max-width:none; max-height:none; margin:0; padding:0; border:0; background:var(--paper); color:var(--ink); }' +
  'dialog.bd-dialog:modal{ overscroll-behavior:contain; }' +
  'dialog.bd-dialog::backdrop{ background:rgba(16,16,15,0.82); overflow:hidden; overscroll-behavior:contain; }' +
  'dialog.bd-dialog[open]{ display:grid; grid-template-rows:auto 1fr; }' +
  '.bd-d-bar{ display:flex; align-items:center; justify-content:space-between; gap:16px; padding:14px 28px; border-bottom:1px solid var(--paper-2); }' +
  '.bd-d-bar-left{ display:flex; align-items:baseline; gap:12px; min-width:0; }' +
  '.bd-d-counter{ font-family:var(--font-mono); font-size:0.72rem; letter-spacing:0.08em; color:var(--steel); flex-shrink:0; }' +
  '.bd-d-title{ font-family:var(--font-display); font-weight:500; font-size:1.08rem; color:var(--ink); margin:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }' +
  '.bd-d-actions{ display:flex; align-items:center; gap:8px; }' +
  '.bd-d-btn{ min-height:36px; padding:0 14px; background:var(--white); color:var(--ink); border:1px solid var(--fog); border-radius:var(--r-sm, 4px); font-family:var(--font-mono); font-size:0.72rem; letter-spacing:0.05em; cursor:pointer; transition:border-color 0.2s ease, color 0.2s ease; }' +
  '.bd-d-btn:hover{ border-color:var(--accent-red); color:var(--accent-red); }' +
  '.bd-d-content{ overflow:auto; display:grid; grid-template-columns:minmax(0, 1.35fr) minmax(260px, 0.85fr); gap:32px; align-items:center; max-width:1180px; width:100%; margin:0 auto; padding:28px 32px 40px; }' +
  '.bd-d-media{ display:flex; align-items:center; justify-content:center; background:var(--paper-2); }' +
  '.bd-d-media img{ max-width:100%; max-height:calc(100dvh - 150px); width:auto; height:auto; object-fit:contain; }' +
  '.bd-d-info{ display:flex; flex-direction:column; gap:14px; min-width:0; }' +
  '.bd-d-cn{ font-family:var(--font-display); font-weight:500; font-size:1.8rem; line-height:1.15; color:var(--ink); }' +
  '.bd-d-sub{ display:flex; flex-direction:column; gap:4px; }' +
  '.bd-d-meta{ display:grid; grid-template-columns:auto 1fr; gap:8px 16px; padding:14px 0; border-top:1px solid var(--paper-2); border-bottom:1px solid var(--paper-2); font-family:var(--font-mono); font-size:0.74rem; }' +
  '.bd-d-meta dt{ color:var(--steel); }' +
  '.bd-d-meta dd{ color:var(--ink); margin:0; }' +
  '.bd-d-note{ font-size:0.95rem; line-height:1.8; color:var(--charcoal); white-space:pre-line; }' +
  '@media (max-width:820px){ .bd-d-bar{ padding:12px 16px; } .bd-d-content{ grid-template-columns:1fr; gap:20px; padding:18px 16px 32px; align-items:start; } .bd-d-media img{ max-height:54dvh; } }';

  injectCSS(MODULE_CSS);

  /* ============================================================
     抽卡统计模块
     ============================================================ */
  NS.gacha = {
    key: 'gacha',
    title: '抽卡统计',
    init: function(el, album){
      var key = storeKey('platform_gacha', album.id);
      var fallback = { settings: { pity: 70 }, records: [] };
      var state = null;
      try{
        var v = localStorage.getItem(key);
        if(v){ state = JSON.parse(v); }
      }catch(err){}
      if(state){ build(); }
      else{
        fetch('platform-data/gacha_' + album.id + '.json', { cache: 'no-store' })
          .then(function(r){ return r.ok ? r.json() : null; })
          .catch(function(){ return null; })
          .then(function(data){
            state = (data && data.records) ? data : fallback;
            build();
          });
      }

      function build(){

      function pityCount(){
        var count = 0;
        for(var i = state.records.length - 1; i >= 0; i--){
          var r = state.records[i];
          if(r.rarity === 'six') break;
          count += (parseInt(r.pulls, 10) || 1);
        }
        return count;
      }
      function saveState(){ save(key, state); }

      function render(){
        var recs = state.records;
        var total = 0, six = 0, five = 0;
        recs.forEach(function(r){
          var n = parseInt(r.pulls, 10) || 1;
          total += n;
          if(r.rarity === 'six') six++;
          else if(r.rarity === 'five') five++;
        });
        var rate = total ? (six / total * 100) : 0;
        var pc = pityCount();
        var pity = parseInt(state.settings.pity, 10) || 70;
        var left = Math.max(0, pity - pc);
        var pct = Math.min(100, pc / pity * 100);
        var warm = pc >= pity - 10 && pc > 0;

        var rows = recs.slice().reverse().map(function(r, i){
          var idx = recs.length - 1 - i;
          return '<div class="gacha-row">' +
            '<span class="gr-date">' + esc(r.date || '') + '</span>' +
            '<span class="gr-pool">' + esc(r.pool || '') + '</span>' +
            '<span class="gr-pulls">+' + (esc(String(r.pulls)) || '1') + '</span>' +
            '<span class="gr-rarity ' + esc(r.rarity || 'none') + '">' +
              (r.rarity === 'six' ? '六星' : r.rarity === 'five' ? '五星' : '未出') + '</span>' +
            '<span class="gr-char">' + esc(r.char || '') + '</span>' +
            '<button class="gr-del" type="button" title="删除" data-i="' + idx + '">×</button>' +
            '</div>';
        }).join('');

        el.innerHTML =
          '<div class="gacha-stats">' +
            '<div class="gacha-stat"><span class="gs-num">' + total + '</span><span class="gs-label">总抽数</span></div>' +
            '<div class="gacha-stat six"><span class="gs-num">' + six + '</span><span class="gs-label">六星</span></div>' +
            '<div class="gacha-stat"><span class="gs-num">' + rate.toFixed(1) + '%</span><span class="gs-label">出金率</span></div>' +
            '<div class="gacha-stat"><span class="gs-num">' + pc + '</span><span class="gs-label">当前保底计数</span></div>' +
          '</div>' +
          '<div class="gacha-pity' + (warm ? ' warm' : '') + '">' +
            '<div class="gp-head"><span>距上次六星已 ' + pc + ' 抽</span><span>距保底还剩 ' + left + ' 抽</span></div>' +
            '<div class="gp-bar"><div class="gp-fill" style="width:' + pct + '%"></div></div>' +
          '</div>' +
          '<div class="gacha-form">' +
            '<div class="gf-row">' +
              '<div class="gf-field"><label class="pm-label">日期</label><input class="pm-input gf-date" id="gf-date" type="date" value="' + today() + '"></div>' +
              '<div class="gf-field"><label class="pm-label">卡池</label><input class="pm-input gf-pool" id="gf-pool" type="text" placeholder="如：朔日手记"></div>' +
              '<div class="gf-field"><label class="pm-label">抽数</label><input class="pm-input gf-pulls" id="gf-pulls" type="number" min="1" max="999" value="1"></div>' +
              '<div class="gf-field"><label class="pm-label">结果</label><select class="pm-select gf-rarity" id="gf-rarity">' +
                '<option value="none">未出</option><option value="five">五星</option><option value="six">六星</option></select></div>' +
              '<div class="gf-field"><label class="pm-label">获得</label><input class="pm-input gf-char" id="gf-char" type="text" placeholder="角色名（可选）"></div>' +
              '<div class="gf-field"><button class="pm-btn" id="gf-add" type="button">＋ 记录</button></div>' +
            '</div>' +
          '</div>' +
          '<div class="gacha-list">' + (rows || '<div class="pm-empty">还没有抽卡记录</div>') + '</div>' +
          '<div class="pm-tools">' +
            '<button class="pm-btn" id="gx-export" type="button">导出 JSON</button>' +
            '<button class="pm-btn" id="gx-import" type="button">导入 JSON</button>' +
            '<input type="file" id="gx-file" accept="application/json" style="display:none">' +
            '<button class="pm-btn" id="gx-clear" type="button">清空记录</button>' +
            '<span class="pm-hint">数据仅保存在本机浏览器</span>' +
          '</div>';

        var addBtn = document.getElementById('gf-add');
        if(addBtn){
          addBtn.addEventListener('click', function(){
            var date = document.getElementById('gf-date').value || today();
            var pool = document.getElementById('gf-pool').value.trim();
            var pulls = Math.max(1, parseInt(document.getElementById('gf-pulls').value, 10) || 1);
            var rarity = document.getElementById('gf-rarity').value;
            var char = document.getElementById('gf-char').value.trim();
            if(!pool) pool = '未命名卡池';
            state.records.push({ date: date, pool: pool, pulls: pulls, rarity: rarity, char: char });
            saveState();
            render();
          });
        }
        el.querySelectorAll('.gr-del').forEach(function(btn){
          btn.addEventListener('click', function(){
            state.records.splice(parseInt(btn.getAttribute('data-i'), 10), 1);
            saveState();
            render();
          });
        });
        var ex = document.getElementById('gx-export');
        if(ex){
          ex.addEventListener('click', function(){ downloadJSON('gacha-' + album.id + '.json', state); });
        }
        var im = document.getElementById('gx-import');
        var fileEl = document.getElementById('gx-file');
        if(im && fileEl){
          im.addEventListener('click', function(){ fileEl.click(); });
          fileEl.addEventListener('change', function(){
            var f = fileEl.files && fileEl.files[0];
            if(!f) return;
            var reader = new FileReader();
            reader.onload = function(){
              try{
                var data = JSON.parse(reader.result);
                if(!data || !data.records) throw new Error('bad');
                if(!data.settings) data.settings = { pity: 70 };
                state = data;
                saveState();
                render();
              }catch(err){ alert('导入失败：不是有效的抽卡数据文件'); }
            };
            reader.readAsText(f);
            fileEl.value = '';
          });
        }
        var cl = document.getElementById('gx-clear');
        if(cl){
          cl.addEventListener('click', function(){
            if(confirm('确定清空全部抽卡记录？')){
              state.records = [];
              saveState();
              render();
            }
          });
        }
      }
        render();
      }
    }
  };

  /* ============================================================
     游戏箱模块
     ============================================================ */
  NS.gamebox = {
    key: 'gamebox',
    title: '游戏箱',
    init: function(el, album){
      var key = storeKey('platform_gamebox', album.id);
      var games = null;
      var filter = 'all';
      var editing = -1;
      try{
        var v = localStorage.getItem(key);
        if(v){ games = JSON.parse(v); }
      }catch(err){}
      if(games){ build(); }
      else{
        fetch('platform-data/gamebox_' + album.id + '.json', { cache: 'no-store' })
          .then(function(r){ return r.ok ? r.json() : null; })
          .catch(function(){ return null; })
          .then(function(data){
            games = Array.isArray(data) ? data : [];
            build();
          });
      }

      function build(){

      function saveGames(){ save(key, games); }

      var STATUS = {
        play: '在玩', done: '通关', sealed: '封存', wish: '想玩'
      };
      var STAR_SVG = '<svg viewBox="0 0 24 24" style="width:12px;height:12px;fill:currentColor;stroke:none"><path d="M12 2l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 18l-6.3 3.4 1.5-7.1L1.8 9.4 9 8.6z"/></svg>';

      function starHTML(rating){
        var n = Math.max(0, Math.min(5, Math.round(parseFloat(rating) || 0)));
        var out = '';
        for(var i = 0; i < 5; i++){
          out += '<span class="gb-star' + (i < n ? ' on' : ' off') + '">' + STAR_SVG + '</span>';
        }
        return out;
      }

      function render(){
        var list = games.filter(function(g){ return filter === 'all' || g.status === filter; });
        var tabs = [['all', '全部']].concat(Object.keys(STATUS).map(function(k){ return [k, STATUS[k]]; }))
          .map(function(t){
            return '<button type="button" data-f="' + t[0] + '"' + (filter === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>';
          }).join('');

        var cards = list.map(function(g, i){
          var gi = games.indexOf(g);
          return '<div class="gb-card">' +
            '<div class="gb-top"><span class="gb-name">' + esc(g.name) + '</span>' +
            (g.rating ? '<span class="gb-stars">' + starHTML(g.rating) + '</span>' : '') + '</div>' +
            '<div class="gb-meta">' +
              (g.platform ? '<span class="gb-chip">' + esc(g.platform) + '</span>' : '') +
              '<span class="gb-chip st-' + esc(g.status || 'play') + '">' + (STATUS[g.status] || '在玩') + '</span>' +
            '</div>' +
            (g.note ? '<div class="gb-note">' + esc(g.note) + '</div>' : '') +
            '<div class="gb-actions">' +
              '<button class="gb-edit" type="button" data-i="' + gi + '">编辑</button>' +
              '<button class="gb-del" type="button" data-i="' + gi + '">删除</button>' +
            '</div></div>';
        }).join('');

        var editingHtml = '';
        if(editing >= 0 && games[editing]){
          var eg = games[editing];
          editingHtml = '<div class="gb-form" style="margin-top:20px;">' +
            '<div class="gf-row">' +
              '<div class="gf-field"><label class="pm-label">名称</label><input class="pm-input gb-name" id="eb-name" value="' + esc(eg.name) + '"></div>' +
              '<div class="gf-field"><label class="pm-label">平台</label><input class="pm-input gb-plat" id="eb-plat" value="' + esc(eg.platform || '') + '"></div>' +
              '<div class="gf-field"><label class="pm-label">状态</label><select class="pm-select gb-status" id="eb-status">' +
                Object.keys(STATUS).map(function(k){
                  return '<option value="' + k + '"' + (eg.status === k ? ' selected' : '') + '>' + STATUS[k] + '</option>';
                }).join('') + '</select></div>' +
              '<div class="gf-field"><label class="pm-label">评分</label><select class="pm-select gb-rating" id="eb-rating">' +
                ['', '1', '2', '3', '4', '5'].map(function(v){
                  return '<option value="' + v + '"' + (String(eg.rating) === v ? ' selected' : '') + '>' +
                    (v ? new Array(Number(v) + 1).join('★') : '未评分') + '</option>';
                }).join('') + '</select>' +
              '<div class="gf-field"><label class="pm-label">备注</label><input class="pm-input gb-note" id="eb-note" value="' + esc(eg.note || '') + '"></div>' +
              '<div class="gf-field"><button class="pm-btn" id="eb-save" type="button">保存</button></div>' +
              '<div class="gf-field"><button class="pm-btn" id="eb-cancel" type="button">取消</button></div>' +
            '</div></div>';
        }

        el.innerHTML =
          '<div class="gb-tabs">' + tabs + '</div>' +
          '<div class="gb-form">' +
            '<div class="gf-row">' +
              '<div class="gf-field"><label class="pm-label">名称</label><input class="pm-input gb-name" id="nb-name" type="text" placeholder="游戏名"></div>' +
              '<div class="gf-field"><label class="pm-label">平台</label><input class="pm-input gb-plat" id="nb-plat" type="text" placeholder="PC / PS5"></div>' +
              '<div class="gf-field"><label class="pm-label">状态</label><select class="pm-select gb-status" id="nb-status">' +
                Object.keys(STATUS).map(function(k){ return '<option value="' + k + '">' + STATUS[k] + '</option>'; }).join('') + '</select></div>' +
              '<div class="gf-field"><label class="pm-label">评分</label><select class="pm-select gb-rating" id="nb-rating">' +
                '<option value="">未评分</option><option value="1">★</option><option value="2">★★</option><option value="3">★★★</option><option value="4">★★★★</option><option value="5">★★★★★</option>' +
                '</select></div>' +
              '<div class="gf-field"><label class="pm-label">备注</label><input class="pm-input gb-note" id="nb-note" type="text" placeholder="可选"></div>' +
              '<div class="gf-field"><button class="pm-btn" id="nb-add" type="button">＋ 添加</button></div>' +
            '</div>' +
          '</div>' +
          editingHtml +
          '<div class="gb-grid">' + (cards || '<div class="pm-empty">这个箱子里还没有游戏</div>') + '</div>' +
          '<div class="pm-tools">' +
            '<button class="pm-btn" id="gb-export" type="button">导出 JSON</button>' +
            '<button class="pm-btn" id="gb-import" type="button">导入 JSON</button>' +
            '<input type="file" id="gb-file" accept="application/json" style="display:none">' +
            '<span class="pm-hint">数据仅保存在本机浏览器</span>' +
          '</div>';

        el.querySelectorAll('.gb-tabs button').forEach(function(b){
          b.addEventListener('click', function(){ filter = b.getAttribute('data-f'); render(); });
        });
        var addBtn = document.getElementById('nb-add');
        if(addBtn){
          addBtn.addEventListener('click', function(){
            var name = document.getElementById('nb-name').value.trim();
            if(!name) return;
            games.push({
              name: name,
              platform: document.getElementById('nb-plat').value.trim(),
              status: document.getElementById('nb-status').value,
              rating: document.getElementById('nb-rating').value.trim(),
              note: document.getElementById('nb-note').value.trim()
            });
            saveGames();
            render();
          });
        }
        var saveBtn = document.getElementById('eb-save');
        if(saveBtn){
          saveBtn.addEventListener('click', function(){
            var g = games[editing];
            if(!g) return;
            g.name = document.getElementById('eb-name').value.trim() || g.name;
            g.platform = document.getElementById('eb-plat').value.trim();
            g.status = document.getElementById('eb-status').value;
            g.rating = document.getElementById('eb-rating').value.trim();
            g.note = document.getElementById('eb-note').value.trim();
            saveGames();
            editing = -1;
            render();
          });
        }
        var cancelBtn = document.getElementById('eb-cancel');
        if(cancelBtn){
          cancelBtn.addEventListener('click', function(){ editing = -1; render(); });
        }
        el.querySelectorAll('.gb-edit').forEach(function(b){
          b.addEventListener('click', function(){ editing = parseInt(b.getAttribute('data-i'), 10); render(); });
        });
        el.querySelectorAll('.gb-del').forEach(function(b){
          b.addEventListener('click', function(){
            var gi = parseInt(b.getAttribute('data-i'), 10);
            if(confirm('删除「' + games[gi].name + '」？')){
              games.splice(gi, 1);
              if(editing === gi) editing = -1;
              saveGames();
              render();
            }
          });
        });
        var ex = document.getElementById('gb-export');
        if(ex){
          ex.addEventListener('click', function(){ downloadJSON('gamebox-' + album.id + '.json', games); });
        }
        var im = document.getElementById('gb-import');
        var fileEl = document.getElementById('gb-file');
        if(im && fileEl){
          im.addEventListener('click', function(){ fileEl.click(); });
          fileEl.addEventListener('change', function(){
            var f = fileEl.files && fileEl.files[0];
            if(!f) return;
            var reader = new FileReader();
            reader.onload = function(){
              try{
                var data = JSON.parse(reader.result);
                if(!Array.isArray(data)) throw new Error('bad');
                games = data;
                saveGames();
                render();
              }catch(err){ alert('导入失败：不是有效的游戏箱数据文件'); }
            };
            reader.readAsText(f);
            fileEl.value = '';
          });
        }
      }
        render();
      }
    }
  };

  /* ============================================================
     角色箱模块（characters）
     ============================================================ */
  NS.characters = {
    key: 'characters',
    title: '角色',
    init: function(el, album){
      var key = storeKey('platform_characters', album.id);
      var AFF_COLOR = { '兽':'#c25a50', '岩':'#8a7f6a', '木':'#7fa06a', '星':'#6a7fa0', '灵':'#a06a9c', '智':'#5f8ab8' };
      var list = null;
      var filterAff = 'all';

      try{
        var v = localStorage.getItem(key);
        if(v){ list = JSON.parse(v); }
      }catch(err){}

      function stars(n){
        var n2 = Math.max(0, Math.min(6, parseInt(n, 10) || 0));
        var out = '';
        for(var i = 0; i < 6; i++){ out += '<span class="ch-star' + (i < n2 ? ' on' : '') + '">★</span>'; }
        return out;
      }

      function render(){
        var rows = list.filter(function(c){ return filterAff === 'all' || c.afflatus === filterAff; });
        var affs = [];
        list.forEach(function(c){ if(c.afflatus && affs.indexOf(c.afflatus) === -1) affs.push(c.afflatus); });
        var tabs = ['<button type="button" data-a="all"' + (filterAff === 'all' ? ' class="on"' : '') + '>全部</button>']
          .concat(affs.map(function(a){ return '<button type="button" data-a="' + esc(a) + '"' + (filterAff === a ? ' class="on"' : '') + '>' + esc(a) + '</button>'; })).join('');

        el.innerHTML =
          '<div class="ch-tools">' + tabs + '</div>' +
          '<div class="ch-grid">' +
            (rows.length ? rows.map(function(c){
              var badge = c.afflatus ? '<span class="ch-aff" style="background:' + (AFF_COLOR[c.afflatus] || '#888') + '">' + esc(c.afflatus) + '</span>' : '';
              return '<button type="button" class="ch-card" data-name="' + esc(c.name) + '">' +
                '<span class="ch-img">' + (c.portrait ? '<img src="' + esc(c.portrait) + '" alt="' + esc(c.name) + '" loading="lazy">' : '<span class="ch-img-empty">' + esc((c.name || '?').slice(0,1)) + '</span>') + '</span>' +
                '<span class="ch-info">' +
                  '<span class="ch-name">' + esc(c.name) + (c.nameEn ? '<i>' + esc(c.nameEn) + '</i>' : '') + '</span>' +
                  '<span class="ch-stars">' + stars(c.rarity) + '</span>' +
                  '<span class="ch-chips">' + badge + (c.damage ? '<span class="ch-chip">' + esc(c.damage) + '</span>' : '') + (c.role ? '<span class="ch-chip">' + esc(c.role) + '</span>' : '') + '</span>' +
                '</span></button>';
            }).join('') : '<div class="pm-empty">还没有角色数据</div>') +
          '</div>';

        el.querySelectorAll('.ch-tools button').forEach(function(b){
          b.addEventListener('click', function(){ filterAff = b.getAttribute('data-a'); render(); });
        });
        el.querySelectorAll('.ch-card').forEach(function(card){
          card.addEventListener('click', function(){
            var n = card.getAttribute('data-name');
            var ch = null;
            for(var i = 0; i < list.length; i++){ if(list[i].name === n){ ch = list[i]; break; } }
            if(ch) openChar(ch);
          });
        });
      }

      function openChar(c){
        var ov = document.createElement('div');
        ov.className = 'ch-overlay';
        ov.innerHTML =
          '<div class="ch-ov-card">' +
            '<button class="ch-ov-close" type="button">关闭</button>' +
            (c.portrait ? '<img class="ch-ov-img" src="' + esc(c.portrait) + '" alt="' + esc(c.name) + '">' : '') +
            '<div class="ch-ov-body">' +
              '<div class="ch-ov-name">' + esc(c.name) + (c.nameEn ? '<i>' + esc(c.nameEn) + '</i>' : '') + '</div>' +
              '<div class="ch-ov-stars">' + stars(c.rarity) + '</div>' +
              '<div class="ch-ov-meta">' +
                (c.afflatus ? '<span class="ch-aff" style="background:' + (AFF_COLOR[c.afflatus] || '#888') + '">' + esc(c.afflatus) + '</span>' : '') +
                (c.damage ? '<span class="ch-chip">' + esc(c.damage) + '</span>' : '') +
                (c.role ? '<span class="ch-chip">' + esc(c.role) + '</span>' : '') +
                (c.faction ? '<span class="ch-chip">' + esc(c.faction) + '</span>' : '') +
              '</div>' +
              (c.desc ? '<p class="ch-ov-desc">' + esc(c.desc) + '</p>' : '') +
              (c.quote ? '<blockquote class="ch-ov-quote">' + esc(c.quote) + '</blockquote>' : '') +
            '</div>' +
          '</div>';
        document.body.appendChild(ov);
        document.body.style.overflow = 'hidden';
        function closeChar(){ ov.remove(); document.body.style.overflow = ''; document.removeEventListener('keydown', onKey); }
        function onKey(e){ if(e.key === 'Escape'){ closeChar(); } }
        ov.querySelector('.ch-ov-close').addEventListener('click', closeChar);
        ov.addEventListener('click', function(e){ if(e.target === ov) closeChar(); });
        document.addEventListener('keydown', onKey);
      }

      function build(){ render(); }

      if(list){ build(); }
      else{
        fetch('platform-data/characters_' + album.id + '.json', { cache: 'no-store' })
          .then(function(r){ return r.ok ? r.json() : null; })
          .catch(function(){ return null; })
          .then(function(data){
            list = (data && data.characters) ? data.characters : [];
            build();
          });
      }
    }
  };

  /* ============================================================
     观鸟名录模块（birding）
     数据来源：platform-data/birding_<albumId>.json
     ============================================================ */
  NS.birding = {
    key: 'birding',
    title: '观鸟名录',
    init: function(el, album){
      var records = [];
      var activeFamily = 'all';
      var dialog = null;
      var viewList = [];
      var viewIndex = 0;
      var dEls = null;

      function pad2(n){ return n < 10 ? '0' + n : String(n); }

      function uniqueSpeciesCount(arr){
        var set = {};
        var count = 0;
        arr.forEach(function(r){
          var k = (r.latin || r.name || '').trim().toLowerCase();
          if(k && !set[k]){ set[k] = true; count++; }
        });
        return count;
      }

      function ensureDialog(){
        if(dialog) return dialog;
        dialog = document.createElement('dialog');
        dialog.className = 'bd-dialog';
        dialog.setAttribute('closedby', 'any');
        dialog.setAttribute('aria-labelledby', 'bd-dialog-title');

        var bar = document.createElement('div');
        bar.className = 'bd-d-bar';
        var barLeft = document.createElement('div');
        barLeft.className = 'bd-d-bar-left';
        var counter = document.createElement('span');
        counter.className = 'bd-d-counter';
        var title = document.createElement('h1');
        title.id = 'bd-dialog-title';
        title.className = 'bd-d-title';
        barLeft.append(counter, title);

        var actions = document.createElement('div');
        actions.className = 'bd-d-actions';
        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'bd-d-btn';
        prevBtn.setAttribute('aria-label', '上一条');
        prevBtn.textContent = '←';
        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'bd-d-btn';
        nextBtn.setAttribute('aria-label', '下一条');
        nextBtn.textContent = '→';
        var closeForm = document.createElement('form');
        closeForm.method = 'dialog';
        var closeBtn = document.createElement('button');
        closeBtn.type = 'submit';
        closeBtn.className = 'bd-d-btn';
        closeBtn.textContent = '关闭';
        closeBtn.setAttribute('autofocus', '');
        closeForm.appendChild(closeBtn);
        actions.append(prevBtn, nextBtn, closeForm);
        bar.append(barLeft, actions);

        var content = document.createElement('div');
        content.className = 'bd-d-content';
        var media = document.createElement('div');
        media.className = 'bd-d-media';
        var img = document.createElement('img');
        img.alt = '';
        media.appendChild(img);

        var info = document.createElement('div');
        info.className = 'bd-d-info';
        var cn = document.createElement('div');
        cn.className = 'bd-d-cn';
        var sub = document.createElement('div');
        sub.className = 'bd-d-sub';
        var en = document.createElement('span');
        en.className = 'bd-en';
        var latin = document.createElement('span');
        latin.className = 'bd-latin';
        sub.append(en, latin);
        var tax = document.createElement('div');
        tax.className = 'bd-tax';
        var meta = document.createElement('dl');
        meta.className = 'bd-d-meta';
        var note = document.createElement('p');
        note.className = 'bd-d-note';
        info.append(cn, sub, tax, meta, note);

        content.append(media, info);
        dialog.append(bar, content);
        document.body.appendChild(dialog);

        dEls = { counter: counter, title: title, img: img, media: media, cn: cn, en: en, latin: latin, tax: tax, meta: meta, note: note, closeBtn: closeBtn };

        prevBtn.addEventListener('click', function(){ showDetail(viewIndex - 1); });
        nextBtn.addEventListener('click', function(){ showDetail(viewIndex + 1); });
        dialog.addEventListener('keydown', function(e){
          if(e.key === 'ArrowLeft'){ e.preventDefault(); showDetail(viewIndex - 1); }
          else if(e.key === 'ArrowRight'){ e.preventDefault(); showDetail(viewIndex + 1); }
        });
        dialog.addEventListener('close', function(){ dialog.returnValue = ''; });

        if(!('closedBy' in HTMLDialogElement.prototype)){
          var pressedOutside = false;
          function outside(e){
            var r = dialog.getBoundingClientRect();
            return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
          }
          dialog.addEventListener('pointerdown', function(e){ pressedOutside = outside(e); });
          dialog.addEventListener('pointerup', function(e){ if(pressedOutside && outside(e)) dialog.close(); });
        }
        return dialog;
      }

      function showDetail(idx){
        if(!viewList.length || !dEls) return;
        viewIndex = (idx + viewList.length) % viewList.length;
        var b = viewList[viewIndex];
        dEls.counter.textContent = pad2(viewIndex + 1) + ' / ' + pad2(viewList.length);
        dEls.title.textContent = b.name || '观鸟记录';
        dEls.cn.textContent = b.name || '未命名物种';
        dEls.en.textContent = b.nameEn || '';
        dEls.en.style.display = b.nameEn ? '' : 'none';
        dEls.latin.textContent = b.latin || '';
        dEls.latin.style.display = b.latin ? '' : 'none';

        if(b.photo){
          dEls.img.src = b.photo;
          dEls.img.alt = b.name || '鸟类照片';
          dEls.media.style.display = '';
        } else {
          dEls.media.style.display = 'none';
        }

        dEls.tax.replaceChildren();
        [b.order, b.family].filter(Boolean).forEach(function(t){
          var chip = document.createElement('span');
          chip.className = 'bd-chip';
          chip.textContent = t;
          dEls.tax.appendChild(chip);
        });

        dEls.meta.replaceChildren();
        [
          ['观察日期', b.date || '—'],
          ['观察地点', b.location || '—']
        ].forEach(function(pair){
          var dt = document.createElement('dt');
          dt.textContent = pair[0];
          var dd = document.createElement('dd');
          dd.textContent = pair[1];
          dEls.meta.append(dt, dd);
        });

        dEls.note.textContent = b.note || '';
        dEls.note.style.display = b.note ? '' : 'none';
      }

      function openDetail(list, idx){
        var dlg = ensureDialog();
        viewList = list;
        if(!dlg.open) dlg.showModal();
        showDetail(idx);
        if(dEls && dEls.closeBtn) dEls.closeBtn.focus({ preventScroll: true });
      }

      function render(){
        el.replaceChildren();
        if(!records.length){
          var empty = document.createElement('div');
          empty.className = 'pm-empty';
          empty.textContent = '还没有观鸟记录，可在 platform-data/birding_' + album.id + '.json 中添加。';
          el.appendChild(empty);
          return;
        }

        var families = [];
        records.forEach(function(r){
          if(r.family && families.indexOf(r.family) === -1) families.push(r.family);
        });

        var filtered = records.filter(function(r){
          return activeFamily === 'all' || r.family === activeFamily;
        });

        var bar = document.createElement('div');
        bar.className = 'bd-bar';
        var filters = document.createElement('div');
        filters.className = 'bd-filters';

        [{ key: 'all', label: '全部' }].concat(families.map(function(f){ return { key: f, label: f }; })).forEach(function(tab){
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = tab.label;
          if(activeFamily === tab.key) btn.classList.add('on');
          btn.addEventListener('click', function(){ activeFamily = tab.key; render(); });
          filters.appendChild(btn);
        });

        var summary = document.createElement('span');
        summary.className = 'bd-summary';
        summary.textContent = '共 ' + records.length + ' 条观察 · ' + uniqueSpeciesCount(records) + ' 种';
        bar.append(filters, summary);
        el.appendChild(bar);

        var grid = document.createElement('div');
        grid.className = 'bd-grid';

        filtered.forEach(function(b, idx){
          var card = document.createElement('button');
          card.type = 'button';
          card.className = 'bd-card';
          card.setAttribute('aria-label', '查看观鸟记录：' + (b.name || '未命名'));

          var thumb = document.createElement('span');
          thumb.className = 'bd-thumb';
          if(b.photo){
            var img = document.createElement('img');
            img.src = b.photo;
            img.alt = b.name || '观鸟照片';
            img.loading = 'lazy';
            img.decoding = 'async';
            thumb.appendChild(img);
          } else {
            var ph = document.createElement('span');
            ph.className = 'bd-thumb-empty';
            ph.textContent = (b.name || '鸟').slice(0, 1);
            thumb.appendChild(ph);
          }

          var body = document.createElement('span');
          body.className = 'bd-body';

          var names = document.createElement('span');
          names.className = 'bd-names';
          var cn = document.createElement('span');
          cn.className = 'bd-cn';
          cn.textContent = b.name || '待补充物种名';
          names.appendChild(cn);
          if(b.nameEn){
            var en = document.createElement('span');
            en.className = 'bd-en';
            en.textContent = b.nameEn;
            names.appendChild(en);
          }
          if(b.latin){
            var latin = document.createElement('span');
            latin.className = 'bd-latin';
            latin.textContent = b.latin;
            names.appendChild(latin);
          }
          body.appendChild(names);

          if(b.order || b.family){
            var tax = document.createElement('span');
            tax.className = 'bd-tax';
            [b.order, b.family].filter(Boolean).forEach(function(t){
              var chip = document.createElement('span');
              chip.className = 'bd-chip';
              chip.textContent = t;
              tax.appendChild(chip);
            });
            body.appendChild(tax);
          }

          if(b.note){
            var note = document.createElement('span');
            note.className = 'bd-note';
            note.textContent = b.note;
            body.appendChild(note);
          }

          var foot = document.createElement('span');
          foot.className = 'bd-foot';
          var dSpan = document.createElement('span');
          dSpan.textContent = b.date || '';
          var lSpan = document.createElement('span');
          lSpan.textContent = b.location || '';
          foot.append(dSpan, lSpan);
          body.appendChild(foot);

          card.append(thumb, body);
          card.addEventListener('click', function(){ openDetail(filtered, idx); });
          grid.appendChild(card);
        });

        el.appendChild(grid);
      }

      el.innerHTML = '<div class="pm-empty">观鸟名录加载中…</div>';
      fetch('platform-data/birding_' + album.id + '.json?t=' + Date.now(), { cache: 'no-store' })
        .then(function(r){ return r.ok ? r.json() : null; })
        .catch(function(){ return null; })
        .then(function(data){
          records = (data && Array.isArray(data.records)) ? data.records : [];
          render();
        });
    }
  };
})();
