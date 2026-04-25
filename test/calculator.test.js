'use strict';

const {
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
} = require('../src/calculator');

describe('createState', () => {
  test('returns initial state with display "0"', () => {
    const state = createState();
    expect(state.displayValue).toBe('0');
    expect(state.firstOperand).toBeNull();
    expect(state.operator).toBeNull();
    expect(state.waitingForSecond).toBe(false);
  });
});

describe('inputDigit', () => {
  test('replaces leading zero with a digit', () => {
    const state = inputDigit(createState(), '5');
    expect(state.displayValue).toBe('5');
  });

  test('appends digit to existing value', () => {
    let state = inputDigit(createState(), '1');
    state = inputDigit(state, '2');
    expect(state.displayValue).toBe('12');
  });

  test('adds decimal point', () => {
    let state = inputDigit(createState(), '3');
    state = inputDigit(state, '.');
    expect(state.displayValue).toBe('3.');
  });

  test('does not add a second decimal point', () => {
    let state = inputDigit(createState(), '3');
    state = inputDigit(state, '.');
    state = inputDigit(state, '.');
    expect(state.displayValue).toBe('3.');
  });

  test('starts fresh after operator was set', () => {
    let state = inputDigit(createState(), '5');
    state = handleOperator(state, '+');
    state = inputDigit(state, '7');
    expect(state.displayValue).toBe('7');
  });

  test('prepends "0." when decimal pressed while waiting for second operand', () => {
    let state = inputDigit(createState(), '5');
    state = handleOperator(state, '+');
    state = inputDigit(state, '.');
    expect(state.displayValue).toBe('0.');
  });
});

describe('handleOperator', () => {
  test('stores first operand and operator', () => {
    let state = inputDigit(createState(), '8');
    state = handleOperator(state, '+');
    expect(state.firstOperand).toBe(8);
    expect(state.operator).toBe('+');
    expect(state.waitingForSecond).toBe(true);
  });

  test('allows changing operator before entering second operand', () => {
    let state = inputDigit(createState(), '8');
    state = handleOperator(state, '+');
    state = handleOperator(state, '-');
    expect(state.operator).toBe('-');
  });

  test('chains operations: 3 + 4 + becomes 7 +', () => {
    let state = inputDigit(createState(), '3');
    state = handleOperator(state, '+');
    state = inputDigit(state, '4');
    state = handleOperator(state, '+');
    expect(state.displayValue).toBe('7');
    expect(state.firstOperand).toBe(7);
  });
});

describe('handleEquals', () => {
  test('computes addition', () => {
    let state = inputDigit(createState(), '3');
    state = handleOperator(state, '+');
    state = inputDigit(state, '4');
    state = handleEquals(state);
    expect(state.displayValue).toBe('7');
  });

  test('computes subtraction', () => {
    let state = inputDigit(createState(), '9');
    state = handleOperator(state, '-');
    state = inputDigit(state, '4');
    state = handleEquals(state);
    expect(state.displayValue).toBe('5');
  });

  test('computes multiplication', () => {
    let state = inputDigit(createState(), '6');
    state = handleOperator(state, '*');
    state = inputDigit(state, '7');
    state = handleEquals(state);
    expect(state.displayValue).toBe('42');
  });

  test('computes division', () => {
    let state = inputDigit(createState(), '8');
    state = handleOperator(state, '/');
    state = inputDigit(state, '2');
    state = handleEquals(state);
    expect(state.displayValue).toBe('4');
  });

  test('returns "Error" on division by zero', () => {
    let state = inputDigit(createState(), '5');
    state = handleOperator(state, '/');
    state = inputDigit(state, '0');
    state = handleEquals(state);
    expect(state.displayValue).toBe('Error');
  });

  test('does nothing when no operator is set', () => {
    let state = inputDigit(createState(), '5');
    state = handleEquals(state);
    expect(state.displayValue).toBe('5');
  });
});

describe('handleClear', () => {
  test('resets to initial state', () => {
    let state = inputDigit(createState(), '9');
    state = handleOperator(state, '+');
    state = inputDigit(state, '3');
    state = handleClear();
    expect(state).toEqual(createState());
  });
});

describe('handleBackspace', () => {
  test('removes last character', () => {
    let state = inputDigit(createState(), '1');
    state = inputDigit(state, '2');
    state = inputDigit(state, '3');
    state = handleBackspace(state);
    expect(state.displayValue).toBe('12');
  });

  test('resets to "0" when only one character remains', () => {
    let state = inputDigit(createState(), '5');
    state = handleBackspace(state);
    expect(state.displayValue).toBe('0');
  });

  test('resets "Error" to "0"', () => {
    let state = { ...createState(), displayValue: 'Error' };
    state = handleBackspace(state);
    expect(state.displayValue).toBe('0');
  });

  test('does nothing while waiting for second operand', () => {
    let state = inputDigit(createState(), '5');
    state = handleOperator(state, '+');
    const before = state.displayValue;
    state = handleBackspace(state);
    expect(state.displayValue).toBe(before);
  });
});

describe('handleToggleSign', () => {
  test('negates a positive number', () => {
    let state = inputDigit(createState(), '5');
    state = handleToggleSign(state);
    expect(state.displayValue).toBe('-5');
  });

  test('makes a negative number positive', () => {
    let state = { ...createState(), displayValue: '-5' };
    state = handleToggleSign(state);
    expect(state.displayValue).toBe('5');
  });
});

describe('handlePercent', () => {
  test('divides value by 100', () => {
    let state = inputDigit(createState(), '5');
    state = handlePercent(state);
    expect(state.displayValue).toBe('0.05');
  });
});

describe('calculate', () => {
  test('adds two numbers', () => expect(calculate(2, 3, '+')).toBe(5));
  test('subtracts two numbers', () => expect(calculate(10, 4, '-')).toBe(6));
  test('multiplies two numbers', () => expect(calculate(3, 7, '*')).toBe(21));
  test('divides two numbers', () => expect(calculate(15, 3, '/')).toBe(5));
  test('returns NaN for division by zero', () => expect(calculate(5, 0, '/')).toBeNaN());
  test('returns second operand for unknown operator', () => expect(calculate(5, 9, '?')).toBe(9));
});

describe('formatResult', () => {
  test('formats integer result', () => expect(formatResult(42)).toBe('42'));
  test('formats float result', () => expect(formatResult(3.14)).toBe('3.14'));
  test('returns "Error" for NaN', () => expect(formatResult(NaN)).toBe('Error'));
  test('returns "Error" for Infinity', () => expect(formatResult(Infinity)).toBe('Error'));
});
