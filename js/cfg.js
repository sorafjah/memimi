// 調整値はここにまとめる
export const VERSION = 'v2026-12-24a';
export const CFG = {
  dprMax: 2, maxDt: 1 / 30, quizN: 5,
  pupilMin: .2, pupilMax: .78,      // ひとみの半径（明るいとき・暗いとき）
  pupilClose: 5, pupilOpen: 1.6,    // 小さくなる速さ・大きくなる速さ（本物も、大きくなるほうがゆっくり）
  slow: 5.2,                        // 音の振動を、見えるように遅くした速さ
  flyMs: 3600,                      // 次の部分まで進む時間（ミリ秒）
};
