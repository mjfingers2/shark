import { describe, expect, it } from 'vitest'
import { arrangeTestScreenRows } from './split-pane-landing-test-screen'

const testScreen = { id: 'test-screen', label: '테스트 화면' }
const choices = [
  { id: 'test-screen-web', label: '웹' },
  { id: 'test-screen-phone', label: '아이폰' },
  { id: 'test-screen-mac-app', label: '맥 앱' }
]
const ids = (rows: { id: string }[]) => rows.map((row) => row.id)

describe('arrangeTestScreenRows', () => {
  it('shows only the Test Screen row until it is chosen', () => {
    expect(ids(arrangeTestScreenRows(testScreen, choices, { open: false, query: '' }))).toEqual([
      'test-screen'
    ])
  })

  it('reveals Web, iPhone and Mac app once chosen', () => {
    expect(ids(arrangeTestScreenRows(testScreen, choices, { open: true, query: '' }))).toEqual([
      'test-screen',
      'test-screen-web',
      'test-screen-phone',
      'test-screen-mac-app'
    ])
  })

  it('lists matching choices directly while searching', () => {
    expect(ids(arrangeTestScreenRows(testScreen, choices, { open: false, query: '맥' }))).toEqual([
      'test-screen-mac-app'
    ])
    expect(
      ids(arrangeTestScreenRows(testScreen, choices, { open: false, query: '테스트' }))
    ).toEqual(['test-screen-web', 'test-screen-phone', 'test-screen-mac-app'])
  })

  it('hides the row when no screen can open here', () => {
    expect(arrangeTestScreenRows(testScreen, [], { open: true, query: '' })).toEqual([])
  })
})
