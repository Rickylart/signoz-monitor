import { createLogger, format, transports } from 'winston';

const { combine, timestamp, printf, colorize, errors } = format;
const isProd = process.env.NODE_ENV === 'production';

const consoleFormat = combine(
  colorize(),
  timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  errors({ stack: true }),
  printf(({ level, message, timestamp, stack, ...meta }) => {
    const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `${timestamp} [${level}]: ${stack || message}${extra}`;
  })
);

const jsonFormat = combine(
  timestamp(),
  errors({ stack: true }),
  format.json()
);

const logger = createLogger({
  level: process.env.LOG_LEVEL || (isProd ? 'info' : 'debug'),
  transports: [
    // Production: structured JSON to stdout; Local: colorized human-readable
    new transports.Console({ format: isProd ? jsonFormat : consoleFormat }),
    new transports.File({ filename: 'logs/error.log', level: 'error', format: jsonFormat }),
    new transports.File({ filename: 'logs/combined.log', format: jsonFormat }),
  ],
});

export default logger;
