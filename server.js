// server.js
require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const logger = require('./logger');
const mailer = require('./mailer');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// initialize mailer (creates Ethereal account if configured)
mailer.initMailer().catch(err => {
  logger.error('Failed to init mailer', err);
});

// simulate a task that may throw based on priority
function maybeFail(priority) {
  if (priority === 'low') {
    if (Math.random() < 0.2) throw new Error('Random low-priority error');
    return 'low ok';
  }
  if (priority === 'medium') {
    if (Math.random() < 0.5) throw new Error('Random medium-priority error');
    return 'medium ok';
  }
  if (priority === 'high') {
    // for demo, always fail
    throw new Error('Simulated HIGH priority failure');
  }
  throw new Error('Unknown priority');
}

// API that triggers errors
// API that triggers errors
app.post('/api/trigger', async (req, res) => {
  const priority = (req.body.priority || 'low').toLowerCase();

  try {
    const result = maybeFail(priority);
    logger.info({
      message: 'Task succeeded',
      priority,
      result,
      time: new Date().toISOString()
    });

    return res.json({ ok: true, result });
  } catch (err) {
    const errObj = {
      message: err.message,
      stack: err.stack,
      priority,
      time: new Date().toISOString()
    };

    if (priority === 'high') {
      // Save into high.log
      logger.error(errObj);

      // Send alert email
      try {
        const { info, preview } = await mailer.sendAlert({
          subject: `[ALERT][HIGH] ${process.env.APP_NAME || 'app'} - ${err.message}`,
          text: `${err.message}\n\n${err.stack}\n\nTime: ${errObj.time}`
        });

        logger.info(`Alert email sent: ${info.messageId}`);
        return res.status(500).json({
          ok: false,
          error: err.message,
          alertPreview: preview // preview only exists in Ethereal mode
        });
      } catch (mailErr) {
        logger.error({
          message: 'Failed to send alert email',
          error: mailErr.message,
          stack: mailErr.stack
        });

        return res.status(500).json({
          ok: false,
          error: err.message,
          alertError: mailErr.message
        });
      }
    }

    if (priority === 'medium') {
      // Save into medium.log
      logger.warn(errObj);
      return res.status(500).json({ ok: false, error: err.message });
    }

    if (priority === 'low') {
      // Save into low.log
      logger.info(errObj);
      return res.status(500).json({ ok: false, error: err.message });
    }
  }
});


// fallback error handler
app.use((err, req, res, next) => {
  logger.error({ message: 'Unhandled error', error: err.message, stack: err.stack });
  res.status(500).send('Internal Server Error');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`);
  console.log(`Server running on http://localhost:${PORT}`);
});
