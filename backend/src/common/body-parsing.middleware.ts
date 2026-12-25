import express from 'express';
import type { Request, Response, NextFunction } from 'express';

/**
 * Express middleware that:
 * - parses application/json + urlencoded for normal routes
 * - captures the RAW body for /webhooks (payment gateway signature verification)
 *   and exposes it on req.rawBody, while still populating req.body as parsed JSON.
 */
export function bodyParsingMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.path.startsWith('/webhooks')) {
    express.raw({ type: 'application/json' })(req, res, (err) => {
      if (err) return next(err);
      const raw = req.body as Buffer;
      req.rawBody = raw ? raw.toString('utf8') : '';
      try {
        req.body = req.rawBody ? JSON.parse(req.rawBody) : {};
      } catch {
        req.body = {};
      }
      next();
    });
  } else {
    express.json()(req, res, (err) => {
      if (err) return next(err);
      express.urlencoded({ extended: true })(req, res, next);
    });
  }
}
