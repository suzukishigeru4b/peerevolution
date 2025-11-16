const ss = SpreadsheetApp.getActiveSpreadsheet();
const mail_addr = Session.getActiveUser().getEmail();
const appsURL = ScriptApp.getService().getUrl();

// グローバル設定
const sheetConfig = ss.getSheetByName('設定');
const configValue = sheetConfig.getRange(2,2,3,1).getValues();
const evTitle = configValue[0][0];
const flagInput = configValue[1][0];
const flagOutput = configValue[2][0];

// ラジオボタンの選択肢
const arrSelect = ['4:そう思う','3:やや思う','2:やや思わない','1:思わない'];
const arrScore = [4, 3, 2, 1];

// テスト関数
function maxlen() {
  const sheetAnswer = ss.getSheetByName('相互評価データ');
  const arrQuestion = sheetAnswer.getRange(1, 1, 2, sheetAnswer.getLastColumn()).getValues();
  const arrlen = arrQuestion[0].filter((str, i)=>arrQuestion[1][i] == 'R').map(str=>str.length);
  const maxl = Math.max(...arrlen);
  console.log(maxl);
}

// 動作テスト
function test() {
  const sheetStudent = ss.getSheetByName('メンバー');
  const arr = sheetStudent.getDataRange().getValues();
  console.log(arr);
}

// オブジェクトのソート
const defaultSortFunc = function(a, b, key, direction = 1, nullsFirst = 1) {
  if (a[key] == undefined && b[key] == undefined) return 0;
  if (a[key] == undefined) return nullsFirst * 1;
  if (b[key] == undefined) return nullsFirst * -1;
  if (a[key] > b[key]) return direction * 1;
  if (a[key] < b[key]) return direction * -1;
  return 0;
};
const sortFunc = function(data, keys) {
  const _data = data.slice();
  _data.sort((a, b) => {
    let order = 0;
    keys.some(key => {
      order = defaultSortFunc(a, b, key);
      return !!order;
    });
    return order;
  });
  return _data;
};

function get_myname() {
  const sheetStudent = ss.getSheetByName('メンバー');
  const arrstmail = sheetStudent.getRange(1, 1, sheetStudent.getLastRow(), 1).getValues().flat();
  const idx = arrstmail.indexOf(mail_addr);
  var str = '';
  if (idx >= 0) {
    const st_data = sheetStudent.getRange(idx + 1, 1, 1, sheetStudent.getLastColumn()).getValues();
    if (st_data[0][1].length > 0) {
      if (st_data[0][1].indexOf(st_data[0][2]) == -1) {
        str = st_data[0][1] + "：" + st_data[0][2];
      } else {
        str = st_data[0][1];
      }
    } else {
      str = '所属なし：' + st_data[0][2];
    }
  }
  return str;
}

// 生徒一覧テーブル
function get_student_table() {
  const sheetStudent = ss.getSheetByName('メンバー');
  const offsetStrow = 1;

  if (sheetStudent.getLastRow() <= offsetStrow) {
    return '<p>登録された生徒がいません</p>';
  }

  const arrAllStudent = sheetStudent.getRange(offsetStrow + 1, 1, sheetStudent.getLastRow()-offsetStrow, 3).getValues();
  const arrstmail = arrAllStudent.map(function(current){return current[0];});

  const idx = arrstmail.indexOf(mail_addr);
  if (idx == -1) {
    return '<p>システムが利用できません</p>';
  }
  const own_name = arrAllStudent[idx][1];

  // build simple student table HTML (legacy)
  let html = '<table><tr><th>評価対象</th><th>評価日時</th></tr>';
  for (let i = 0; i < arrAllStudent.length; i++) {
    const s = arrAllStudent[i];
    html += '<tr>';
    html += '<td>' + (s[1] || '') + '</td>';
    html += '<td>--</td>';
    html += '</tr>';
  }
  html += '</table>';
  return html;
}

// API: セッション情報（タイトル、ユーザー名、フラグ等）を返す
function apiGetSessionInfo() {
  return {
    evTitle: evTitle,
    myName: get_myname(),
    appsURL: appsURL,
    flagInput: flagInput,
    flagOutput: flagOutput
  };
}

// API: 生徒一覧のデータを構造化して返す
function apiGetStudentData() {
  const sheetStudent = ss.getSheetByName('メンバー');
  const offsetStrow = 1;
  if (sheetStudent.getLastRow() <= offsetStrow) {
    return { students: [], message: '登録された生徒がいません' };
  }
  const arrAllStudent = sheetStudent.getRange(offsetStrow + 1, 1, sheetStudent.getLastRow()-offsetStrow, 3).getValues();
  const arrstmail = arrAllStudent.map(function(current){return current[0];});
  const idx = arrstmail.indexOf(mail_addr);
  if (idx == -1) {
    return { students: [], error: 'システムが利用できません' };
  }
  const own_name = arrAllStudent[idx][1];
  const arrStudent = arrAllStudent.filter(function(x, i, self) {
    return self.findIndex(function(current) {
      return current[1] == x[1] && current[1].length > 0;
    }) === i;
  });
  const sheetEvalute = ss.getSheetByName('相互評価データ');
  const offsetEvrow = 2;
  let arrAllEvalute = [];
  if (sheetEvalute.getLastRow() > offsetEvrow) {
    arrAllEvalute = sheetEvalute.getRange(offsetEvrow + 1, 1, sheetEvalute.getLastRow() - offsetEvrow, 3).getValues();
  }
  const students = [];
  for (let s = 0; s < arrStudent.length; s++) {
    let student = arrStudent[s];
    let datetime = '';
    const canInput = (own_name != student[1] && flagInput == 'YES');
    if (canInput) {
      datetime = '未回答';
    } else {
      datetime = '－－－';
    }
    if (arrAllEvalute.length > 0) {
      const arrEvalute = arrAllEvalute.find(function (evalute){
        return evalute[1] == mail_addr && evalute[2] == student[1];
      });
      if (arrEvalute !== undefined) {
        if (arrEvalute[0] && arrEvalute[0].length > 0) {
          datetime = arrEvalute[0];
        }
      }
      if (student[0] == mail_addr) {
        datetime = '';
      }
    }
    students.push({ email: student[0], name: student[1], canInput: canInput, datetime: datetime });
  }
  return { own_name: own_name, students: students };
}

// API: 入力フォーム用データ（質問・既存回答）を返す
function apiGetInputData(target) {
  const sheetAnswer = ss.getSheetByName('相互評価データ');
  const lastCol = sheetAnswer.getLastColumn();
  const arrAllanswer =  sheetAnswer.getRange(1, 1, sheetAnswer.getLastRow(), Math.max(3, lastCol)).getValues();
  const arrQuestion = sheetAnswer.getRange(1, 1, 2, Math.max(3, lastCol)).getValues();
  const idx = arrAllanswer.findIndex(function(current){
    return mail_addr == current[1] && target == current[2];
  });
  let arrAnswers = null;
  if (idx > 0) {
    arrAnswers = sheetAnswer.getRange(idx + 1, 1, 1, sheetAnswer.getLastColumn()).getValues()[0];
  } else { // レコードがない場合は作成
    const arrNewans = [];
    arrNewans.push(null);
    arrNewans.push(mail_addr);
    arrNewans.push(target);
    sheetAnswer.appendRow(arrNewans);
    arrAnswers = Array(sheetAnswer.getLastColumn()).fill('');
  }
  const offsetcol = 3;
  const questions = [];
  for (let q = offsetcol; q < arrQuestion[0].length; q++) {
    let ans = '';
    if (idx > 0 && arrAnswers) {
      ans = arrAnswers[q];
    }
    questions.push({ index: q, text: arrQuestion[0][q], type: arrQuestion[1][q], ans: ans });
  }
  return { target: target, questions: questions, arrSelect: arrSelect };
}

// API: グラフ用配列を返す（既存の get_select_array を再利用）
function apiGetSelectChart() {
  return get_select_array();
}

// API: テキストコメントを構造化して返す
function apiGetTextComments() {
  const sheetStudent = ss.getSheetByName('メンバー');
  const arrstmail = sheetStudent.getRange(1, 1, sheetStudent.getLastRow(), 1).getValues().flat();
  const st_data = sheetStudent.getRange(arrstmail.indexOf(mail_addr) + 1, 1, 1, sheetStudent.getLastColumn()).getValues();
  const own_name = st_data[0][1];
  const sheetAnswer = ss.getSheetByName('相互評価データ');
  const offsetcol = 3;
  const arrAllanswer =  sheetAnswer.getRange(1, 1, sheetAnswer.getLastRow(), sheetAnswer.getLastColumn()).getValues();
  const arrQuestion = sheetAnswer.getRange(1, 1, 2, sheetAnswer.getLastColumn()).getValues();
  const arrAnswer = arrAllanswer.filter(function (answer) {
    return answer[2] == own_name;
  });
  if (arrAnswer.length == 0) {
    return [];
  }
  const result = [];
  for (let i = offsetcol; i < arrQuestion[0].length; i++) {
    if (arrQuestion[1][i] == 'T') {
      const comments = [];
      for (let a = 0; a < arrAnswer.length; a++) {
        if (arrAnswer[a][i] && arrAnswer[a][i].length > 0) {
          comments.push(arrAnswer[a][i]);
        }
      }
      result.push({ question: arrQuestion[0][i], comments: comments });
    }
  }
  return result;
}


