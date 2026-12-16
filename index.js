const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config/index.js');
const container = require('./di-container');

const app = express();

// 1. Basic middleware
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(cookieParser());
app.use(express.json());

// 2. Inject global middleware from your DI container
app.use(container.globalMiddleware);
app.use(container.responseTimeMiddleware);
app.use(container.auditMiddleware);

// 3. Serve uploaded resume files from the shared PVC
app.use('/apis/core/assets/resume', express.static('/app/assets/resume'));

// 3b. OAuth authorization server (well-known + /oauth/*, served at the origin root)
app.use(container.oauthRouter);

// 4. Mount your route registry (which handles /health and /apis)
app.use(container.registry);

// 4. Catch-all for 404 Route Not Found
app.use(container.routeNotFoundMiddleware);

app.listen(config.port, () => {
  console.log(`Server successfully started on port ${config.port}`);
});