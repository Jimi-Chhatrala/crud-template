import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/app.error';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const details = err.details || null;

  if (err instanceof AppError) {
    return res.status(statusCode).json({
      status: 'error',
      statusCode,
      message,
      details,
    });
  }

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
    details,
  });
};
