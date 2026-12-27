/* ============================================================
   annual-2026.js — 2026 年度照片画册特展（数据驱动 + 原生 <dialog>）
   数据来源：photos/annual-2026.json
   ============================================================ */
(function(){
  var DATA_URL = 'photos/annual-2026.json';
  var dialog = null;
  var viewerState = { list: [], index: 0, seq: 0, cache: {} };
  var els = null;

  function pad2(n){ return n < 10 ? '0' + n : String(n); }

  function ratioOf(photo){
    var w = Number(photo.width) || 0;
    var h = Number(photo.height) || 0;
    return (w > 0 && h > 0) ? (w / h) : 1.5;
  }

  function packRows(photos){
    var rows = [];
    var current = [];
    var sum = 0;
    var TARGET = 3.2;
    var MIN = 2.6;
    photos.forEach(function(photo, i){
      var r = ratioOf(photo);
      if(current.length && sum >= MIN && (sum + r - TARGET) > Math.abs(TARGET - sum)){
        rows.push({ items: current, sum: sum });
        current = [];
        sum = 0;
      }
      current.push({ photo: photo, index: i, ratio: r });
      sum += r;
      if(sum >= TARGET){
        rows.push({ items: current, sum: sum });
        current = [];
        sum = 0;
      }
    });
    if(current.length) rows.push({ items: current, sum: sum, trailing: true });
    return rows;
  }

  function ensureDialog(){
    if(dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'annual-2026-dialog';
    dialog.className = 'a26-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'a26-dialog-heading');

    var bar = document.createElement('div');
    bar.className = 'a26-bar';
    var barLeft = document.createElement('div');
    barLeft.className = 'a26-bar-left';
    var counter = document.createElement('span');
    counter.className = 'a26-counter';
    var heading = document.createElement('h1');
    heading.id = 'a26-dialog-heading';
    heading.className = 'a26-dialog-heading';
    barLeft.append(counter, heading);

    var closeForm = document.createElement('form');
    closeForm.method = 'dialog';
    var closeBtn = document.createElement('button');
    closeBtn.type = 'submit';
    closeBtn.className = 'ui-btn';
    closeBtn.textContent = '关闭';
    closeBtn.setAttribute('autofocus', '');
    closeForm.appendChild(closeBtn);
    bar.append(barLeft, closeForm);

    var stage = document.createElement('div');
    stage.className = 'a26-stage';
    var prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'a26-nav a26-prev';
    prevBtn.setAttribute('aria-label', '上一幅');
    prevBtn.textContent = '←';

    var img = document.createElement('img');
    img.alt = '';

    var nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'a26-nav a26-next';
    nextBtn.setAttribute('aria-label', '下一幅');
    nextBtn.textContent = '→';
    stage.append(prevBtn, img, nextBtn);

    var colophon = document.createElement('div');
    colophon.className = 'a26-colophon';
    var dateEl = document.createElement('span');
    var exifEl = document.createElement('span');
    exifEl.className = 'a26-exif';
    colophon.append(dateEl, exifEl);

    dialog.append(bar, stage, colophon);
    document.body.appendChild(dialog);

    els = { counter: counter, heading: heading, img: img, dateEl: dateEl, exifEl: exifEl, closeBtn: closeBtn };

    prevBtn.addEventListener('click', function(){ showIndex(viewerState.index - 1); });
    nextBtn.addEventListener('click', function(){ showIndex(viewerState.index + 1); });
    stage.addEventListener('click', function(e){ if(e.target === stage) dialog.close(); });

    dialog.addEventListener('keydown', function(e){
      if(e.key === 'ArrowLeft'){ e.preventDefault(); showIndex(viewerState.index - 1); }
      else if(e.key === 'ArrowRight'){ e.preventDefault(); showIndex(viewerState.index + 1); }
    });

    dialog.addEventListener('close', function(){
      dialog.returnValue = '';
    });

    // Progressive fallback for browsers without native closedby="any"
    if(!('closedBy' in HTMLDialogElement.prototype)){
      var pressedOutside = false;
      function isOutside(e){
        var r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      }
      dialog.addEventListener('pointerdown', function(e){ pressedOutside = isOutside(e); });
      dialog.addEventListener('pointerup', function(e){ if(pressedOutside && isOutside(e)) dialog.close(); });
    }

    var touchStartX = null;
    stage.addEventListener('touchstart', function(e){
      if(e.touches.length === 1) touchStartX = e.touches[0].clientX;
    }, { passive: true });
    stage.addEventListener('touchend', function(e){
      if(touchStartX === null) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      if(Math.abs(dx) > 40){ showIndex(dx < 0 ? viewerState.index + 1 : viewerState.index - 1); }
      touchStartX = null;
    }, { passive: true });

    return dialog;
  }

  function preloadAdjacent(idx){
    var list = viewerState.list;
    if(!list.length) return;
    [list[(idx + 1) % list.length], list[(idx - 1 + list.length) % list.length]].forEach(function(item){
      if(item && item.image && !viewerState.cache[item.image]){
        viewerState.cache[item.image] = true;
        var im = new Image();
        im.src = item.image;
      }
    });
  }

  function showIndex(idx){
    var list = viewerState.list;
    if(!list.length || !els) return;
    viewerState.index = (idx + list.length) % list.length;
    var seq = ++viewerState.seq;
    var p = list[viewerState.index];

    els.counter.textContent = pad2(viewerState.index + 1) + ' / ' + pad2(list.length);
    els.heading.textContent = p.title || '2026 年度照片';
    els.dateEl.textContent = p.date || '2026';
    var gear = [p.camera, p.lens, p.spec].filter(Boolean).join(' · ');
    els.exifEl.textContent = gear || '2026 年度收录';

    preloadAdjacent(viewerState.index);

    if(els.img.getAttribute('src') === p.image){
      els.img.classList.remove('is-swapping');
      return;
    }
    els.img.classList.add('is-swapping');
    var proxy = new Image();
    proxy.onload = function(){
      if(seq !== viewerState.seq) return;
      els.img.src = p.image;
      els.img.alt = p.title || '2026 年度照片';
      els.img.classList.remove('is-swapping');
    };
    proxy.onerror = function(){
      if(seq !== viewerState.seq) return;
      els.img.classList.remove('is-swapping');
      els.exifEl.textContent = '图片加载失败';
    };
    proxy.src = p.image;
  }

  function openViewer(list, index){
    var dlg = ensureDialog();
    viewerState.list = list;
    if(!dlg.open) dlg.showModal();
    showIndex(index);
    if(els && els.closeBtn) els.closeBtn.focus({ preventScroll: true });
  }

  function renderInto(host, data){
    var photos = (data && Array.isArray(data.photos)) ? data.photos : [];
    var showWorkLink = host.getAttribute('data-show-work-link') === 'true';

    host.replaceChildren();

    var head = document.createElement('div');
    head.className = 'a26-head';

    var headMain = document.createElement('div');
    headMain.className = 'a26-head-main';
    var h2 = document.createElement('h2');
    h2.id = 'annual-2026-title';
    h2.textContent = (data && data.title) || '2026 年度照片';
    headMain.appendChild(h2);
    if(data && data.note){
      var note = document.createElement('p');
      note.className = 'a26-note';
      note.textContent = data.note;
      headMain.appendChild(note);
    }

    var headMeta = document.createElement('div');
    headMeta.className = 'a26-head-meta';
    var status = document.createElement('span');
    status.className = 'a26-status';
    var dot = document.createElement('span');
    dot.className = 'a26-status-dot';
    dot.setAttribute('aria-hidden', 'true');
    var statusText = document.createElement('span');
    statusText.textContent = '已收录 ' + pad2(photos.length) + ' 幅' + (data && data.status ? ' · ' + data.status : '');
    status.append(dot, statusText);
    headMeta.appendChild(status);

    if(showWorkLink){
      var link = document.createElement('a');
      link.className = 'a26-link';
      link.href = 'work.html#annual-2026';
      link.textContent = '前往作品页 →';
      headMeta.appendChild(link);
    }
    head.append(headMain, headMeta);
    host.appendChild(head);

    if(!photos.length){
      var empty = document.createElement('div');
      empty.className = 'a26-empty';
      empty.textContent = '2026 年度照片正在整理中。';
      host.appendChild(empty);
      return;
    }

    var grid = document.createElement('div');
    grid.className = 'a26-grid';

    var rows = packRows(photos);
    rows.forEach(function(row){
      var rowEl = document.createElement('div');
      rowEl.className = 'a26-row';
      if(row.trailing && row.sum < 2.4){
        rowEl.style.maxWidth = Math.round(row.sum * 310 + (row.items.length - 1) * 16) + 'px';
      }

      row.items.forEach(function(entry){
        var photo = entry.photo;
        var i = entry.index;
        var fig = document.createElement('figure');
        fig.className = 'a26-plate';
        fig.style.flex = entry.ratio.toFixed(4) + ' 1 0%';

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'a26-trigger';
        btn.setAttribute('aria-label', photo.title ? '查看大图：' + photo.title : '查看第 ' + pad2(i + 1) + ' 幅大图');

        var img = document.createElement('img');
        img.src = photo.image;
        img.alt = photo.title || ('2026 年度照片 ' + pad2(i + 1));
        if(photo.width) img.width = photo.width;
        if(photo.height) img.height = photo.height;
        img.decoding = 'async';
        img.loading = i < 3 ? 'eager' : 'lazy';
        btn.appendChild(img);

        btn.addEventListener('click', function(){ openViewer(photos, i); });

        var cap = document.createElement('figcaption');
        cap.className = 'a26-caption';

        var left = document.createElement('span');
        left.className = 'a26-cap-left';
        var num = document.createElement('span');
        num.className = 'a26-num';
        num.textContent = pad2(i + 1);
        left.appendChild(num);
        if(photo.title){
          var title = document.createElement('span');
          title.className = 'a26-title';
          title.textContent = photo.title;
          left.appendChild(title);
        }

        var right = document.createElement('span');
        right.className = 'a26-cap-right';
        right.textContent = photo.date || '2026';

        cap.append(left, right);
        fig.append(btn, cap);
        rowEl.appendChild(fig);
      });

      grid.appendChild(rowEl);
    });

    host.appendChild(grid);
  }

  function init(){
    var hosts = document.querySelectorAll('[data-annual-2026]');
    if(!hosts.length) return;
    fetch(DATA_URL + '?t=' + Date.now())
      .then(function(r){ if(!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function(data){
        hosts.forEach(function(host){ renderInto(host, data); });
      })
      .catch(function(){
        hosts.forEach(function(host){
          host.replaceChildren();
          var err = document.createElement('div');
          err.className = 'a26-empty';
          err.textContent = '年度照片加载失败，请稍后刷新重试。';
          host.appendChild(err);
        });
      });
  }

  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
