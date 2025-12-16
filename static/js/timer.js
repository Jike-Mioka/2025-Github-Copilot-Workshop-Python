// 通知・音声
let audioCtx = null;
function playBeep() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = 'sine';
    o.frequency.value = 880;
    g.gain.value = 0.2;
    o.connect(g).connect(audioCtx.destination);
    o.start();
    setTimeout(() => { o.stop(); }, 350);
}

function notify(msg) {
    if (window.Notification && Notification.permission === 'granted') {
        new Notification('ポモドーロタイマー', { body: msg });
    }
    playBeep();
}

// 初回のみ通知許可リクエスト
if (window.Notification && Notification.permission === 'default') {
    Notification.requestPermission();
}
// timer.js
// タイマー制御ロジック



let timer = null;
let workMinutes = 25;
let breakMinutes = 5;
let longBreakMinutes = 15;
let cycleCount = 4;
let timeLeft = workMinutes * 60;
let isRunning = false;
let isWork = true;
let completedCycles = 0;
let currentCycle = 0;


const timerText = document.querySelector('.timer-text');
const startBtn = document.querySelector('.start');
const pauseBtn = document.querySelector('.pause');
const resetBtn = document.querySelector('.reset');
const stateLabel = document.querySelector('.state-label');
const progressCircle = document.querySelector('.progress-ring__circle');
const workInput = document.querySelector('.work-minutes');
const breakInput = document.querySelector('.break-minutes');
const longBreakInput = document.querySelector('.long-break-minutes');
const cycleInput = document.querySelector('.cycle-count');

const pomodoroCountEl = document.querySelector('.pomodoro-count');
const focusTimeEl = document.querySelector('.focus-time');
const clearHistoryBtn = document.querySelector('.clear-history');
const RADIUS = 80;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// 履歴管理（API連携）
let historyCache = {count: 0, focus: 0};

async function loadHistory() {
    const res = await fetch('/api/history');
    if (res.ok) {
        historyCache = await res.json();
    } else {
        historyCache = {count: 0, focus: 0};
    }
    updateProgress();
}

async function saveHistory(count, focus) {
    await fetch('/api/history', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({count, focus})
    });
    historyCache = {count, focus};
    updateProgress();
}

async function clearHistory() {
    await fetch('/api/history', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({count: 0, focus: 0})
    });
    historyCache = {count: 0, focus: 0};
    updateProgress();
}

function updateProgress() {
    const {count, focus} = historyCache;
    pomodoroCountEl.textContent = `${count} 完了`;
    // 分単位で表示
    const h = Math.floor(focus / 60);
    const m = focus % 60;
    let focusStr = '';
    if (h > 0) focusStr += `${h}時間`;
    if (m > 0 || h === 0) focusStr += `${m}分`;
    focusTimeEl.textContent = `${focusStr} 集中時間`;
}

progressCircle.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
progressCircle.style.strokeDashoffset = CIRCUMFERENCE;

function setProgress(percent) {
    const offset = CIRCUMFERENCE - percent * CIRCUMFERENCE;
    progressCircle.style.strokeDashoffset = offset;
}

function updateDisplay() {
    const min = String(Math.floor(timeLeft / 60)).padStart(2, '0');
    const sec = String(timeLeft % 60).padStart(2, '0');
    timerText.textContent = `${min}:${sec}`;
    stateLabel.textContent = isWork ? '作業中' : '休憩中';
    // 進捗リング
    const total = isWork ? workMinutes * 60 : (currentCycle === cycleCount ? longBreakMinutes * 60 : breakMinutes * 60);
    setProgress((total - timeLeft) / total);
    // ボタン状態
    startBtn.disabled = isRunning;
    pauseBtn.disabled = !isRunning;
}

async function tick() {
    if (timeLeft > 0) {
        timeLeft--;
        updateDisplay();
    } else {
        clearInterval(timer);
        isRunning = false;
        if (isWork) {
            // 履歴保存
            const newCount = historyCache.count + 1;
            const newFocus = historyCache.focus + workMinutes;
            await saveHistory(newCount, newFocus);
            currentCycle++;
            if (currentCycle < cycleCount) {
                isWork = false;
                timeLeft = breakMinutes * 60;
                notify('作業終了！休憩しましょう');
            } else {
                isWork = false;
                timeLeft = longBreakMinutes * 60;
                notify('作業終了！長い休憩に入りましょう');
                currentCycle = 0;
                completedCycles++;
            }
        } else {
            isWork = true;
            timeLeft = workMinutes * 60;
            notify('休憩終了！作業を再開しましょう');
        }
        updateDisplay();
    }
}
// 履歴クリアボタン
clearHistoryBtn.addEventListener('click', clearHistory);

startBtn.addEventListener('click', () => {
    if (!isRunning) {
        timer = setInterval(tick, 1000);
        isRunning = true;
        updateDisplay();
    }
});

pauseBtn.addEventListener('click', () => {
    if (isRunning) {
        clearInterval(timer);
        isRunning = false;
        updateDisplay();
    }
});

resetBtn.addEventListener('click', () => {
    clearInterval(timer);
    isRunning = false;
    timeLeft = isWork ? workMinutes * 60 : (currentCycle === cycleCount ? longBreakMinutes * 60 : breakMinutes * 60);
    updateDisplay();
});

// 設定フォームの値変更時に反映
workInput.addEventListener('change', () => {
    workMinutes = parseInt(workInput.value, 10);
    if (isWork && !isRunning) {
        timeLeft = workMinutes * 60;
        updateDisplay();
    }
});
breakInput.addEventListener('change', () => {
    breakMinutes = parseInt(breakInput.value, 10);
    if (!isWork && !isRunning && currentCycle !== cycleCount) {
        timeLeft = breakMinutes * 60;
        updateDisplay();
    }
});
longBreakInput.addEventListener('change', () => {
    longBreakMinutes = parseInt(longBreakInput.value, 10);
    if (!isWork && !isRunning && currentCycle === cycleCount) {
        timeLeft = longBreakMinutes * 60;
        updateDisplay();
    }
});
cycleInput.addEventListener('change', () => {
    cycleCount = parseInt(cycleInput.value, 10);
    if (!isWork && !isRunning) {
        updateDisplay();
    }
});

// 初期表示
updateDisplay();
loadHistory();
