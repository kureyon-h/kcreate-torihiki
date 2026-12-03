// 新規お取引登録書 — 入力フォームの部品（お客様ページ・社内画面で共通）。Fields.js を先に読み込むこと
// trForm(container, fields, data, {onChange}) → { get(), set(d), errors(list), focusFirstError() }
(function (root) {
  function h(tag, attrs, kids) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') el.textContent = attrs[k];
      else if (k === 'cls') el.className = attrs[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function toHalf(s) { return String(s).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[ー－―‐]/g, '-'); }

  // 郵便番号 → 住所（zipcloud・JSONP）。失敗しても何もしない
  var zipSeq = 0;
  function zipLookup(zip, cb) {
    var z = toHalf(zip).replace(/\D/g, '');
    if (z.length !== 7) return;
    var name = '__trZip' + (++zipSeq), s = document.createElement('script');
    root[name] = function (r) { try { var a = r && r.results && r.results[0]; if (a) cb(a.address1 + a.address2 + a.address3); } finally { delete root[name]; s.remove(); } };
    s.src = 'https://zipcloud.ibsnet.co.jp/api/search?zipcode=' + z + '&callback=' + name;
    s.onerror = function () { delete root[name]; s.remove(); };
    document.head.appendChild(s);
  }

  // 掲載号の選択肢（今月の前2か月〜先18か月）
  function months() {
    var d = new Date(), out = [];
    for (var i = -2; i <= 18; i++) {
      var x = new Date(d.getFullYear(), d.getMonth() + i, 1);
      var v = x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2);
      out.push([v, x.getFullYear() + '年' + (x.getMonth() + 1) + '月号']);
    }
    return out;
  }

  function trForm(box, fields, data, opts) {
    opts = opts || {};
    var d = JSON.parse(JSON.stringify(data || {}));
    var wraps = {}, errEls = {}, inputs = {}, sums = [], badges = [];
    function reqBadge(f) { var b = h('span', { cls: 'tr-req', text: '必須' }); if (typeof f.req === 'function') { badges.push([f, b]); b.hidden = !f.req(d); } return b; }
    // 初期値: ラジオの「上記住所と同じ」
    fields.forEach(function (f) { if (f.type === 'radio' && d[f.k] === undefined && /同じ$/.test(f.opts[0])) d[f.k] = f.opts[0]; });
    box.innerHTML = '';
    box.classList.add('tr-form');

    function changed(k, v, silent) {
      d[k] = v;
      refresh();
      if (errEls[k] && errEls[k].textContent) { errEls[k].textContent = ''; wraps[k].classList.remove('tr-bad'); }
      if (!silent && opts.onChange) opts.onChange(d, k);
    }
    function refresh() {
      badges.forEach(function (x) { x[1].hidden = !x[0].req(d); });
      sums.forEach(function (el) { el.textContent = trTotalText(d); });
      fields.forEach(function (f) {
        var show = trShown(f, d);
        if (wraps[f.k].hidden === show) { wraps[f.k].hidden = !show; if (show && root.trReveal) root.trReveal(wraps[f.k]); }
      });
    }

    // 金額: 単価（税別）× 回数 → 税別合計・税込合計。合計を直接入れたら（イレギュラー）単価×回数より優先
    function priceBox(f) {
      var k = f.k, ins = {};
      function fmt(v) { return v === '' || v === undefined ? '' : Number(v).toLocaleString('ja-JP'); }
      function num(el) { return trDigits(el.value); }
      function show(p, except) { if (ins[p] !== except) ins[p].value = fmt(d[k + '_' + p] || ''); }
      function set(p, v) { if (v === '' || v === undefined || v === null) delete d[k + '_' + p]; else d[k + '_' + p] = String(v); }
      function after(except) { ['net', 'gross'].forEach(function (p) { show(p, except); }); manualNote.hidden = !d[k + '_manual']; changed(k, d[k + '_net'] || ''); }
      function fromUnit(except) {
        var u = num(ins.unit), c = num(ins.count);
        set('unit', u); set('count', c);
        if (u !== '' && c !== '') { delete d[k + '_manual']; set('net', Number(u) * Number(c)); set('gross', trTaxIn(Number(u) * Number(c))); }
        else if (!d[k + '_manual']) { set('net', ''); set('gross', ''); }
        after(except);
      }
      function inp(p, unit, ph) {
        var el = h('input', { type: 'text', inputmode: 'numeric', cls: 'tr-input', placeholder: ph || '', 'aria-label': f.label + ' ' + unit, 'data-p': p });
        el.value = fmt(d[k + '_' + p] || '');
        el.addEventListener('blur', function () { if (trDigits(el.value) !== '' || el.value === '') el.value = fmt(trDigits(el.value)); });
        ins[p] = el;
        return el;
      }
      inp('unit', '単価（税別）', '例 30,000'); inp('count', '回数', '1'); inp('net', '税別合計'); inp('gross', '税込合計');
      ins.unit.addEventListener('input', function () { fromUnit(ins.unit); });
      ins.count.addEventListener('input', function () { fromUnit(ins.count); });
      ins.net.addEventListener('input', function () { var n = num(ins.net); d[k + '_manual'] = '1'; set('net', n); set('gross', n === '' ? '' : trTaxIn(n)); after(ins.net); });
      ins.gross.addEventListener('input', function () { var g = num(ins.gross); d[k + '_manual'] = '1'; set('gross', g); set('net', g === '' ? '' : trTaxOut(g)); after(ins.gross); });
      var manualNote = h('div', { cls: 'tr-note tr-manual' }, ['合計を直接入力しています（単価×回数の計算は使っていません）　',
        h('button', { type: 'button', cls: 'tr-link', text: '単価×回数で計算し直す', onclick: function () { delete d[k + '_manual']; fromUnit(null); } })]);
      manualNote.hidden = !d[k + '_manual'];
      function cell(lbl, el, unit) { return h('label', { cls: 'tr-pcell' }, [h('span', { cls: 'tr-plbl', text: lbl }), h('span', { cls: 'tr-unit' }, [el, h('span', { text: unit })])]); }
      return h('div', { cls: 'tr-price' }, [
        h('div', { cls: 'tr-prow' }, [cell('単価（税別）', ins.unit, '円'), h('span', { cls: 'tr-pop', text: '×' }), cell('回数', ins.count, '回')]),
        h('div', { cls: 'tr-prow' }, [cell('税別合計', ins.net, '円'), h('span', { cls: 'tr-pop', text: '→' }), cell('税込合計（' + TR_TAX + '%）', ins.gross, '円')]),
        h('div', { cls: 'tr-note', text: '単価と回数を入れると自動で計算します。イレギュラーな場合は合計（税別か税込のどちらか）に直接入力してください。消費税の1円未満は切り捨てです。' }),
        manualNote
      ]);
    }

    fields.forEach(function (f) {
      var id = 'f_' + f.k + '_' + Math.random().toString(36).slice(2, 6);
      var label = h('label', { cls: 'tr-label', for: (f.type === 'radio' || f.type === 'checks' || f.type === 'info' || f.type === 'price' || f.type === 'sum') ? null : id }, [f.label, (f.req === true || typeof f.req === 'function') && f.type !== 'info' && f.type !== 'sum' ? reqBadge(f) : null]);
      var field;
      if (f.type === 'info') field = h('div', { cls: 'tr-info', text: f.text });
      else if (f.type === 'radio' || f.type === 'checks') {
        field = h('div', { cls: 'tr-choices' + (f.type === 'checks' ? ' tr-grid' : ''), role: f.type === 'radio' ? 'radiogroup' : 'group', 'aria-label': f.label });
        f.opts.forEach(function (o) {
          var checked = f.type === 'radio' ? d[f.k] === o : (d[f.k] || []).indexOf(o) >= 0;
          var inp = h('input', { type: f.type === 'radio' ? 'radio' : 'checkbox', name: id, value: o, checked: checked, onchange: function () {
            if (f.type === 'radio') changed(f.k, o);
            else changed(f.k, Array.prototype.slice.call(field.querySelectorAll('input:checked')).map(function (x) { return x.value; }));
          } });
          field.appendChild(h('label', { cls: 'tr-choice' }, [inp, h('span', { text: o })]));
        });
      } else if (f.type === 'price') {
        field = priceBox(f);
      } else if (f.type === 'sum') {
        field = h('div', { cls: 'tr-info tr-sum', 'aria-live': 'polite' });
        sums.push(field);
      } else if (f.type === 'month') {
        field = h('select', { id: id, cls: 'tr-input', onchange: function () { changed(f.k, this.value); } }, [h('option', { value: '', text: '選んでください' })]);
        months().forEach(function (m) { field.appendChild(h('option', { value: m[0], text: m[1], selected: d[f.k] === m[0] })); });
        if (d[f.k] && !field.value) field.appendChild(h('option', { value: d[f.k], text: trIssueLabel(d[f.k]), selected: true }));
      } else if (f.type === 'textarea') {
        field = h('textarea', { id: id, cls: 'tr-input', rows: 3, placeholder: f.ph || '', oninput: function () { changed(f.k, this.value); } });
        field.value = d[f.k] || '';
      } else {
        var t = { email: 'email', tel: 'tel', zip: 'text', day: 'text', yen: 'text' }[f.type] || 'text';
        var im = { email: 'email', tel: 'tel', zip: 'numeric', day: 'numeric', yen: 'numeric' }[f.type] || f.mode || null;
        var ac = { email: 'email', tel: 'tel', zip: 'postal-code' }[f.type] || null;
        if (f.k === 'name') ac = 'organization';
        if (f.k === 'addr') ac = 'street-address';
        field = h('input', { id: id, type: t, cls: 'tr-input' + (f.type === 'day' ? ' tr-short' : ''), inputmode: im, autocomplete: ac, placeholder: f.ph || '', value: d[f.k] || '', oninput: function () { changed(f.k, this.value); } });
        if (f.type === 'zip') {
          field.addEventListener('blur', function () {
            var z = toHalf(field.value).replace(/[^\d]/g, '');
            if (z.length === 7) { field.value = z.slice(0, 3) + '-' + z.slice(3); changed(f.k, field.value); }
            if (f.addr && inputs[f.addr] && !String(inputs[f.addr].value || '').trim()) zipLookup(field.value, function (a) { if (!String(inputs[f.addr].value || '').trim()) { inputs[f.addr].value = a; changed(f.addr, a); inputs[f.addr].focus(); } });
          });
        }
        if (f.type === 'yen') {
          var yin = field; // あとで field は外枠（div）に置き換わるので、入力欄を別に持っておく
          yin.addEventListener('blur', function () { var v = toHalf(yin.value).replace(/[^\d]/g, ''); yin.value = v ? Number(v).toLocaleString('ja-JP') : ''; changed(f.k, v); });
          if (d[f.k]) yin.value = Number(d[f.k]).toLocaleString('ja-JP');
        }
        if (f.type === 'yen' || f.type === 'day') field = h('div', { cls: 'tr-unit' }, [field, h('span', { text: f.type === 'yen' ? '円' : '日' })]);
      }
      inputs[f.k] = field.tagName === 'DIV' && field.querySelector('input') && f.type !== 'radio' && f.type !== 'checks' ? field.querySelector('input') : field;
      errEls[f.k] = h('div', { cls: 'tr-err', 'aria-live': 'polite' });
      var wrap = h('div', { cls: 'tr-field', 'data-k': f.k }, [label, field, f.note ? h('div', { cls: 'tr-note', text: f.note }) : null, errEls[f.k]]);
      wrap.hidden = !trShown(f, d);
      wraps[f.k] = wrap;
      box.appendChild(wrap);
    });

    sums.forEach(function (el) { el.textContent = trTotalText(d); });
    return {
      get: function () { return trClean(fields, d); },
      raw: function () { return d; },
      errors: function (list) {
        Object.keys(errEls).forEach(function (k) { errEls[k].textContent = ''; wraps[k].classList.remove('tr-bad'); });
        (list || []).forEach(function (e) { if (errEls[e.k] && !errEls[e.k].textContent) { errEls[e.k].textContent = e.msg; wraps[e.k].classList.add('tr-bad'); } });
      },
      focusFirstError: function () {
        var w = box.querySelector('.tr-bad');
        if (w) { w.scrollIntoView({ behavior: 'smooth', block: 'center' }); var i = w.querySelector('input,select,textarea'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 350); }
      },
      disable: function (on) { box.querySelectorAll('input,select,textarea').forEach(function (x) { x.disabled = !!on; }); }
    };
  }

  // 確認用の表（[[見出し, 値]]）
  function trTable(rows) {
    var t = h('table', { cls: 'tr-table' });
    rows.forEach(function (r) { if (r[1] === undefined || r[1] === null || r[1] === '') return; t.appendChild(h('tr', {}, [h('th', { text: r[0] }), h('td', { text: String(r[1]) })])); });
    return t;
  }

  root.trForm = trForm;
  root.trTable = trTable;
  root.trH = h;
})(typeof window !== 'undefined' ? window : this);
