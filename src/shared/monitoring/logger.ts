import pino from 'pino'
import { normalizeRawError } from '../errors'
import { getConfig } from '../../config'

const { logLevel, logTransport, otelExporterEndpoint, isProduction } = getConfig()

export const baseLogger = pino({
  transport: buildTransport(),
  serializers: {
    error(error) {
      return normalizeRawError(error)
    },
  },
  level: logLevel,
  timestamp: pino.stdTimeFunctions.isoTime,
})

export let logger = baseLogger

export function setLogger(newLogger: pino.Logger) {
  logger = newLogger
}

function buildTransport(): pino.TransportMultiOptions {
  const stdOutTarget: pino.TransportTargetOptions = {
    level: logLevel,
    target: 'pino/file',
    options: {},
  }

  const prettyTarget: pino.TransportTargetOptions = {
    level: logLevel,
    target: 'pino-pretty',
    options: { colorize: true },
  }

  const baseTarget = isProduction ? stdOutTarget : prettyTarget

  if (logTransport === 'otlp' && otelExporterEndpoint) {
    // Cuando configures OpenTelemetry, agrega el transport aqui.
    // Instala pino-opentelemetry-transport y descomenta:
    //
    // const otlpTarget: pino.TransportTargetOptions = {
    //   level: logLevel,
    //   target: 'pino-opentelemetry-transport',
    //   options: {
    //     loggerName: 'nodoen-api',
    //     resourceAttributes: { 'service.name': 'nodoen-api' },
    //     serviceVersion: '1.0.0',
    //   },
    // }
    //
    // return { targets: [baseTarget, otlpTarget] }

    return { targets: [baseTarget] }
  }

  return { targets: [baseTarget] }
}
