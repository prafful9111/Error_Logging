const winston = require('winston');
const { combine, timestamp, printf, errors } = winston.format;

const logFormat = printf(({ timestamp, level, message, stack }) => {
  return `${timestamp} ${level.toUpperCase()}: ${stack || message}`;
});

// ---- Level Filters ----
const filterOnly = (level) =>
  winston.format((info) => {
    return info.level === level ? info : false;
  })();

// ---- Transports ----
const lowTransport = new winston.transports.File({
  filename: 'logs/low.log',
  format: combine(
    filterOnly('info'),
    timestamp(),
    errors({ stack: true }),
    logFormat
  )
});

const mediumTransport = new winston.transports.File({
  filename: 'logs/medium.log',
  format: combine(
    filterOnly('warn'),
    timestamp(),
    errors({ stack: true }),
    logFormat
  )
});

const highTransport = new winston.transports.File({
  filename: 'logs/high.log',
  format: combine(
    filterOnly('error'),
    timestamp(),
    errors({ stack: true }),
    logFormat
  )
});

// Console (shows everything)
const consoleTransport = new winston.transports.Console({
  level: 'debug',
  format: combine(timestamp(), errors({ stack: true }), logFormat)
});

// ---- Logger ----
const logger = winston.createLogger({
  level: 'debug',
  transports: [lowTransport, mediumTransport, highTransport, consoleTransport],
  exceptionHandlers: [
    new winston.transports.File({ filename: 'logs/exceptions.log' })
  ]
});

module.exports = logger;
