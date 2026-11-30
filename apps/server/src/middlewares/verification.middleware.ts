import { NextFunction, Request, Response } from "express";
import { prisma } from "@puc/storage";
import bcryptjs from "bcryptjs";

export interface CardLocals {
    card: {
        id: number;
        username: string
    }
}

export default async function verification(req: Request, res: Response<unknown, CardLocals>, next: NextFunction): Promise<void> {
    const body: unknown = req.body;
    const credentials = body && typeof body === "object" && !Array.isArray(body)
        ? body as Record<string, unknown>
        : {};
    const { username, password } = credentials;

    if (typeof username !== "string" || !username.trim() || typeof password !== "string" || !password) {
        res.status(400).json({ error: "Username and password are required." });
        return
    }

    const card = await prisma.card.findUnique({
        where: { username: username.trim() },
        select: {
            id: true,
            username: true,
            password: true
        }
    })

    if (!card || !(await bcryptjs.compare(password, card.password))) {
        res.status(401).json({ error: 'Invalid card credentials.' })
        return
    }

    res.locals.card = { id: card.id, username: card.username }

    next()
}
