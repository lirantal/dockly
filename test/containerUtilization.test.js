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

test('accepts a previous system CPU counter of zero', () => {
  const first = { ...previous, system_cpu_usage: 0 }
  checkUpdate({ cpu_stats: cpu, precpu_stats: first, memory_stats: memory }, [5, 25])
})

test('renders memory when the system counter has not advanced', () => {
  const unchanged = { ...previous, system_cpu_usage: cpu.system_cpu_usage }
  checkUpdate({ cpu_stats: cpu, precpu_stats: unchanged, memory_stats: memory }, [0, 25])
})

test('renders CPU when the memory limit is zero', () => {
  checkUpdate({ cpu_stats: cpu, precpu_stats: previous, memory_stats: { usage: 1, limit: 0 } }, [10, 0])
})

test('uses per-CPU counters when the daemon does not report online CPUs', () => {
  const legacy = { system_cpu_usage: 200, cpu_usage: { total_usage: 10, percpu_usage: [2, 3, 1, 4] } }
  checkUpdate({ cpu_stats: legacy, precpu_stats: previous, memory_stats: memory }, [20, 25])
})

test('prefers the reported online CPU count over the per-CPU array', () => {
  const current = { ...cpu, cpu_usage: { total_usage: 10, percpu_usage: [2, 3, 1, 4] } }
  checkUpdate({ cpu_stats: current, precpu_stats: previous, memory_stats: memory }, [10, 25])
})

test('keeps the single-CPU fallback when neither CPU count is available', () => {
  const current = { system_cpu_usage: 200, cpu_usage: { total_usage: 10, percpu_usage: [] } }
  checkUpdate({ cpu_stats: current, precpu_stats: previous, memory_stats: memory }, [5, 25])
})
