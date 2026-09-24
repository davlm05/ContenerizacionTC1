import { Response, NextFunction } from 'express';
import {
  requireRole,
  AuthenticatedRequest
} from '../../src/middleware/auth';

function createMockResponse(): Response {
  const res = {} as Response;

  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);

  return res;
}

describe('requireRole', () => {

  test('devuelve 401 cuando no hay usuario autenticado', () => {
    const req = {} as AuthenticatedRequest;
    const res = createMockResponse();
    const next = jest.fn() as NextFunction;

    const middleware = requireRole('admin');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });


  test('devuelve 403 cuando el usuario no tiene el rol admin', () => {
    const req = {
      user: {
        sub: '123',
        roles: ['user']
      }
    } as AuthenticatedRequest;

    const res = createMockResponse();
    const next = jest.fn() as NextFunction;

    const middleware = requireRole('admin');

    middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });


  test('permite continuar cuando el usuario tiene el rol admin', () => {
    const req = {
      user: {
        sub: '123',
        roles: ['user', 'admin']
      }
    } as AuthenticatedRequest;

    const res = createMockResponse();
    const next = jest.fn() as NextFunction;

    const middleware = requireRole('admin');

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

});