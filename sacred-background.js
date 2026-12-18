/* ============================================================
   神圣几何 / sacred geometry homepage background
   ------------------------------------------------------------
   A slow, right-weighted, strictly achromatic kaleidoscope built
   from real geometry:
   Seed of Life petals and Flower of Life circles share the same
   hexagonal lattice as a Metatron-inspired 13-node star web.
   The bloom and the star web breathe into one another, while
   three concentric petal rings turn at different speeds.
   Canvas 2D only; no dependencies, no network requests.
   ============================================================ */
(function(){
  'use strict';

  var canvas = document.getElementById('sacred-bg');
  if(!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if(!ctx){ canvas.hidden = true; return; }

  var TAU = Math.PI * 2;
  var STORAGE_KEY = 'home_sacred_motion';
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var fineQuery = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;

  function clamp(value, min, max){ return value < min ? min : value > max ? max : value; }
  function lerp(a, b, t){ return a + (b - a) * t; }
  function smooth(t){ t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t){
    t = clamp(t, 0, 1);
    return [
      Math.round(lerp(a[0], b[0], t)),
      Math.round(lerp(a[1], b[1], t)),
      Math.round(lerp(a[2], b[2], t))
    ];
  }
  function rgba(c, a){
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')';
  }

  /* Strictly achromatic graphite-and-silver palettes. Every triple has
     R = G = B: the geometry carries no hue at all; the site's paper
     supplies the only warmth. The bloom reads as pale silver, the star
     web deepens to graphite, and at night the same values become soft
     light. No coloured accent, glow or wash remains. */
  var PALETTES = {
    light: {
      washScale: 0.95,
      wash: [[214, 214, 214], [204, 204, 204], [212, 212, 212], [218, 218, 218]],
      fillBloom: [[208, 208, 208], [202, 202, 202], [212, 212, 212], [200, 200, 200]],
      fillStar: [[154, 154, 154], [164, 164, 164], [148, 148, 148], [172, 172, 172]],
      lineInk: [86, 86, 86],
      lineDeep: [58, 58, 58],
      lineMid: [108, 108, 108],
      lineSoft: [76, 76, 76],
      glow: [96, 96, 96],
      glowAlpha: 0.30,
      core: [42, 42, 42],
      lineAlpha: 0.34,
      fillAlpha: 0.29,
      starAlpha: 0.34
    },
    dark: {
      washScale: 0.80,
      wash: [[150, 150, 150], [128, 128, 128], [116, 116, 116], [136, 136, 136]],
      fillBloom: [[188, 188, 188], [178, 178, 178], [196, 196, 196], [168, 168, 168]],
      fillStar: [[140, 140, 140], [154, 154, 154], [130, 130, 130], [148, 148, 148]],
      lineInk: [206, 206, 206],
      lineDeep: [174, 174, 174],
      lineMid: [190, 190, 190],
      lineSoft: [162, 162, 162],
      glow: [230, 230, 230],
      glowAlpha: 0.44,
      core: [246, 246, 246],
      lineAlpha: 0.38,
      fillAlpha: 0.16,
      starAlpha: 0.36
    },
    'eye-care': {
      washScale: 0.92,
      wash: [[212, 212, 212], [202, 202, 202], [210, 210, 210], [216, 216, 216]],
      fillBloom: [[204, 204, 204], [200, 200, 200], [210, 210, 210], [198, 198, 198]],
      fillStar: [[152, 152, 152], [162, 162, 162], [146, 146, 146], [170, 170, 170]],
      lineInk: [88, 88, 88],
      lineDeep: [62, 62, 62],
      lineMid: [110, 110, 110],
      lineSoft: [80, 80, 80],
      glow: [98, 98, 98],
      glowAlpha: 0.30,
      core: [44, 44, 44],
      lineAlpha: 0.35,
      fillAlpha: 0.27,
      starAlpha: 0.33
    }
  };

  var savedPref = null;
  try{ savedPref = localStorage.getItem(STORAGE_KEY); }catch(err){}
  if(savedPref !== 'on' && savedPref !== 'off') savedPref = null;
  var reduceMotion = !!(reduceQuery && reduceQuery.matches);
  var motionOn = savedPref === 'on' ? true : savedPref === 'off' ? false : !reduceMotion;

  var state = {
    w: 0,
    h: 0,
    dpr: 1,
    mobile: false,
    R: 1,
    cx: 0,
    cy: 0,
    t: 8,
    raf: 0,
    last: 0,
    pointerX: 0,
    pointerY: 0,
    targetX: 0,
    targetY: 0
  };
  var unit = 1;
  var motionButton = null;
  var resizeTimer = 0;
  var staticRaf = 0;

  function currentTheme(){
    var value = document.documentElement.getAttribute('data-theme');
    return value === 'dark' || value === 'eye-care' ? value : 'light';
  }

  /* ---------- small drawing primitives ---------- */

  function strokeRing(radius, color, alpha, widthPx){
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = widthPx * unit;
    ctx.stroke();
  }

  function paintWash(x, y, radius, color, alpha){
    var g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(0.38, rgba(color, alpha * 0.58));
    g.addColorStop(0.74, rgba(color, alpha * 0.18));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  /* ---------- layers ---------- */

  function drawWashes(t, P, ga){
    var w = P.wash;
    var pulse = 0.92 + 0.08 * Math.sin(t * 0.22);
    ctx.save();
    paintWash(0.00, 0.00, 1.16, w[0], 0.26 * P.washScale * ga * pulse);
    paintWash(-0.18, -0.30, 0.78, w[1], 0.17 * P.washScale * ga * pulse);
    paintWash(-0.46, 0.24, 0.86, w[2], 0.15 * P.washScale * ga * pulse);
    paintWash(0.26, 0.40, 0.86, w[3], 0.14 * P.washScale * ga * pulse);
    paintWash(0.36, -0.50, 0.66, w[0], 0.13 * P.washScale * ga * pulse);
    paintWash(0.55, 0.05, 0.55, w[2], 0.10 * P.washScale * ga * pulse);
    ctx.restore();
  }

  function petalPath(r0, r1, halfWidth){
    var span = r1 - r0;
    ctx.beginPath();
    ctx.moveTo(r0, 0);
    ctx.bezierCurveTo(r0 + span * 0.28, -halfWidth, r1 - span * 0.30, -halfWidth, r1, 0);
    ctx.bezierCurveTo(r1 - span * 0.30, halfWidth, r0 + span * 0.28, halfWidth, r0, 0);
    ctx.closePath();
  }

  function drawPetalRing(t, P, ga, m, cfg){
    var count = cfg.count;
    for(var k = 0; k < count; k++){
      var angle = cfg.offset + cfg.rot + k * TAU / count;
      var wave = 0.5 + 0.5 * Math.sin(t * cfg.waveSpeed - k * cfg.waveSpan + (cfg.wavePhase || 0));
      var bloom = P.fillBloom[(k + cfg.bloomShift) % P.fillBloom.length];
      var star = P.fillStar[(k + cfg.starShift) % P.fillStar.length];
      var mixT = clamp(cfg.starBias + 0.80 * m + (wave - 0.5) * 0.10, 0, 1);
      var fillColor = mix(bloom, star, mixT);
      var lineColor = mix(P.lineInk, P.lineDeep, clamp(cfg.starBias + 0.82 * m + (k % 2 ? 0.10 : -0.06), 0, 1));
      var fillAlpha = P.fillAlpha * cfg.alphaMul * (0.48 + 0.52 * wave) * (0.82 + 0.18 * (1 - m)) * ga;
      var strokeAlpha = P.lineAlpha * cfg.strokeMul * (0.40 + 0.34 * wave) * ga;

      ctx.save();
      ctx.rotate(angle);
      petalPath(cfg.r0, cfg.r1, cfg.halfWidth);
      ctx.fillStyle = rgba(fillColor, fillAlpha);
      ctx.fill();
      if(strokeAlpha > 0.004){
        ctx.strokeStyle = rgba(lineColor, strokeAlpha);
        ctx.lineWidth = (cfg.linePx || 0.65) * unit;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawCrown(t, P, ga, m){
    /* Outer crown: twelve broad translucent petals, pale silver in
       bloom and deeper graphite in the star state. */
    drawPetalRing(t, P, ga, m, {
      count: 12, offset: 0, rot: t * 0.021,
      r0: 0.59, r1: 0.885, halfWidth: 0.105,
      alphaMul: 1.0, starBias: 0.07, strokeMul: 0.58,
      waveSpeed: 0.42, waveSpan: Math.PI / 2,
      bloomShift: 0, starShift: 0, linePx: 0.68
    });
    /* Interleaved slim petals turn the opposite way; the two rings
       slide through each other like the mirrors of a kaleidoscope. */
    drawPetalRing(t, P, ga, m, {
      count: 12, offset: Math.PI / 12, rot: -t * 0.014 + 0.2,
      r0: 0.69, r1: 0.875, halfWidth: 0.052,
      alphaMul: 0.72, starBias: 0.28, strokeMul: 0.40,
      waveSpeed: 0.34, waveSpan: -Math.PI / 3,
      bloomShift: 1, starShift: 2, linePx: 0.58
    });
    /* Inner lotus ring sits just outside the seed and beneath the
       Flower-of-Life linework. */
    drawPetalRing(t, P, ga, m, {
      count: 12, offset: Math.PI / 12, rot: -t * 0.029,
      r0: 0.225, r1: 0.505, halfWidth: 0.062,
      alphaMul: 0.86, starBias: 0.16, strokeMul: 0.46,
      waveSpeed: 0.50, waveSpan: Math.PI / 2,
      bloomShift: 2, starShift: 1, linePx: 0.60
    });
  }

  /* Nineteen-circle Flower of Life on the same triangular lattice.
     Circle radius = centre spacing = 0.225R; reaches 0.675R. */
  function drawFlower(t, P, ga, m){
    var s = 0.225;
    var sq = Math.sqrt(3);
    var fade = lerp(1, 0.30, smooth(m));
    ctx.save();
    ctx.rotate(t * 0.011);
    for(var q = -2; q <= 2; q++){
      for(var r = -2; r <= 2; r++){
        if((Math.abs(q) + Math.abs(r) + Math.abs(q + r)) / 2 > 2) continue;
        var x = s * (q + r * 0.5);
        var y = s * r * sq * 0.5;
        var d = Math.sqrt(x * x + y * y) / (2 * s);
        var strength = 0.56 + 0.44 * (1 - d);
        var color = mix(P.lineInk, P.lineMid, (q + r + 6) % 3 === 0 ? 0.32 : 0.06);
        ctx.beginPath();
        ctx.arc(x, y, s, 0, TAU);
        ctx.strokeStyle = rgba(color, P.lineAlpha * 0.90 * strength * fade * ga);
        ctx.lineWidth = (1.02 - 0.22 * d) * unit;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  /* Thirteen-node Metatron-inspired lattice: one bindu, six inner
     vertices (r = sqrt(3)*s, 30° + 60°k), six outer vertices
     (r = 3s, 60°k). Every node pair is joined as a faint web; the
     hexagram, inner triangles, spokes and outer-to-inner joins are
     redrawn stronger so the star reads as structure, not noise. */
  function drawStar(t, P, ga, m){
    var s = 0.225;
    var innerR = Math.sqrt(3) * s;
    var outerR = 3 * s;
    var weight = smooth(m);
    var alphaScale = (0.15 + 0.85 * weight) * ga;
    var innerPts = [];
    var outerPts = [];
    for(var k = 0; k < 6; k++){
      var ia = Math.PI / 6 + k * Math.PI / 3;
      var oa = k * Math.PI / 3;
      innerPts.push({ x: Math.cos(ia) * innerR, y: Math.sin(ia) * innerR });
      outerPts.push({ x: Math.cos(oa) * outerR, y: Math.sin(oa) * outerR });
    }
    var nodes = [{ x: 0, y: 0 }].concat(innerPts, outerPts);

    ctx.save();
    ctx.rotate(-t * 0.019);

    /* Full 13-node web (78 chords), deliberately quiet. */
    ctx.beginPath();
    for(var i = 0; i < nodes.length; i++){
      for(var j = i + 1; j < nodes.length; j++){
        ctx.moveTo(nodes[i].x, nodes[i].y);
        ctx.lineTo(nodes[j].x, nodes[j].y);
      }
    }
    ctx.strokeStyle = rgba(mix(P.lineDeep, P.lineSoft, 0.28), P.starAlpha * 0.40 * alphaScale);
    ctx.lineWidth = 0.62 * unit;
    ctx.stroke();

    /* Strong star edges: outer hexagram + hexagon, inner hexagram,
       bindu spokes, and outer-to-inner joins. */
    ctx.beginPath();
    for(var n = 0; n < 6; n++){
      ctx.moveTo(outerPts[n].x, outerPts[n].y);
      ctx.lineTo(outerPts[(n + 2) % 6].x, outerPts[(n + 2) % 6].y);
      ctx.moveTo(outerPts[n].x, outerPts[n].y);
      ctx.lineTo(outerPts[(n + 1) % 6].x, outerPts[(n + 1) % 6].y);
      ctx.moveTo(innerPts[n].x, innerPts[n].y);
      ctx.lineTo(innerPts[(n + 2) % 6].x, innerPts[(n + 2) % 6].y);
      ctx.moveTo(0, 0);
      ctx.lineTo(innerPts[n].x, innerPts[n].y);
      ctx.moveTo(0, 0);
      ctx.lineTo(outerPts[n].x, outerPts[n].y);
      ctx.moveTo(outerPts[n].x, outerPts[n].y);
      ctx.lineTo(innerPts[n].x, innerPts[n].y);
      ctx.moveTo(outerPts[n].x, outerPts[n].y);
      ctx.lineTo(innerPts[(n + 5) % 6].x, innerPts[(n + 5) % 6].y);
    }
    ctx.strokeStyle = rgba(mix(P.lineInk, P.glow, 0.35), P.starAlpha * 0.94 * alphaScale);
    ctx.lineWidth = 0.86 * unit;
    ctx.stroke();

    /* Nodes: tiny pale lights on the six inner and six outer vertices. */
    for(var p = 0; p < 6; p++){
      for(var ring = 0; ring < 2; ring++){
        var pt = ring ? outerPts[p] : innerPts[p];
        var wave = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.44 - p * Math.PI / 3 + ring * 1.4));
        var haloR = ring ? 0.034 : 0.024;
        var dotR = ring ? 0.0070 : 0.0050;
        var nodeColor = ring ? P.glow : mix(P.lineDeep, P.glow, 0.35);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, haloR, 0, TAU);
        ctx.fillStyle = rgba(nodeColor, 0.10 * wave * alphaScale);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, dotR, 0, TAU);
        ctx.fillStyle = rgba(nodeColor, 0.58 * wave * alphaScale);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawCore(t, P, ga, m){
    /* Small six-petal seed, centered on the bindu. */
    drawPetalRing(t, P, ga, m, {
      count: 6, offset: Math.PI / 2, rot: t * 0.026,
      r0: 0.055, r1: 0.238, halfWidth: 0.060,
      alphaMul: 1.16, starBias: 0.08, strokeMul: 1.08,
      waveSpeed: 0.58, waveSpan: Math.PI / 2,
      bloomShift: 0, starShift: 2, linePx: 0.72
    });

    /* Delicate inner orbit and twelve small satellites. */
    ctx.save();
    ctx.rotate(-t * 0.012);
    ctx.beginPath();
    ctx.arc(0, 0, 0.292, 0, TAU);
    ctx.setLineDash([1.2 * unit, 5.2 * unit]);
    ctx.strokeStyle = rgba(P.lineInk, P.lineAlpha * 0.46 * ga);
    ctx.lineWidth = 0.72 * unit;
    ctx.stroke();
    ctx.setLineDash([]);
    for(var k = 0; k < 12; k++){
      var a = k * TAU / 12;
      var wave = 0.5 + 0.5 * Math.sin(t * 0.50 - k * Math.PI / 3);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 0.335, Math.sin(a) * 0.335, 0.0052, 0, TAU);
      ctx.fillStyle = rgba(mix(P.lineInk, P.lineDeep, 0.35), (0.22 + 0.24 * wave) * ga);
      ctx.fill();
    }
    ctx.restore();

    /* Bindu: a graphite point with a soft halo by day; a pale pearl
       light by night. Never a coloured glow. */
    var glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.105);
    glow.addColorStop(0, rgba(P.glow, P.glowAlpha * ga));
    glow.addColorStop(0.32, rgba(P.glow, P.glowAlpha * 0.38 * ga));
    glow.addColorStop(1, rgba(P.glow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 0.105, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 0.013, 0, TAU);
    ctx.fillStyle = rgba(P.core, 0.78 * ga);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, 0.041, 0, TAU);
    ctx.strokeStyle = rgba(P.core, 0.38 * ga);
    ctx.lineWidth = 0.75 * unit;
    ctx.stroke();
  }

  function drawOuterBand(t, P, ga){
    /* Fine concentric orbits. */
    ctx.save();
    ctx.rotate(t * 0.008);
    strokeRing(0.906, mix(P.lineInk, P.lineDeep, 0.32), P.lineAlpha * 0.64 * ga, 0.78);
    ctx.beginPath();
    ctx.arc(0, 0, 0.946, 0, TAU);
    ctx.setLineDash([1.25 * unit, 7.2 * unit]);
    ctx.lineDashOffset = (-t * 2.0) * unit;
    ctx.strokeStyle = rgba(P.lineInk, P.lineAlpha * 0.48 * ga);
    ctx.lineWidth = 0.72 * unit;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    /* Segmented outer rim: twelve arcs with breathing gaps. */
    ctx.save();
    ctx.rotate(-t * 0.012);
    for(var k = 0; k < 12; k++){
      var start = k * TAU / 12 + 0.10;
      var end = (k + 1) * TAU / 12 - 0.10;
      ctx.beginPath();
      ctx.arc(0, 0, 0.986, start, end);
      ctx.strokeStyle = rgba(mix(P.lineInk, P.lineDeep, 0.25), P.lineAlpha * 0.58 * ga);
      ctx.lineWidth = 0.95 * unit;
      ctx.stroke();
    }
    ctx.restore();

    /* Astrolabe ticks: 48 hairlines, every fourth one longer. */
    ctx.save();
    ctx.rotate(-t * 0.017);
    for(var i = 0; i < 48; i++){
      var a = i * TAU / 48;
      var major = i % 4 === 0;
      var wave = 0.50 + 0.50 * (0.5 + 0.5 * Math.sin(t * 0.33 - i * TAU / 8));
      var r0 = 0.910;
      var r1 = major ? 0.939 : 0.925;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.strokeStyle = rgba(major ? P.lineInk : mix(P.lineDeep, P.lineInk, 0.25), P.lineAlpha * (0.30 + 0.22 * wave) * ga);
      ctx.lineWidth = (major ? 0.86 : 0.62) * unit;
      ctx.stroke();
    }
    ctx.restore();

    /* Twelve beads on the outer orbit. */
    ctx.save();
    ctx.rotate(t * 0.020);
    for(var b = 0; b < 12; b++){
      var ba = b * TAU / 12;
      var bx = Math.cos(ba) * 0.964;
      var by = Math.sin(ba) * 0.964;
      var bw = 0.48 + 0.52 * (0.5 + 0.5 * Math.sin(t * 0.39 - b * Math.PI / 3));
      var beadColor = b % 2 === 0 ? P.glow : mix(P.lineDeep, P.glow, 0.48);
      ctx.beginPath();
      ctx.arc(bx, by, 0.021, 0, TAU);
      ctx.fillStyle = rgba(beadColor, 0.085 * bw * ga);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(bx, by, 0.0062, 0, TAU);
      ctx.fillStyle = rgba(beadColor, 0.62 * bw * ga);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- frame ---------- */

  function drawFrame(t){
    var w = state.w;
    var h = state.h;
    if(!w || !h) return;
    var dpr = state.dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var P = PALETTES[currentTheme()] || PALETTES.light;
    var scrollY = window.scrollY || window.pageYOffset || 0;
    var scrollProgress = smooth(Math.min(1, Math.max(0, scrollY / (h * 0.92))));
    var scrollFade = 1 - 0.55 * scrollProgress;
    var ga = (state.mobile ? 0.86 : 1) * scrollFade;

    /* 46s breath: bloom (m=0) -> star web (m=1) -> bloom. */
    var m = 0.5 - 0.5 * Math.cos(t * TAU / 46);
    var breath = 1 + 0.014 * Math.sin(t * TAU / 23);
    if(motionOn){
      state.pointerX += (state.targetX - state.pointerX) * 0.07;
      state.pointerY += (state.targetY - state.pointerY) * 0.07;
    }
    var px = motionOn ? state.pointerX : 0;
    var py = motionOn ? state.pointerY : 0;

    unit = 1 / (state.R * breath);
    ctx.save();
    ctx.translate(state.cx + px * state.R * 0.014, state.cy + py * state.R * 0.010);
    ctx.rotate(px * 0.012);
    ctx.scale(state.R * breath, state.R * breath);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.save();
    drawWashes(t, P, ga);
    ctx.restore();

    ctx.save();
    drawCrown(t, P, ga, m);
    ctx.restore();

    ctx.save();
    drawFlower(t, P, ga, m);
    ctx.restore();

    ctx.save();
    drawStar(t, P, ga, m);
    ctx.restore();

    ctx.save();
    drawCore(t, P, ga, m);
    ctx.restore();

    ctx.save();
    drawOuterBand(t, P, ga);
    ctx.restore();

    ctx.restore();
  }

  /* ---------- sizing ---------- */

  function layout(){
    var w = window.innerWidth || document.documentElement.clientWidth || 0;
    var h = window.innerHeight || document.documentElement.clientHeight || 0;
    if(!w || !h) return;
    var mobile = w < 640;
    var rawDpr = window.devicePixelRatio || 1;
    var dpr = Math.min(rawDpr, mobile ? 1.5 : 1.75);
    state.w = w;
    state.h = h;
    state.dpr = dpr;
    state.mobile = mobile;
    /* Right-weighted composition: the centre sits at ~73.5vw on
       desktop and the medallion runs off the right edge. On phones
       it retreats to the upper-right, where the hero is quietest. */
    state.R = mobile ? Math.min(w * 0.68, h * 0.40) : Math.min(w * 0.54, h * 0.80);
    state.cx = mobile ? w * 0.84 : w * 0.735;
    state.cy = mobile ? h * 0.27 : h * 0.425;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }

  /* ---------- loop & state ---------- */

  function tick(now){
    state.raf = 0;
    if(!motionOn || document.hidden) return;
    if(!state.last) state.last = now;
    var elapsed = now - state.last;
    if(elapsed >= 28){
      state.t += Math.min(elapsed, 100) / 1000;
      state.last = now;
      drawFrame(state.t);
    }
    state.raf = requestAnimationFrame(tick);
  }

  function startLoop(){
    if(state.raf || !motionOn || document.hidden) return;
    state.last = 0;
    state.raf = requestAnimationFrame(tick);
  }

  function stopLoop(){
    if(state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
    state.last = 0;
  }

  function requestStaticDraw(){
    if(motionOn || staticRaf) return;
    staticRaf = requestAnimationFrame(function(){
      staticRaf = 0;
      drawFrame(state.t);
    });
  }

  function pauseIcon(){
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
  }
  function playIcon(){
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5l10.5 6.5L8 18.5z"/></svg>';
  }

  function syncMotionButton(){
    if(!motionButton) return;
    var label = motionOn ? '暂停背景动效' : '播放背景动效';
    motionButton.innerHTML = motionOn ? pauseIcon() : playIcon();
    motionButton.setAttribute('aria-label', label);
    motionButton.title = label + ' · 神圣几何背景';
    motionButton.setAttribute('data-state', motionOn ? 'playing' : 'paused');
    canvas.setAttribute('data-motion', motionOn ? 'on' : 'off');
  }

  function setMotion(on, persist){
    motionOn = !!on;
    if(persist){
      savedPref = motionOn ? 'on' : 'off';
      try{ localStorage.setItem(STORAGE_KEY, savedPref); }catch(err){}
    }
    if(!motionOn){
      stopLoop();
      state.pointerX = 0;
      state.pointerY = 0;
      state.targetX = 0;
      state.targetY = 0;
    }
    syncMotionButton();
    if(motionOn){
      startLoop();
    } else {
      drawFrame(state.t);
    }
  }

  function setupMotionButton(){
    var panel = document.getElementById('theme-side');
    if(!panel) return;
    panel.setAttribute('aria-label', '显示主题与背景动效');
    var separator = document.createElement('div');
    separator.className = 'line';
    separator.setAttribute('aria-hidden', 'true');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-btn sacred-motion-btn';
    panel.appendChild(separator);
    panel.appendChild(btn);
    motionButton = btn;
    btn.addEventListener('click', function(event){
      /* The button swaps its own icon, which detaches the original click
         target. Stop the bubble so the theme popover's outside-click
         handler does not mistake that detached icon for an outside click. */
      event.stopPropagation();
      setMotion(!motionOn, true);
    });
    syncMotionButton();
  }

  /* ---------- events ---------- */

  window.addEventListener('resize', function(){
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function(){
      layout();
      drawFrame(state.t);
    }, 110);
  }, { passive: true });

  window.addEventListener('scroll', function(){
    if(!motionOn) requestStaticDraw();
  }, { passive: true });

  document.addEventListener('visibilitychange', function(){
    if(document.hidden){
      stopLoop();
    } else if(motionOn){
      state.last = 0;
      startLoop();
    }
  });

  if(reduceQuery && reduceQuery.addEventListener){
    reduceQuery.addEventListener('change', function(event){
      if(savedPref) return;
      reduceMotion = event.matches;
      setMotion(!reduceMotion, false);
    });
  }

  if(window.MutationObserver){
    new MutationObserver(function(){
      if(!motionOn) drawFrame(state.t);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  }

  window.addEventListener('pointermove', function(event){
    if(!motionOn) return;
    if(fineQuery && !fineQuery.matches) return;
    if(event.pointerType && event.pointerType !== 'mouse') return;
    var w = state.w || 1;
    var h = state.h || 1;
    state.targetX = clamp((event.clientX / w) * 2 - 1, -1, 1);
    state.targetY = clamp((event.clientY / h) * 2 - 1, -1, 1);
  }, { passive: true });

  document.addEventListener('pointerleave', function(){
    state.targetX = 0;
    state.targetY = 0;
  }, { passive: true });

  window.__sacredBackground = {
    pause: function(){ setMotion(false, true); },
    play: function(){ setMotion(true, true); },
    toggle: function(){ setMotion(!motionOn, true); },
    isPlaying: function(){ return motionOn; },
    redraw: function(){ drawFrame(state.t); }
  };

  /* ---------- boot ---------- */

  layout();
  setupMotionButton();
  syncMotionButton();
  drawFrame(state.t);
  if(motionOn) startLoop();
})();
