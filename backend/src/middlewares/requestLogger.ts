import { Request, Response, NextFunction } from 'express';

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const start = Date.now();
  const timestamp = new Date().toISOString();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const logEntry = `[${timestamp}] ${req.method} ${req.path} → ${res.statusCode} (${duration}ms)`;
    if (res.statusCode >= 500) {
      console.error(logEntry);
    } else if (res.statusCode >= 400) {
      console.warn(logEntry);
    } else {
      console.log(logEntry);
    }
  });

  next();
}
