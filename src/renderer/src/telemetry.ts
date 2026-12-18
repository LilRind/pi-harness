import { init } from '@sentry/electron/renderer'

/**
 * Fork-only telemetry (branch local/sentry-telemetry): renderer-side Sentry
 * auto-capture. The main process appends `sentry=1` to the renderer URL only
 * when PI_SENTRY_DSN configured telemetry; without the flag this stays a
 * no-op. Renderer events are relayed to Sentry through the main process, so
 * the renderer init carries no DSN itself (per the official Electron SDK
 * docs).
 */
export function initRendererTelemetry(search: string = window.location.search): void {
  if (new URLSearchParams(search).get('sentry') !== '1') return
  init()
}
