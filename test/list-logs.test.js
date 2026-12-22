'use strict'

const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const { PassThrough } = require('node:stream')
const { test } = require('node:test')
const ContainerList = require('../widgets/containers/containerList.widget')

function setup () {
  const table = new EventEmitter()
  table.focus = () => {}
  const list = new ContainerList({
    grid: { gridLayout: [], gridObj: { set: () => table } }
  })
  const requests = []
  const lines = []
  list.setUtilsRepo(new Map([['docker', {
    listContainers: () => {},
    getContainerLogs: (id, cb) => requests.push(cb)
  }]]))
  list.setWidgetsRepo(new Map([['containerLogs', {
    clear: () => { lines.length = 0 },
    update: line => lines.push(line)
  }]]))
  list.init()

  return {
    lines,
    destroy: () => table.emit('destroy'),
    select (id) {
      table.emit('select', { getContent: () => id })
      return requests.shift()
    }
  }
}

test('changing selection closes the previous Docker log stream', () => {
  const { select, lines } = setup()
  const first = new PassThrough()
  const second = new PassThrough()
  select('first')(null, first)
  first.write('old line')
  const next = select('second')
  assert.strictEqual(lines.length, 0)
  next(null, second)
  second.write('new line')
  first.write('late line')
  assert.strictEqual(lines.length, 1)
  assert.match(lines[0], /new line/)
  assert.ok(first.destroyed)
  second.end()
})

test('late responses cannot replace logs even when the same container is reselected', () => {
  const { select, lines } = setup()
  const previous = select('same')
  const current = new PassThrough()
  select('same')(null, current)
  current.write('current line')
  const stale = new PassThrough()
  previous(null, stale)
  assert.strictEqual(lines.length, 1)
  assert.match(lines[0], /current line/)
  assert.ok(stale.destroyed)
  current.end()
})

test('destroying the list closes active and pending log streams', () => {
  const { select, destroy, lines } = setup()
  const pending = select('first')
  const current = new PassThrough()
  select('second')(null, current)
  destroy()
  assert.ok(current.destroyed)
  const late = new PassThrough()
  pending(null, late)
  assert.ok(late.destroyed)
  assert.deepEqual(lines, [])
})

test('destroying the list invalidates the most recent pending request', () => {
  const { select, destroy } = setup()
  const pending = select('first')
  destroy()
  const late = new PassThrough()
  pending(null, late)
  assert.ok(late.destroyed)
})
