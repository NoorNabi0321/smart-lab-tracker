import rateLimit from 'express-rate-limit';

export const apiLimiter = rateLimit({
  windowMs:       15 * 60 * 1000,
  max:            200,
  message:        { success: false, error: 'Too many requests, slow down' },
  standardHeaders:true,
  legacyHeaders:  false,
});

export const authLimiter = rateLimit({
  windowMs:       15 * 60 * 1000,
  max:            20,
  message:        { success: false, error: 'Too many login attempts, try again later' },
  standardHeaders:true,
  legacyHeaders:  false,
});