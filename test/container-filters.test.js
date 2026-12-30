'use strict'

const assert = require('node:assert/strict')
const { test } = require('node:test')
const DockerUtil = require('../src/dockerUtil')

test('listContainers preserves label values alongside other filters', () => {
  const docker = new DockerUtil({
    containerFilters: 'label=color=blue,build=a=b&status=running,paused'
  })
  let filters
  docker.dockerCon.listContainers = (options) => {
    filters = JSON.parse(options.filters)
  }

  docker.listContainers()
  assert.deepEqual(filters, {
    label: ['color=blue', 'build=a=b'],
    status: ['running', 'paused']
  })
})

test('a filter without a separator is rejected before listing containers', () => {
  assert.throws(() => new DockerUtil({ containerFilters: 'status=running&label' }), /expected key=value/)
})

test('a filter with an empty key is rejected before listing containers', () => {
  assert.throws(() => new DockerUtil({ containerFilters: '=running' }), /expected key=value/)
})
