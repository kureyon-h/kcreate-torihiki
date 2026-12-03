// 新規お取引登録書 — 項目の定義と入力チェック（GAS・お客様ページ・社内画面で共通。ここだけを直す）
// build.js が gas-staff/Fields.gs・gas-staff/FieldsJs.html・gas-public/Fields.gs・docs/fields.js にコピーする
var TR_EDITIONS = ['一宮・稲沢版', '江南・大口・扶桑版', '岩倉・北名古屋版', '清須・あま版', '海部・津島版', '西区・北区版'];

// お客様欄（紙の太枠内）。when: 表示する条件（data を受け取る）。req: 必須（関数なら条件付き）
var TR_CLIENT_FIELDS = [
  { k: 'kubun', label: '企業区分', type: 'radio', opts: ['法人', '個人', '行政'], req: true },
  { k: 'hojin_no', label: '法人番号（13桁）', type: 'text', mode: 'numeric', ph: '1234567890123', when: function (d) { return d.kubun === '法人'; }, note: 'わかる場合のみ' },
  { k: 'name', label: '得意先名（貴社名）', type: 'text', req: true, ph: '株式会社〇〇' },
  { k: 'shop', label: '店名', type: 'text', ph: '〇〇店（ある場合）' },
  { k: 'rep_kana', label: '代表者名（フリガナ）', type: 'text', req: true, ph: 'ヤマダ タロウ', kana: true },
  { k: 'rep', label: '代表者名', type: 'text', req: true, ph: '山田 太郎' },
  { k: 'business', label: '業務内容', type: 'text', req: true, ph: '飲食業（カフェ）' },
  { k: 'zip', label: '郵便番号', type: 'zip', req: true, ph: '493-0005', addr: 'addr' },
  { k: 'addr', label: '住所', type: 'text', req: true, ph: '愛知県一宮市〇〇町1-2-3' },
  { k: 'tel', label: '電話番号', type: 'tel', req: true, ph: '0586-00-0000' },
  { k: 'fax', label: 'FAX番号', type: 'tel', ph: 'ある場合' },
  { k: 'email', label: 'メールアドレス', type: 'email', req: true, ph: 'info@example.co.jp', note: 'このアドレスに承認のご案内が届きます' },
  { k: 'bill_same', label: '請求書の送付先', type: 'radio', opts: ['上記住所と同じ', '別の住所'], req: true },
  { k: 'bill_zip', label: '請求書送付先 郵便番号', type: 'zip', addr: 'bill_addr', when: function (d) { return d.bill_same === '別の住所'; }, req: true },
  { k: 'bill_addr', label: '請求書送付先 住所', type: 'text', when: function (d) { return d.bill_same === '別の住所'; }, req: true },
  { k: 'bill_to', label: '請求書送付先 宛名', type: 'text', ph: '経理部 〇〇様', when: function (d) { return d.bill_same === '別の住所'; } },
  { k: 'hq_same', label: '自宅（本社）住所', type: 'radio', opts: ['上記住所と同じ', '別の住所'], req: true },
  { k: 'hq_zip', label: '自宅（本社）郵便番号', type: 'zip', addr: 'hq_addr', when: function (d) { return d.hq_same === '別の住所'; }, req: true },
  { k: 'hq_addr', label: '自宅（本社）住所', type: 'text', when: function (d) { return d.hq_same === '別の住所'; }, req: true },
  { k: 'hq_tel', label: '自宅（本社）電話番号', type: 'tel', when: function (d) { return d.hq_same === '別の住所'; } },
  { k: 'pay', label: 'お支払方法', type: 'radio', opts: ['振込', 'コンビニ支払', '銀行引落し'], req: true, note: '現金集金は原則行っておりません' },
  { k: 'furikomi_kana', label: '振込人名義（フリガナ）', type: 'text', kana: true, ph: 'カ）〇〇', when: function (d) { return d.pay === '振込'; }, req: true },
  { k: 'close', label: '締切日', type: 'radio', opts: ['20日', '末日', 'その他'], when: function (d) { return d.pay === '振込' || d.pay === 'コンビニ支払'; }, req: true },
  { k: 'close_day', label: '締切日（その他）', type: 'day', when: function (d) { return (d.pay === '振込' || d.pay === 'コンビニ支払') && d.close === 'その他'; }, req: true },
  { k: 'pay_day', label: 'お支払日', type: 'radio', opts: ['翌月末日', 'その他'], when: function (d) { return d.pay === '振込'; }, req: true },
  { k: 'pay_day_other', label: 'お支払日（その他）', type: 'text', ph: '翌月10日 など', when: function (d) { return d.pay === '振込' && d.pay_day === 'その他'; }, req: true },
  { k: 'conv_info', label: 'お支払日', type: 'info', text: '翌月末日', when: function (d) { return d.pay === 'コンビニ支払'; } },
  { k: 'bank_info', label: '締切日・お支払日', type: 'info', text: '末日締め・翌々月6日（休日の場合は翌営業日）', when: function (d) { return d.pay === '銀行引落し'; } }
];

// 営業欄（紙の下段）
var TR_SALES_FIELDS = [
  { k: 'customer_type', label: 'お取引区分', type: 'radio', opts: ['ご新規様', '過去ご掲載先様'], req: true },
  { k: 'kureyon_eds', label: 'くれよん 掲載版', type: 'checks', opts: TR_EDITIONS },
  { k: 'kureyon_issue', label: 'くれよん 掲載号', type: 'month', when: function (d) { return (d.kureyon_eds || []).length > 0; }, req: true },
  { k: 'kureyon', label: 'くれよん 金額', type: 'price', when: function (d) { return (d.kureyon_eds || []).length > 0; }, req: true },
  { k: 'other_desc', label: 'その他 内容', type: 'text', ph: 'VC誌・WEB など' },
  { k: 'other', label: 'その他 金額', type: 'price', req: function (d) { return !!String(d.other_desc || '').trim(); } },
  { k: 'total', label: '合計（くれよん＋その他）', type: 'sum', when: function (d) { return trBothPriced(d); } },
  { k: 'memo', label: '社内メモ', type: 'textarea', ph: '経理・業務への申し送り（任意）' }
];

// お客様が承認するときに入れる項目
var TR_APPROVE_FIELDS = [
  { k: 'applicant', label: '申込者名（ご記入者のお名前）', type: 'text', req: true, ph: '山田 花子' },
  { k: 'applicant_title', label: '部署・役職', type: 'text', ph: '総務部 部長（任意）' }
];

// 登録書は契約書ではないので、キャンセル料の規定は載せない（2026-12-01 オーナー）
var TR_CONSENT = '上記の内容に相違ないことを確認し、株式会社ケイ・クリエイトとのお取引を申し込みます。';

function trShown(f, d) { return !f.when || !!f.when(d || {}); }
function trReq(f, d) { return trShown(f, d) && (typeof f.req === 'function' ? f.req(d) : !!f.req); }
function trEmpty(v) { return v === undefined || v === null || (Array.isArray(v) ? v.length === 0 : String(v).trim() === ''); }

// 見えている項目だけを残す（隠れた項目の古い値を保存しない）
function trClean(fields, d) {
  var out = {};
  d = d || {};
  fields.forEach(function (f) {
    if (f.type === 'info' || f.type === 'sum' || !trShown(f, d)) return;
    var v = d[f.k];
    if (f.type === 'price') {
      TR_PRICE_PARTS.forEach(function (p) { var x = trDigits(d[f.k + '_' + p]); if (x !== '') out[f.k + '_' + p] = x; });
      if (d[f.k + '_manual'] && out[f.k + '_net']) out[f.k + '_manual'] = '1';
      return;
    }
    if (f.type === 'checks') { out[f.k] = (Array.isArray(v) ? v : []).filter(function (x) { return f.opts.indexOf(x) >= 0; }); return; }
    if (trEmpty(v)) return;
    v = String(v).replace(/\s+$/, '').replace(/^\s+/, '').slice(0, 300);
    if (f.type === 'yen') v = v.replace(/[,，円\s]/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); });
    if (f.type === 'radio' && f.opts.indexOf(v) < 0) return;
    out[f.k] = v;
  });
  return out;
}

// 入力チェック → [{k, msg}]
function trValidate(fields, d) {
  var errs = [];
  d = d || {};
  fields.forEach(function (f) {
    if (f.type === 'info' || f.type === 'sum' || !trShown(f, d)) return;
    if (f.type === 'price') {
      var net = trDigits(d[f.k + '_net']), gross = trDigits(d[f.k + '_gross']);
      var bad = TR_PRICE_PARTS.some(function (p) { var r = d[f.k + '_' + p]; return !trEmpty(r) && trDigits(r) === ''; });
      if (bad) errs.push({ k: f.k, msg: '金額・回数は数字で入力してください' });
      else if ((net === '' || gross === '') && trReq(f, d)) errs.push({ k: f.k, msg: f.label + 'を入力してください（単価と回数、または合計）' });
      return;
    }
    var v = d[f.k];
    if (trEmpty(v)) { if (trReq(f, d)) errs.push({ k: f.k, msg: f.label + 'を入力してください' }); return; }
    var s = Array.isArray(v) ? '' : String(v).trim();
    var half = s.replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[ー－―‐]/g, '-');
    if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) errs.push({ k: f.k, msg: 'メールアドレスの形が正しくありません' });
    if (f.type === 'zip' && !/^\d{3}-?\d{4}$/.test(half)) errs.push({ k: f.k, msg: '郵便番号は7桁で入力してください' });
    if (f.type === 'tel' && !/^[\d\-()（） ]{10,15}$/.test(half)) errs.push({ k: f.k, msg: f.label + 'の形が正しくありません' });
    if (f.type === 'day' && !(/^\d{1,2}$/.test(half) && +half >= 1 && +half <= 31)) errs.push({ k: f.k, msg: '1〜31の数字で入力してください' });
    if (f.type === 'yen' && !/^\d{1,10}$/.test(half.replace(/[,，円\s]/g, ''))) errs.push({ k: f.k, msg: '金額は数字で入力してください' });
    if (f.type === 'month' && !/^\d{4}-\d{2}$/.test(s)) errs.push({ k: f.k, msg: '掲載号を選んでください' });
    if (f.k === 'hojin_no' && !/^\d{13}$/.test(half)) errs.push({ k: f.k, msg: '法人番号は13桁の数字です' });
    if (f.kana && !/^[ァ-ヶー\s　（）()・．.,、ｦ-ﾟ）]+$/.test(s)) errs.push({ k: f.k, msg: 'カタカナで入力してください' });
  });
  return errs;
}

// 営業欄は「くれよん」か「その他」のどちらかが必要
function trValidateSales(d) {
  var errs = trValidate(TR_SALES_FIELDS, d);
  d = d || {};
  if (trEmpty(d.other_desc) && (trDigits(d.other_net) !== '' || trDigits(d.other_gross) !== '')) errs.push({ k: 'other_desc', msg: 'その他の内容を入力してください' });
  if (!(d.kureyon_eds || []).length && trEmpty(d.other_desc)) errs.push({ k: 'kureyon_eds', msg: 'くれよんの掲載版か、その他の内容を入れてください' });
  return errs;
}

// 表示用の文字（PDF・完了一覧・確認画面）
function trIssueLabel(v) { var m = /^(\d{4})-(\d{2})$/.exec(v || ''); return m ? m[1] + '年' + (+m[2]) + '月号' : (v || ''); }
function trYen(v) { return trEmpty(v) ? '' : Number(v).toLocaleString('ja-JP') + '円'; }
// 金額（単価×回数→税別・税込）。税率10%・消費税の1円未満は切り捨て（2026-12-03 オーナー指示・四捨五入から変更）
var TR_PRICE_PARTS = ['unit', 'count', 'net', 'gross'];
var TR_TAX = 10; // ％
function trDigits(v) { if (trEmpty(v)) return ''; var s = String(v).replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); }).replace(/[,，円回\s]/g, ''); return /^\d{1,12}$/.test(s) ? String(Number(s)) : ''; }
// 税別→税込: 税別 ＋ 消費税（税別×10% の1円未満切り捨て）
function trTaxIn(net) { net = Number(net); return net + Math.floor(net * TR_TAX / 100); }
// 税込→税別: 税込 − 内消費税（税込×10/110 の1円未満切り捨て）。こうすると税別から税込に戻したとき元の税込になる
function trTaxOut(gross) { gross = Number(gross); return gross - Math.floor(gross * TR_TAX / (100 + TR_TAX)); }
// くれよん（掲載版を選んだときだけ）とその他の金額を足す。どちらも無ければ null
function trPriced(d, k) { d = d || {}; if (k === 'kureyon' && !(d.kureyon_eds || []).length) return false; return trDigits(d[k + '_net']) !== '' && trDigits(d[k + '_gross']) !== ''; }
function trBothPriced(d) { return trPriced(d, 'kureyon') && trPriced(d, 'other'); }
function trTotal(d) {
  var ks = ['kureyon', 'other'].filter(function (k) { return trPriced(d, k); });
  if (!ks.length) return null;
  return ks.reduce(function (t, k) { return { net: t.net + Number(trDigits(d[k + '_net'])), gross: t.gross + Number(trDigits(d[k + '_gross'])) }; }, { net: 0, gross: 0 });
}
function trTotalText(d) { var t = trBothPriced(d) ? trTotal(d) : null; return t ? '税別 ' + trYen(t.net) + '／税込 ' + trYen(t.gross) : ''; }
function trPriceText(d, k) {
  d = d || {};
  var u = d[k + '_unit'], c = d[k + '_count'], n = d[k + '_net'], g = d[k + '_gross'];
  if (trEmpty(n) && trEmpty(g)) return '';
  var calc = !d[k + '_manual'] && !trEmpty(u) && !trEmpty(c) ? '単価 ' + trYen(u) + ' × ' + c + '回 ＝ ' : '';
  return calc + '税別 ' + trYen(n) + '／税込 ' + trYen(g) + (d[k + '_manual'] ? '（合計を直接入力）' : '');
}
function trAddr(zip, addr) { return (zip ? '〒' + zip + ' ' : '') + (addr || ''); }
function trPayText(d) {
  d = d || {};
  // 締切日の前で改行する（画面・PDF・メールで同じ。表示側は改行を見せる設定）
  if (d.pay === '振込') return '振込（名義: ' + (d.furikomi_kana || '') + '）\n締切日: ' + (d.close === 'その他' ? d.close_day + '日' : d.close || '') + '／お支払日: ' + (d.pay_day === 'その他' ? d.pay_day_other : d.pay_day || '');
  if (d.pay === 'コンビニ支払') return 'コンビニ支払\n締切日: ' + (d.close === 'その他' ? d.close_day + '日' : d.close || '') + '／お支払日: 翌月末日';
  if (d.pay === '銀行引落し') return '銀行引落し\n末日締め・翌々月6日（休日の場合は翌営業日）';
  return '';
}
// 表示用の一覧 [[見出し, 値], ...]
function trClientRows(d) {
  d = d || {};
  return [
    ['企業区分', (d.kubun || '') + (d.hojin_no ? '（法人番号 ' + d.hojin_no + '）' : '')],
    ['得意先名（貴社名）', d.name], ['店名', d.shop], ['代表者名', (d.rep || '') + (d.rep_kana ? '（' + d.rep_kana + '）' : '')],
    ['業務内容', d.business], ['住所', trAddr(d.zip, d.addr)], ['電話番号', d.tel], ['FAX番号', d.fax],
    ['請求書送付先', d.bill_same === '別の住所' ? trAddr(d.bill_zip, d.bill_addr) + (d.bill_to ? '　' + d.bill_to : '') : '上記住所と同じ'],
    ['自宅（本社）住所', d.hq_same === '別の住所' ? trAddr(d.hq_zip, d.hq_addr) : '上記住所と同じ'],
    ['自宅（本社）電話番号', d.hq_same === '別の住所' ? d.hq_tel : '上記と同じ'],
    ['メールアドレス', d.email], ['お支払方法', trPayText(d)]
  ];
}
function trSalesRows(s) {
  s = s || {};
  return [
    ['お取引区分', s.customer_type],
    ['くれよん 掲載版', (s.kureyon_eds || []).join('、')], ['くれよん 掲載号', trIssueLabel(s.kureyon_issue)], ['くれよん 金額', trPriceText(s, 'kureyon')],
    ['その他 内容', s.other_desc], ['その他 金額', trPriceText(s, 'other')], ['合計（くれよん＋その他）', trTotalText(s)], ['社内メモ', s.memo]
  ];
}

// 内容の指紋（お客様が承認した内容から変わったかを見る）。キーの順番を固定した文字にする
function trCanon(d) {
  var o = trClean(TR_CLIENT_FIELDS, d), keys = Object.keys(o).sort();
  return JSON.stringify(keys.map(function (k) { return [k, o[k]]; }));
}

if (typeof module !== 'undefined') module.exports = { TR_EDITIONS: TR_EDITIONS, TR_CLIENT_FIELDS: TR_CLIENT_FIELDS, TR_SALES_FIELDS: TR_SALES_FIELDS, TR_APPROVE_FIELDS: TR_APPROVE_FIELDS, TR_CONSENT: TR_CONSENT, trShown: trShown, trClean: trClean, trValidate: trValidate, trValidateSales: trValidateSales, trClientRows: trClientRows, trSalesRows: trSalesRows, trCanon: trCanon, trIssueLabel: trIssueLabel, trYen: trYen, trDigits: trDigits, trTaxIn: trTaxIn, trTaxOut: trTaxOut, trPriceText: trPriceText, trTotal: trTotal, trTotalText: trTotalText, trBothPriced: trBothPriced, TR_PRICE_PARTS: TR_PRICE_PARTS, trAddr: trAddr, trPayText: trPayText, trEmpty: trEmpty };
