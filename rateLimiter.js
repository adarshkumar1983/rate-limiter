const { v4: uuidv4 } = require('uuid');

class RateLimiter {
  constructor(options = {}) {
    this.limit = parseInt(options.limit || process.env.RATE_LIMIT || '5', 10);
    this.windowSec = parseInt(options.windowSec || process.env.RATE_WINDOW_SEC || '60', 10);
    this.windowMs = this.windowSec * 1000;
    this.requests = new Map();

    this.cleanupInterval = setInterval(() => {
      const now = Date.now();
      for (let [userId, userRequests] of this.requests.entries()) {
        if (now - userRequests.firstRequestTime > this.windowMs) {
          this.requests.delete(userId);
        }
      }
    }, this.windowMs / 2);
  }

  middleware() {
    return (req, res, next) => {
      let userId = req.headers['x-user-id'];

      if (!userId) {
        userId = uuidv4();
        res.setHeader('X-User-ID', userId);
      }

      const now = Date.now();
      let userRequests = this.requests.get(userId);

      if (!userRequests) {
        userRequests = { count: 0, firstRequestTime: now };
        this.requests.set(userId, userRequests);
      }

      if (now - userRequests.firstRequestTime > this.windowMs) {
        userRequests.count = 0;
        userRequests.firstRequestTime = now;
      }

      userRequests.count++;

      const remaining = Math.max(0, this.limit - userRequests.count);
      const resetAfter = Math.ceil((userRequests.firstRequestTime + this.windowMs - now) / 1000);

      res.setHeader('X-RateLimit-Limit', this.limit);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', resetAfter);

      if (userRequests.count > this.limit) {
        return res.status(429).json({
          error: "rate_limited",
          message: "Too many requests, please try again later."
        });
      }

      next();
    };
  }

  stopCleanup() {
    clearInterval(this.cleanupInterval);
  }
}

const globalRateLimiter = new RateLimiter();
module.exports = globalRateLimiter.middleware();