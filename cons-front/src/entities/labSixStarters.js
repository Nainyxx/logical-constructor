// Подписанные заготовки. В каждом задании студент прокладывает три недостающих проводника.
const gaps = {
  pcIncrement: ['hs1:1', 'S1:0', 'P:0'],
  pcSelect: ['mux1:0', 'mux1:1', 'mux1:2'],
  pcRegister: ['d1:0', 'd1:1', 'Q1:0'],
  writeBit: ['mux0:0', 'mux0:1', 'N0:0'],
  writeWord: ['mux1:0', 'mux1:1', 'mux1:2'],
  writeRegister: ['d1:0', 'd1:1', 'Q1:0'],
  diffBit: ['xor0:0', 'xor0:1', 'E0:0'],
  diffWord: ['or:0', 'or:1', 'CHG:0'],
  diffRegister: ['d1:0', 'd1:1', 'Q1:0'],
}

export function makeStarter(lab, index) {
  const nodes = [], wires = []
  const missing = gaps[lab.tasks[index].check]
  const counter = lab.variant === 1, detector = lab.variant === 3
  const registered = index === 2
  function node(id, typeId, col, row) {
    const label = typeId === 'INPUT' || typeId === 'OUTPUT' ? id : ''
    nodes.push({ id, typeId, label, x: 2400 + col * 216, y: 2580 + row * 108, on: false })
  }
  function wire(fromNodeId, toNodeId, toPort = 0, fromPort = 0) {
    const pin = toNodeId + ':' + toPort
    if (!missing.includes(pin)) wires.push({ id: 'starter:' + pin, fromNodeId, fromPort, toNodeId, toPort })
  }
  function indicator(label, from, col, row, pin = 0) {
    node(label, 'OUTPUT', col, row)
    wire(from, label, 0, pin)
  }
  if (counter) node('EN', 'INPUT', 0, 2)
  if (!detector && (!counter || index > 0)) node(counter ? 'LD' : 'WE', 'INPUT', 0, 5)
  if (registered) node('C', 'INPUT', 0, 6)
  const bits = counter || index > 0 ? [0, 1] : [0]
  for (const bit of bits) {
    const row = bit * 3
    const current = (registered ? 'd' : 'X') + bit
    node(current, registered ? 'D_TRIGGER' : 'INPUT', registered ? 1 : 0, row)
    if (!counter || index > 0) node('A' + bit, 'INPUT', 0, row + 1)
    if (counter) {
      node('hs' + bit, 'HS', 2, row)
      wire(current, 'hs' + bit)
      wire(bit ? 'hs0' : 'EN', 'hs' + bit, 1, bit)
      indicator('S' + bit, 'hs' + bit, 3, row)
      if (bit) indicator('P', 'hs1', 3, row + 1, 1)
    }
    if (detector) {
      node('xor' + bit, 'XOR', 2, row)
      wire(current, 'xor' + bit)
      wire('A' + bit, 'xor' + bit, 1)
      indicator('E' + bit, 'xor' + bit, 3, row)
    } else if (!counter || index > 0) {
      node('mux' + bit, 'MUX2', 3, row + 2)
      wire(counter ? 'hs' + bit : current, 'mux' + bit)
      wire('A' + bit, 'mux' + bit, 1)
      wire(counter ? 'LD' : 'WE', 'mux' + bit, 2)
      indicator('N' + bit, 'mux' + bit, 4, row + 2)
    }
    if (registered) {
      wire((detector ? 'A' : 'mux') + bit, current)
      wire('C', current, 1)
      indicator('Q' + bit, current, 2, row + 1)
    }
  }
  if (detector && bits.length === 2) {
    node('or', 'OR', 3, 2)
    wire('xor0', 'or')
    wire('xor1', 'or', 1)
    indicator('CHG', 'or', 4, 2)
  }
  return { nodes, wires }
}
