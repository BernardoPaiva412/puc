import { Request, Response } from 'express';
import { prisma } from '@puc/storage';

export default async function getStatus(req: Request, res: Response): Promise<void> {
    let isDBConnected = false;

    try {
        await prisma.$queryRaw`SELECT 1`;
        isDBConnected = true;
    } catch {
        isDBConnected = false;
    }

    res.status(isDBConnected ? 200 : 500).json({
        status: isDBConnected
            ? '"OK!" from TypeScript.'
            : '"Internal Error!" from TypeScript.',
        dBSystem_connected: isDBConnected,
        caller_ip: req.ip,
        timestamp: new Date().toISOString(),
    });
}