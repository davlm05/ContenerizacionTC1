
import { Request, Response, NextFunction } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { keycloakConfig } from '../config/keycloak';

const JWKS = createRemoteJWKSet(new URL(keycloakConfig.jwksUri));

export interface AuthenticatedRequest extends Request {
  user?: {
    sub: string;
    email?: string;
    name?: string;
    roles: string[];
  };
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Falta el header de Authorization',
    });
  }

  const token = header.slice(7);

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: keycloakConfig.issuer,
    });

    req.user = {
      sub: payload.sub as string,
      email: payload.email as string,
      name: payload.name as string,
      roles: ((payload.realm_access as any)?.roles as string[]) ?? [],
    };

    next();
  } catch (err) {
	console.error('[AUTH ERROR]', err);
    return res.status(401).json({
      error: 'Token inválido',
	  detail: err instanceof Error ? err.message : String(err),
    });
  }
}

export function requireRole(role: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }

    if (!req.user.roles.includes(role)) {
      return res.status(403).json({
        error: `Se requiere el rol '${role}' para esta operación`,

      });
    }

    next();
  };
}