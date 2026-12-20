import { RequestHandler } from 'express';

export function isMaintenanceModeEnabled(value: string | undefined): boolean {
  if (value === undefined || value === 'false') return false;
  if (value === 'true') return true;
  throw new Error('MAINTENANCE_MODE debe ser "true" o "false"');
}

export function maintenanceMode(enabled: boolean): RequestHandler {
  return (_req, res, next) => {
    if (!enabled) return next();

    res
      .set('Retry-After', '300')
      .status(503)
      .json({ error: 'Sistema temporalmente en mantenimiento. Intenta de nuevo en unos minutos.' });
  };
}
