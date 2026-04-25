'use strict';

/**
 * Core calculator logic — pure functions with no DOM/Electron dependency.
 */

const MAX_DISPLAY_LENGTH = 16;

/**
 * Calculator state factory.
 * @returns {object} fresh calculator state
 */
function createState() {
  return {
    displayValue: '0',
    firstOperand: null,
    operator: null,
    waitingForSecond: false,
  };
}

/**
 * Handle a digit or decimal-point input.
 * @param {object} state - current calculator state
 * @param {string} digit  - '0'–'9' or '.'
 * @returns {object} next state (immutable-style new object)
 */
function inputDigit(state, digit) {
  const { displayValue, waitingForSecond } = state;

  if (waitingForSecond) {
    if (digit === '.' ) {
      return { ...state, displayValue: '0.', waitingForSecond: false };
    }
    return { ...state, displayValue: digit, waitingForSecond: false };
  }

  if (digit === '.') {
    if (displayValue.includes('.')) return state;
    return { ...state, displayValue: displayValue + '.' };
  }

  if (displayValue === '0') {
    return { ...state, displayValue: digit };
  }

  if (displayValue.length >= MAX_DISPLAY_LENGTH) return state;

  return { ...state, displayValue: displayValue + digit };
}

/**
 * Handle an operator button (+, -, *, /).
 * @param {object} state
 * @param {string} nextOperator
 * @returns {object} next state
 */
function handleOperator(state, nextOperator) {
  const { displayValue, firstOperand, operator, waitingForSecond } = state;
  const inputValue = parseFloat(displayValue);

  if (operator && waitingForSecond) {
    // Just update the operator if user changes their mind
    return { ...state, operator: nextOperator };
  }

  if (firstOperand === null) {
    return {
      ...state,
      firstOperand: inputValue,
      operator: nextOperator,
      waitingForSecond: true,
    };
  }

  const result = calculate(firstOperand, inputValue, operator);
  const resultStr = formatResult(result);

  return {
    displayValue: resultStr,
    firstOperand: result,
    operator: nextOperator,
    waitingForSecond: true,
  };
}

/**
 * Handle the equals button.
 * @param {object} state
 * @returns {object} next state
 */
function handleEquals(state) {
  const { displayValue, firstOperand, operator, waitingForSecond } = state;

  if (operator === null || firstOperand === null) return state;
  if (waitingForSecond) return state;

  const inputValue = parseFloat(displayValue);
  const result = calculate(firstOperand, inputValue, operator);
  const resultStr = formatResult(result);

  return {
    displayValue: resultStr,
    firstOperand: null,
    operator: null,
    waitingForSecond: false,
  };
}

/**
 * Handle the clear (AC) button — resets all state.
 * @returns {object} fresh state
 */
function handleClear() {
  return createState();
}

/**
 * Handle the backspace / delete button.
 * @param {object} state
 * @returns {object} next state
 */
function handleBackspace(state) {
  const { displayValue, waitingForSecond } = state;

  if (waitingForSecond) return state;

  if (displayValue.length === 1 || displayValue === 'Error') {
    return { ...state, displayValue: '0' };
  }

  return { ...state, displayValue: displayValue.slice(0, -1) };
}

/**
 * Toggle the sign of the current display value.
 * @param {object} state
 * @returns {object} next state
 */
function handleToggleSign(state) {
  const value = parseFloat(state.displayValue);
  if (isNaN(value) || value === 0) return state;
  return { ...state, displayValue: formatResult(-value) };
}

/**
 * Convert the current value to a percentage.
 * @param {object} state
 * @returns {object} next state
 */
function handlePercent(state) {
  const value = parseFloat(state.displayValue);
  if (isNaN(value)) return state;
  return { ...state, displayValue: formatResult(value / 100) };
}

/**
 * Perform an arithmetic calculation.
 * @param {number} a
 * @param {number} b
 * @param {string} op - '+' | '-' | '*' | '/'
 * @returns {number}
 */
function calculate(a, b, op) {
  switch (op) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/':
      if (b === 0) return NaN;
      return a / b;
    default:
      return b;
  }
}

/**
 * Format a numeric result for display.
 * @param {number} value
 * @returns {string}
 */
function formatResult(value) {
  if (!isFinite(value) || isNaN(value)) return 'Error';

  const str = String(value);
  if (str.length <= MAX_DISPLAY_LENGTH) return str;

  // Fall back to exponential notation for very long numbers
  return value.toPrecision(10).replace(/\.?0+$/, '');
}

module.exports = {
  createState,
  inputDigit,
  handleOperator,
  handleEquals,
  handleClear,
  handleBackspace,
  handleToggleSign,
  handlePercent,
  calculate,
  formatResult,
};
