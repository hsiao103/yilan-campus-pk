/* 宜蘭縣防災素養・校園PK賽：模組設定（校園PK版）
   與「宜蘭縣國中小防災素養檢測」共用同一套引擎與題庫，差別在 pkMode：
   選手須登錄 學校／班級／姓名（座號選填），遊戲結束後由主持端把成績送到 Google 試算表總表。 */
window.GAME_CONFIG={
  title:'宜蘭縣防災素養・校園PK賽',
  icon:'🌊',
  subtitle:'各校各班連線對戰・登錄學校／班級／姓名・成績自動彙整到 Google 試算表',
  storageKey:'ylpk',
  publicUrl:'https://hsiao103.github.io/yilan-campus-pk/',
  labels:{lv1:'組別',lv2:'形式',cat:'災害類型'},
  lv1Suffix:'',
  tierOrder:['是非題','選擇題'],
  stageSuffix:'PK',
  csvUrl:'questions.csv',
  defaultN:15, seatMode:true, pkMode:true, defaultMode:'class',
  credit:{text:'宜蘭縣防災教育資訊網',logo:'team-logo.png'}, iconImg:'logo.png',
  theme:{bg:'#0b1730',bg2:'#12264a',card:'#193360',line:'#2e4d80',acc:'#f26a1b',ok:'#4fae5b',mute:'#a9b8d6',deep:'#08122a',glow:'#1c3d78',st1:'#f26a1b',st2:'#f5a03a',stx:'#2a1203',on:'#2f6b3a',joinbg:'#183a70',joinbd:'#6fa0ee',okbg:'#15361f'},
  maxPlayers:30, examPoints:{'是非題':10,'選擇題':4}, defaultLimit:20,
  /* 校園PK：Google 試算表總表（Apps Script 網頁應用程式網址，結尾是 /exec）。
     留空也可以：主持人在控制台大廳貼上網址即可，只會存在那台電腦的瀏覽器。 */
  sheetUrl:'',
  sheetKey:'',
  /* 選填：預先列出參賽學校，學生登錄時可從清單點選（仍可自行輸入） */
  schools:[],
  /* 學校榜的公平性：每校至少要有幾位選手才列入名次（預設 1＝不限制；建議活動時設 3～5，避免只有 1 人的學校直接奪冠） */
  pkMinPeople:1,
  formUrl:'',
  formFields:{},
  characters:['安安隊長','小水手','頭巾俠','探險家'],
  templateRows:[
    ['國小高年級','是非題','火災','是非','在家煮東西時，即使暫時離開，也應確實做到「人離火熄」。','○','','','','煮食時無人看顧是住宅火災的常見原因。'],
    ['國中組','選擇題','地震','選擇','地震發生時在室內，應先做什麼？','趴下、掩護、穩住','跑到陽台','站在窗邊','到處跑','保護頭頸是第一步。']
  ]
};
