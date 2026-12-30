'use strict'
const assert = require('node:assert/strict')
const test = require('node:test')
const ContainerUtilization = require('../widgets/containers/containerUtilization.widget')

function checkUpdate (stats, expected) {
  const renders = []
  const bar = { setData (data) { this.data = data } }
  const widget = new ContainerUtilization({
    grid: { gridLayout: [], gridObj: { set: () => bar } },
    screen: { render: () => renders.push(bar.data) }
  })

  widget.update(stats)
  assert.deepEqual(renders, [{ titles: ['CPU', 'Memory'], data: expected }])
}

const cpu = { cpu_usage: { total_usage: 10 }, system_cpu_usage: 200, online_cpus: 2 }
const previous = { cpu_usage: { total_usage: 5 }, system_cpu_usage: 100 }
const memory = { usage: 1, limit: 4 }

test('renders memory while waiting for a previous CPU sample', () => {
  checkUpdate({ cpu_stats: cpu, precpu_stats: {}, memory_stats: memory }, [0, 25])
})

test('renders CPU when memory stats are unavailable', () => {
  checkUpdate({ cpu_stats: cpu, precpu_stats: previous }, [10, 0])
})

test('accepts a previous container CPU counter of zero', () => {
  const idle = { ...previous, cpu_usage: { total_usage: 0 } }
  checkUpdate({ cpu_stats: cpu, precpu_stats: idle, memory_stats: memory }, [20, 25])
})

test('renders zero for a zero system delta or memory limit', () => {
  checkUpdate({ cpu_stats: cpu, precpu_stats: cpu, memory_stats: { usage: 1, limit: 0 } }, [0, 0])
})
