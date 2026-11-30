import { Request, Response, NextFunction } from 'express';

export function error(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    console.error(err);

    const errorStatus = typeof err === 'object' && err !== null
        ? ('status' in err ? err.status : 'statusCode' in err ? err.statusCode : undefined)
        : undefined;
    const status = typeof errorStatus === 'number' && errorStatus >= 400 && errorStatus <= 599
        ? errorStatus
        : 500;

    res.status(status).json({
        error: status < 500 ? 'Invalid request.' : 'Internal server error!'
    });
}
