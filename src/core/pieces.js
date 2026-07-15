const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

const PIECE_COLORS = {
  I: '#7dd3fc',
  O: '#fde68a',
  T: '#d8b4fe',
  S: '#86efac',
  Z: '#fca5a5',
  J: '#93c5fd',
  L: '#fdba74',
};

const BASE_SHAPES = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  O: { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
};

function rotateCW(cells, size) {
  return cells.map(([x, y]) => [size - 1 - y, x]);
}

const ROTATION_STATES = ['0', 'R', '2', 'L'];

function buildStates(type) {
  const { size, cells } = BASE_SHAPES[type];
  const states = {};
  let current = cells;
  for (const state of ROTATION_STATES) {
    states[state] = current;
    current = rotateCW(current, size);
  }
  return { size, states };
}

const PIECE_SHAPES = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, buildStates(type)])
);

const JLSTZ_KICKS = {
  '0R': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  'R0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  'R2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2R': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2L': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  'L2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  'L0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0L': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const I_KICKS = {
  '0R': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  'R0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  'R2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2R': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2L': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  'L2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  'L0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0L': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

function getKicks(type, fromState, toState) {
  if (type === 'O') return [[0, 0]];
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${fromState}${toState}`] ?? [[0, 0]];
}

function nextRotationState(state, direction) {
  const idx = ROTATION_STATES.indexOf(state);
  const delta = direction === 'CW' ? 1 : -1;
  const nextIdx = (idx + delta + ROTATION_STATES.length) % ROTATION_STATES.length;
  return ROTATION_STATES[nextIdx];
}
