'use strict'
const assert = require('node:assert/strict')
const test = require('node:test')
const ContainerStatus = require('../widgets/containers/containerStatus.widget')

function setup () {
  const renders = []
  const gauge = { setStack (stack) { this.stack = stack } }
  const widget = new ContainerStatus({
    grid: { gridLayout: [], gridObj: { set: () => gauge } },
    screen: { render: () => renders.push(gauge.stack) }
  })
  return { widget, renders }
}

test('clears the status gauge when the last container is removed', () => {
  const { widget, renders } = setup()
  widget.update({ Containers: 2, ContainersRunning: 1, ContainersPaused: 0, ContainersStopped: 1 })
  widget.update({ Containers: 0, ContainersRunning: 0, ContainersPaused: 0, ContainersStopped: 0 })
  assert.deepEqual(renders, [[{ percent: 50, stroke: 'green' }, { percent: 50, stroke: 'red' }], []])
})

test('renders running, paused and stopped containers after an empty status', () => {
  const { widget, renders } = setup()
  widget.update({ Containers: 0, ContainersRunning: 0, ContainersPaused: 0, ContainersStopped: 0 })
  widget.update({ Containers: 4, ContainersRunning: 2, ContainersPaused: 1, ContainersStopped: 1 })
  assert.deepEqual(renders, [[], [
    { percent: 50, stroke: 'green' },
    { percent: 25, stroke: 'yellow' },
    { percent: 25, stroke: 'red' }
  ]])
})
