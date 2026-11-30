    import { Request, Response, NextFunction } from 'express';
    import { prisma } from '@puc/storage';
    import bcryptjs from 'bcryptjs';
    import { CardLocals } from '../middlewares/verification.middleware';
    import { TASTES } from '../tastesConstant';

    const SALT_ROUNDS = 10;

    export async function register(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        const body: unknown = req.body;
        const input = body && typeof body === 'object' && !Array.isArray(body)
            ? body as Record<string, unknown>
            : {};
        const { username: rawUsername, password, tastes } = input;

        if (typeof rawUsername !== 'string' || !rawUsername.trim() || typeof password !== 'string' || !password || !Array.isArray(tastes)) {
            res.status(400).json({ error: 'Username, password, and a tastes array are required.' });
            return;
        }

        const username = rawUsername.trim();
        const tastesMap = new Map<string, { value: string; isPrivate?: boolean }>();

        for (const item of tastes) {
            if (!item || typeof item !== 'object' || Array.isArray(item)) {
                res.status(400).json({ error: 'Each taste must be an object.' });
                return;
            }

            const taste = item as Record<string, unknown>;
            if (typeof taste.title !== 'string' || typeof taste.value !== 'string' || (taste.isPrivate !== undefined && typeof taste.isPrivate !== 'boolean')) {
                res.status(400).json({ error: 'Each taste must have a title, string value, and optional boolean isPrivate.' });
                return;
            }

            tastesMap.set(taste.title, {
                value: taste.value.trim(),
                isPrivate: taste.isPrivate as boolean | undefined
            });
        }

        const missing = TASTES.filter((taste) => taste.isMandatory && !tastesMap.get(taste.title)?.value);
        if (missing.length > 0) {
            res.status(400).json({
                error: 'Missing required taste values.',
                missing: missing.map((taste) => taste.title)
            });
            return;
        }

        const newTastes = TASTES.map((taste) => {
            const currentTaste = tastesMap.get(taste.title);

            return {
                title: taste.title,
                isMandatory: Boolean(taste.isMandatory),
                isPrivate: currentTaste?.isPrivate,
                value: currentTaste?.value
            };
        });

        try {
            const existingCard = await prisma.card.findUnique({ where: { username } });

            if (existingCard) {
                res.status(409).json({ error: 'This username is already in use.' });
                return;
            }

            const hashedPassword = await bcryptjs.hash(password, SALT_ROUNDS);

            const newCard = await prisma.card.create({
                data: {
                    username,
                    password: hashedPassword,
                    tastes: {
                        createMany: {
                            data: newTastes
                        }
                    }
                },
                select: {
                    id: true,
                    username: true,
                    createdAt: true,
                    updatedAt: true,
                    tastes: {
                        orderBy: { id: 'asc' }
                    }
                }
            });

            res.status(201).json({ newCard });
        } catch (error) {
            if (isPrismaUniqueConstraintError(error)) {
                res.status(409).json({ error: 'This username is already in use.' });
                return;
            }
            next(error);
        }
    }

    export async function identify(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        const body: unknown = req.body;
        const input = body && typeof body === 'object' && !Array.isArray(body)
            ? body as Record<string, unknown>
            : {};
        const { username, password } = input;

        if (typeof username !== 'string' || !username.trim() || typeof password !== 'string' || !password) {
            res.status(400).json({ error: 'Username and password are required.' });
            return;
        }

        try {
            const card = await prisma.card.findUnique({
                where: { username: username.trim() },
                select: {
                    id: true,
                    username: true,
                    password: true,
                    tastes: { orderBy: { id: 'asc' } }
                }
            });

            if (!card) {
                res.status(401).json({ error: 'Invalid username or password.' });
                return;
            }

            const isPasswordCorrect = await bcryptjs.compare(password, card.password);

            if (!isPasswordCorrect) {
                res.status(401).json({ error: 'Invalid username or password.' });
                return;
            }

            res.status(200).json({
                message: "You're welcome, sir!",
                card: {
                    id: card.id,
                    username: card.username,
                    tastes: card.tastes
                }
            });
        } catch (error) {
            next(error);
        }
    }

    function isPrismaUniqueConstraintError(error: unknown): boolean {
        return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
    }

    export async function updateTaste(req: Request, res: Response<unknown, CardLocals>): Promise<void> {
        try {
            const tasteId = Number(req.params.tasteId);
            const authenticatedCardId = res.locals.card?.id;

            if (!Number.isInteger(tasteId) || !authenticatedCardId) {
                res.status(400).json({ error: 'Invalid taste id or unauthenticated.' });
                return;
            }

            const taste = await prisma.taste.findFirst({
                where: {
                    id: tasteId,
                    cardId: authenticatedCardId
                },
                select: {
                    id: true,
                    isMandatory: true
                }
            });

            if (!taste) {
                res.status(404).json({ error: 'Taste not found for this card.' });
                return;
            }

            const { value, isPrivate } = req.body as {
                value?: unknown;
                isPrivate?: unknown;
            };

            const dataToUpdate: { value?: string; isPrivate?: boolean } = {};

            if (typeof value === 'string') {
                const trimmed = value.trim();

                if (taste.isMandatory && trimmed.length === 0) {
                    res.status(400).json({ error: 'This field is mandatory and cannot be empty.' });
                    return;
                }

                dataToUpdate.value = trimmed;
            }

            if (typeof isPrivate === 'boolean') {
                dataToUpdate.isPrivate = isPrivate;
            }

            if (Object.keys(dataToUpdate).length === 0) {
                res.status(400).json({ error: 'Provide value or isPrivate to update.' });
                return;
            }

            const updated = await prisma.taste.update({
                where: { id: taste.id },
                data: dataToUpdate
            });

            res.status(200).json(updated);
        } catch (error: unknown) {
            console.error('Error updating taste:', error);
            res.status(500).json({ error: 'Failed to update taste.' });
        }
    }
