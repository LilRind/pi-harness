import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@sentry/electron/renderer', () => ({ init: vi.fn() }))

import { init } from '@sentry/electron/renderer'
import { initRendererTelemetry } from './telemetry'

const initMock = vi.mocked(init)

describe('renderer telemetry', () => {
  beforeEach(() => {
    initMock.mockClear()
  })

  it('stays a no-op without the sentry flag in the window URL', () => {
    initRendererTelemetry('')
    initRendererTelemetry('?startup=1')
    initRendererTelemetry('?startup=flow&sentry=0')
    expect(initMock).not.toHaveBeenCalled()
  })

  it('initializes renderer capture when main enabled telemetry', () => {
    initRendererTelemetry('?startup=1&sentry=1')
    expect(initMock).toHaveBeenCalledTimes(1)
    expect(initMock).toHaveBeenCalledWith()
  })
})
