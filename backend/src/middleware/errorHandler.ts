import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation error',
      details: err.flatten().fieldErrors,
    });
  }

  const prismaErr = err as { code?: string; meta?: unknown; message?: string };
  if (prismaErr?.code === 'P2002') {
    return res.status(409).json({
      error: 'A record with this unique value already exists.',
      meta: prismaErr.meta,
    });
  }
  if (prismaErr?.code === 'P2025') {
    return res.status(404).json({
      error: 'Requested record was not found.',
    });
  }

  console.error('[API Error]', err);
  return res.status(500).json({
    error: 'Internal server error',
  });
}
