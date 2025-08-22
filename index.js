require('dotenv').config();
const express = require('express');
const rateLimiterMiddleware = require('./rateLimiter'); // Now imports the middleware function directly

const app = express();
const PORT = process.env.PORT || 3000;

// Apply the rate limiter middleware globally
app.use(rateLimiterMiddleware);

app.get('/', (req, res) => {
  res.json({ message: 'Hello, World!' });
});

app.get('/test', (req, res) => {
  res.json({ message: 'This is a test route.' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});