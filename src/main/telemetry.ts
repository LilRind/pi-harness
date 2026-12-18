import * as Sentry from '@sentry/electron/main'

/**
 * Fork-only telemetry (branch local/sentry-telemetry): wires the official
 * Sentry Electron SDK to a self-hosted Sentry backend for local diagnostics.
 *
 * Telemetry is enabled solely by the PI_SENTRY_DSN environment variable. When
 * it is unset or blank the SDK is never initialized: no handlers, no caches,
 * no network traffic. Only SDK default auto-capture is used (crashes, uncaught
 * exceptions, unhandled rejections, breadcrumbs); performance tracing stays
 * disabled.
 */

/** Reads the telemetry DSN from the environment. Returns undefined when unset or blank. */
export function resolveSentryDsn(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const dsn = env['PI_SENTRY_DSN']?.trim()
  return dsn ? dsn : undefined
}

/**
 * Initializes Sentry in the main process when PI_SENTRY_DSN is configured.
 * Returns whether telemetry is active. Call at the earliest point of bootstrap.
 */
export function initSentryTelemetry(env: NodeJS.ProcessEnv = process.env): boolean {
  const dsn = resolveSentryDsn(env)
  if (!dsn) return false
  Sentry.init({ dsn, tracesSampleRate: 0 })
  return true
}
