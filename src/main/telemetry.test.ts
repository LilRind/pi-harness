import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@sentry/electron/main', () => ({ init: vi.fn() }))

import * as Sentry from '@sentry/electron/main'
import { initSentryTelemetry, resolveSentryDsn } from './telemetry'

const initMock = vi.mocked(Sentry.init)

describe('main process telemetry', () => {
  beforeEach(() => {
    initMock.mockClear()
  })

  it('leaves the SDK uninitialized when PI_SENTRY_DSN is unset', () => {
    expect(initSentryTelemetry({})).toBe(false)
    expect(initSentryTelemetry({ PI_SENTRY_DSN: '' })).toBe(false)
    expect(initSentryTelemetry({ PI_SENTRY_DSN: '   ' })).toBe(false)
    expect(initMock).not.toHaveBeenCalled()
  })

  it('initializes the SDK with the DSN from the environment', () => {
    const dsn = 'http://test-public-key@127.0.0.1:9999/42'
    expect(initSentryTelemetry({ PI_SENTRY_DSN: `  ${dsn}  ` })).toBe(true)
    expect(initMock).toHaveBeenCalledTimes(1)
    expect(initMock).toHaveBeenCalledWith({ dsn, tracesSampleRate: 0 })
  })

  it('reads a blank value as no telemetry', () => {
    expect(resolveSentryDsn({ PI_SENTRY_DSN: ' \t ' })).toBeUndefined()
    expect(resolveSentryDsn({})).toBeUndefined()
    expect(resolveSentryDsn({ PI_SENTRY_DSN: 'http://kept@127.0.0.1:9999/7' })).toBe(
      'http://kept@127.0.0.1:9999/7'
    )
  })
})
