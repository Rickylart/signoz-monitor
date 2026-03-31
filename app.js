import './tracer.js'; // MUST be first

import express from 'express';
import { trace, SpanStatusCode } from '@opentelemetry/api';
import { logs, SeverityNumber } from '@opentelemetry/api-logs';
import userRouter from './route/user/index.js';

const app = express();
app.use(express.json());
app.use('/users', userRouter);

const tracer = trace.getTracer('express-api');
const logger = logs.getLogger('express-api');

app.get('/', (req, res) => {
  res.send('Hello SigNoz 🚀');
});

// Hello World route — visible as a named span in SigNoz
app.get('/hello', (req, res) => {
  const span = tracer.startSpan('getting-hello-world');
  try {
    span.setAttribute('http.route', '/hello');
    span.setAttribute('response.message', 'Hello, World!');

    res.json({ message: 'Hello, World!' });

    span.setStatus({ code: SpanStatusCode.OK });
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
    throw err;
  } finally {
    span.end();
  }
});

// POST /add — accepts { a, b }, returns their sum; traceId logged to console + SigNoz
app.post('/add', (req, res) => {
  const span = tracer.startSpan('add-numbers-handler');
  try {
    const a = Number(req.body.a);
    const b = Number(req.body.b);

    if (isNaN(a) || isNaN(b)) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: 'Invalid inputs' });
      return res.status(400).json({ error: 'Both a and b must be valid numbers' });
    }

    const result = a + b;
    const traceId = span.spanContext().traceId;

    console.log(`[TraceId: ${traceId}] ${a} + ${b} = ${result}`);

    logger.emit({
      severityNumber: SeverityNumber.INFO,
      severityText: 'INFO',
      body: `Addition: ${a} + ${b} = ${result}`,
      attributes: {
        traceId,
        'http.route': '/add',
        'addition.a': a,
        'addition.b': b,
        'addition.result': result,
      },
    });

    span.setAttribute('addition.a', a);
    span.setAttribute('addition.b', b);
    span.setAttribute('addition.result', result);
    span.setStatus({ code: SpanStatusCode.OK });

    res.json({ a, b, result });
  } catch (err) {
    span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
    throw err;
  } finally {
    span.end();
  }
});

app.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});