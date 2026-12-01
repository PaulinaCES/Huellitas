import type { NextFunction, Request, RequestHandler, Response } from 'express'

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export function badRequest(message: string): never {
  throw new HttpError(400, message)
}

export function unauthorized(message = 'Debes iniciar sesión para continuar'): never {
  throw new HttpError(401, message)
}

export function forbidden(message = 'No tienes permisos para realizar esta acción'): never {
  throw new HttpError(403, message)
}

export function notFound(message = 'No se encontró el recurso solicitado'): never {
  throw new HttpError(404, message)
}

export function conflict(message: string): never {
  throw new HttpError(409, message)
}

export function asyncHandler(handler: (req: Request, res: Response, next: NextFunction) => unknown): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next)
  }
}
