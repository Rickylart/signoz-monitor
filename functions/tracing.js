import { trace, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('express-api');

/**
 * Wraps a synchronous or async function in an OpenTelemetry span.
 *
 * @param {string} spanName - Name of the span shown in SigNoz.
 * @param {Record<string, unknown>} attributes - Attributes set before the fn runs.
 * @param {(span: import('@opentelemetry/api').Span) => unknown} fn - The work to trace.
 *   Receives the active span so extra attributes can be added inside.
 * @returns {Promise<unknown>} Resolves with fn's return value.
 */
async function withSpan(spanName, attributes, fn) {
  const span = tracer.startSpan(spanName);

  try {
    for (const [key, value] of Object.entries(attributes)) {
      span.setAttribute(key, value);
    }

    const result = await fn(span);

    span.setStatus({ code: SpanStatusCode.OK });
    return result;
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
    throw err;
  } finally {
    span.end();
  }
}

export { withSpan };
