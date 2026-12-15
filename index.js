const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config/index.js');
const container = require('./di-container');

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json());
app.use(container.globalMiddleware);
app.use(container.responseTimeMiddleware);
app.use(container.auditMiddleware);

app.use('/apis/core/assets/resume', express.static('/app/assets/resume'));
app.use(container.oauthRouter);
app.use(container.registry);
app.use(container.routeNotFoundMiddleware);

app.listen(config.port, () => {
  console.log(`Server successfully started on port ${config.port}`);
});
