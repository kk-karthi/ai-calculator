'use strict';

// renderer.js — runs in the Electron renderer process (browser context)
// Re-implements the same state machine from src/calculator.js inline so that
// no require() is needed in the sandboxed renderer (contextIsolation: true,
// nodeIntegration: false).

const MAX_DISPLAY_LENGTH = 16;

let state = {
  displayValue: '0',
  firstOperand: null,
  operator: null,
  waitingForSecond: false,
};

// ── Helpers ──────────────────────────────────────────────────────────────────

function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return b === 0 ? NaN : a / b;
    default:  return b;
  }
}

function formatResult(value) {
  if (!isFinite(value) || isNaN(value)) return 'Error';
  const str = String(value);
  if (str.length <= MAX_DISPLAY_LENGTH) return str;
  return value.toPrecision(10).replace(/\.?0+$/, '');
}

// ── State transitions ─────────────────────────────────────────────────────────

function inputDigit(digit) {
  if (state.waitingForSecond) {
    state.displayValue = digit === '.' ? '0.' : digit;
    state.waitingForSecond = false;
    return;
  }
  if (digit === '.') {
    if (!state.displayValue.includes('.')) {
      state.displayValue += '.';
    }
    return;
  }
  if (state.displayValue === '0') {
    state.displayValue = digit;
  } else if (state.displayValue.length < MAX_DISPLAY_LENGTH) {
    state.displayValue += digit;
  }
}

function handleOperator(nextOp) {
  const inputValue = parseFloat(state.displayValue);

  if (state.operator && state.waitingForSecond) {
    state.operator = nextOp;
    return;
  }

  if (state.firstOperand === null) {
    state.firstOperand = inputValue;
  } else {
    const result = calculate(state.firstOperand, inputValue, state.operator);
    state.displayValue = formatResult(result);
    state.firstOperand = result;
  }

  state.operator = nextOp;
  state.waitingForSecond = true;
}

function handleEquals() {
  if (state.operator === null || state.firstOperand === null || state.waitingForSecond) return;

  const inputValue = parseFloat(state.displayValue);
  const result = calculate(state.firstOperand, inputValue, state.operator);

  state.displayValue = formatResult(result);
  state.firstOperand = null;
  state.operator = null;
  state.waitingForSecond = false;
}

function handleClear() {
  state = { displayValue: '0', firstOperand: null, operator: null, waitingForSecond: false };
}

function handleBackspace() {
  if (state.waitingForSecond) return;
  if (state.displayValue.length === 1 || state.displayValue === 'Error') {
    state.displayValue = '0';
  } else {
    state.displayValue = state.displayValue.slice(0, -1);
  }
}

function handleToggleSign() {
  const value = parseFloat(state.displayValue);
  if (!isNaN(value) && value !== 0) {
    state.displayValue = formatResult(-value);
  }
}

function handlePercent() {
  const value = parseFloat(state.displayValue);
  if (!isNaN(value)) {
    state.displayValue = formatResult(value / 100);
  }
}

// ── DOM helpers ───────────────────────────────────────────────────────────────

const displayEl     = document.getElementById('display');
const expressionEl  = document.getElementById('expression');
const operatorBtns  = document.querySelectorAll('[data-action="operator"]');

const OPERATOR_LABELS = { '+': '+', '-': '−', '*': '×', '/': '÷' };

function updateDisplay() {
  const text = state.displayValue;
  displayEl.textContent = text;
  displayEl.classList.toggle('shrink', text.length > 9);

  if (state.operator && state.firstOperand !== null) {
    const opLabel = OPERATOR_LABELS[state.operator] || state.operator;
    expressionEl.textContent = `${formatResult(state.firstOperand)} ${opLabel}`;
  } else {
    expressionEl.textContent = '';
  }

  // Highlight active operator button
  operatorBtns.forEach((btn) => {
    btn.classList.toggle('active',
      state.waitingForSecond && btn.dataset.value === state.operator
    );
  });
}

// ── Event wiring ──────────────────────────────────────────────────────────────

document.querySelector('.buttons').addEventListener('click', (e) => {
  const btn = e.target.closest('.btn');
  if (!btn) return;

  const { action, value } = btn.dataset;

  switch (action) {
    case 'digit':       inputDigit(value);           break;
    case 'operator':    handleOperator(value);        break;
    case 'equals':      handleEquals();               break;
    case 'clear':       handleClear();                break;
    case 'backspace':   handleBackspace();            break;
    case 'toggle-sign': handleToggleSign();           break;
    case 'percent':     handlePercent();              break;
  }

  updateDisplay();
});

// Keyboard support
document.addEventListener('keydown', (e) => {
  if (e.key >= '0' && e.key <= '9') { inputDigit(e.key); }
  else if (e.key === '.')            { inputDigit('.'); }
  else if (e.key === '+')            { handleOperator('+'); }
  else if (e.key === '-')            { handleOperator('-'); }
  else if (e.key === '*')            { handleOperator('*'); }
  else if (e.key === '/')            { e.preventDefault(); handleOperator('/'); }
  else if (e.key === 'Enter' || e.key === '=') { handleEquals(); }
  else if (e.key === 'Escape')       { handleClear(); }
  else if (e.key === 'Backspace')    { handleBackspace(); }
  else return;

  updateDisplay();
});

// Initial render
updateDisplay();
