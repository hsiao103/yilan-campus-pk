/**
 * 宜蘭縣防災素養・校園PK賽 — Google 試算表總表接收程式
 *
 * 作用：遊戲主持端在一場比賽結束後，把「學校、班級、座號、姓名、各題對錯、分數」
 *       用 POST 送到這支程式，寫入下面的工作表：
 *         成績明細  ：一人一場一列（總表，所有場次累積）
 *         題目分析  ：每場每題的答對／答錯人數
 *         學校排行  ：用公式自動統計（平均搶答分、平均卷面分、平均正確率）
 *         班級排行  ：用公式自動統計（學校＋班級）
 *
 * 安全：同一場（批次）重送會「覆蓋」而不會重複累加；
 *       學校／班級／姓名開頭的 = + - @ 會被加上單引號，避免被當成試算表公式。
 *
 * 使用方式請看同資料夾的「設定說明.md」。
 */

// ★ 選填：通關碼。填了之後，主持端「通關碼」欄位必須填一樣的才寫得進來。留空＝不檢查。
var KEY = '';

var SHEET_DETAIL = '成績明細';
var SHEET_ITEMS  = '題目分析';
var SHEET_SCHOOL = '學校排行';
var SHEET_CLASS  = '班級排行';

var BASE_HEAD = ['批次','時間','房號','組別','學校','班級','座號','姓名','答對題數','總題數','正確率','搶答總分','卷面分數'];
var ITEM_HEAD = ['批次','時間','題號','類別','組別','形式','題目','正解','答對人數','答錯人數','未作答人數','答對率'];

/** 第一次使用請在編輯器執行一次（會要求授權）：建立所有工作表與排行公式 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ensureSheets_(ss, 0);
  return '已建立：' + [SHEET_DETAIL, SHEET_ITEMS, SHEET_SCHOOL, SHEET_CLASS].join('、');
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (KEY && p.key !== KEY) return json_({ ok: false, error: 'key' });
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_DETAIL);
  var last = sh ? sh.getLastRow() : 1;
  if (p.action === 'check') {
    var n = 0;
    if (sh && last > 1) {
      var vals = sh.getRange(2, 1, last - 1, 1).getValues();
      for (var i = 0; i < vals.length; i++) if (String(vals[i][0]) === String(p.batch || '')) n++;
    }
    return json_({ ok: true, rows: n });
  }
  return json_({ ok: true, title: ss.getName(), rows: Math.max(0, last - 1) });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (KEY && d.key !== KEY) return json_({ ok: false, error: 'key' });
    if (!d.batch || !d.rows || !d.rows.length) return json_({ ok: false, error: 'empty' });
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var nq = Math.max(0, d.nq | 0);
    var detail = ensureSheets_(ss, nq);
    var width = detail.getLastColumn();

    var rows = d.rows.map(function (r) {
      var n = Number(r.n) || 0, nc = Number(r.nc) || 0;
      var line = [
        String(d.batch), s_(d.when), s_(d.room), s_(d.group),
        s_(r.sch), s_(r.cls), s_(r.no), s_(r.name),
        nc, n, n ? nc / n : '', Number(r.score) || 0, r.exam === '' || r.exam == null ? '' : Number(r.exam)
      ];
      (r.res || []).forEach(function (v) { line.push(v === '' || v == null ? '' : Number(v)); });
      while (line.length < width) line.push('');
      return line.slice(0, width);
    });
    replaceBatch_(detail, String(d.batch), rows, width);

    if (d.items && d.items.length) {
      var items = ss.getSheetByName(SHEET_ITEMS);
      var irows = d.items.map(function (it) {
        return [String(d.batch), s_(d.when)].concat(it.map(function (v, i) { return i === 4 || i === 5 ? s_(v) : v; }));
      });
      replaceBatch_(items, String(d.batch), irows, ITEM_HEAD.length);
    }
    return json_({ ok: true, rows: rows.length });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- 內部函式 ---------- */

function ensureSheets_(ss, nq) {
  var detail = getOrCreate_(ss, SHEET_DETAIL);
  var need = BASE_HEAD.length + nq;
  var have = detail.getLastColumn();
  if (have < BASE_HEAD.length) have = 0;
  if (have === 0 || detail.getLastRow() === 0) {
    detail.getRange(1, 1, 1, BASE_HEAD.length).setValues([BASE_HEAD]);
    have = BASE_HEAD.length;
  }
  if (need > have) {
    var extra = [];
    for (var q = have - BASE_HEAD.length + 1; q <= nq; q++) extra.push('Q' + q);
    detail.getRange(1, have + 1, 1, extra.length).setValues([extra]);
  }
  detail.getRange('A:H').setNumberFormat('@');          // 批次、時間、房號、組別、學校、班級、座號、姓名皆存成文字
  detail.getRange('K:K').setNumberFormat('0%');
  detail.setFrozenRows(1);

  var items = getOrCreate_(ss, SHEET_ITEMS);
  if (items.getLastRow() === 0) {
    items.getRange(1, 1, 1, ITEM_HEAD.length).setValues([ITEM_HEAD]);
    items.setFrozenRows(1);
  }
  items.getRange('A:B').setNumberFormat('@');

  var sch = getOrCreate_(ss, SHEET_SCHOOL);
  if (sch.getLastRow() === 0) {
    sch.getRange('A1').setFormula(
      "=QUERY('" + SHEET_DETAIL + "'!A:M,\"select E, count(H), avg(L), avg(M), avg(K) where E is not null group by E order by avg(L) desc " +
      "label E '學校', count(H) '參賽人次', avg(L) '平均搶答分', avg(M) '平均卷面分', avg(K) '平均正確率'\",1)");
    sch.getRange('E:E').setNumberFormat('0%');
  }
  var cls = getOrCreate_(ss, SHEET_CLASS);
  if (cls.getLastRow() === 0) {
    cls.getRange('A1').setFormula(
      "=QUERY('" + SHEET_DETAIL + "'!A:M,\"select E, F, count(H), avg(L), avg(M), avg(K) where E is not null group by E, F order by avg(L) desc " +
      "label E '學校', F '班級', count(H) '參賽人次', avg(L) '平均搶答分', avg(M) '平均卷面分', avg(K) '平均正確率'\",1)");
    cls.getRange('F:F').setNumberFormat('0%');
  }
  return detail;
}

function getOrCreate_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

/** 先刪掉同一批次的舊列，再把新列接在最後（所以重送不會重複） */
function replaceBatch_(sheet, batch, rows, width) {
  var last = sheet.getLastRow();
  if (last > 1) {
    var vals = sheet.getRange(2, 1, last - 1, 1).getValues();
    for (var i = vals.length - 1; i >= 0; i--) {
      if (String(vals[i][0]) === batch) sheet.deleteRow(i + 2);
    }
  }
  if (rows.length) sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, width).setValues(rows);
}

/** 文字欄位：轉字串、去控制字元，開頭是 = + - @ 就加單引號（防公式注入） */
function s_(v) {
  v = String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '');
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
