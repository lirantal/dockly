'use strict'

const assert = require('node:assert/strict')
const test = require('node:test')
const ImageList = require('../widgets/images/imageList.widget')

function setup () {
  const table = {
    clearItems () {},
    setData (rows) { this.rows = rows }
  }
  return new ImageList({ grid: { gridLayout: [], gridObj: { set: () => table } } })
}

function image (tags, digests) {
  return { Id: 'sha256:abcde', RepoTags: tags, RepoDigests: digests, Created: 1, Size: 42 }
}

test('shows the repository and tag together for a local image tagged for a private registry', () => {
  const list = setup()
  const rows = list.formatList([image(['example.com:5000/team/my-app:2.0'])])
  assert.deepEqual(rows[1].slice(1, 3), ['example.com:5000/team/my-app', '2.0'])
})

test('finds a pulled image by its tag when the registry has a port', () => {
  const list = setup()
  const rows = list.formatList([
    image(['example.com:5000/team/my-app:2.0'], ['example.com:5000/team/my-app@sha256:abc']),
    image(['alpine:latest'])
  ])
  list.filterList('2.0')
  assert.deepEqual(list.widget.rows, [rows[0], rows[1]])
})

test('takes the name and tag from one reference and falls back to a digest only without tags', () => {
  const list = setup()
  const rows = list.formatList([
    image(null, ['example.com:5000/team/my-app@sha256:abc']),
    image([], []),
    image(['alpine:latest']),
    image(['example.com:5000/team/my-app:stable'], ['mirror/my-app@sha256:abc']),
    image(['[::1]:5000/team/my-app:test'])
  ])
  assert.deepEqual(rows.slice(1).map(row => row.slice(1, 3)), [
    ['example.com:5000/team/my-app', 'none'],
    ['none', 'none'],
    ['alpine', 'latest'],
    ['example.com:5000/team/my-app', 'stable'],
    ['[::1]:5000/team/my-app', 'test']
  ])
})
