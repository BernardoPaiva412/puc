import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRouter from './routes/auth.route';
import statusRouter from './routes/status.route';
import { tastesRouter } from './routes/tastes.routes';
import { error } from './middlewares/error.middleware';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use('/api', authRouter);
app.use('/api', tastesRouter);
app.use('/api', statusRouter);

app.use(error);

app.listen(PORT, () => {
    console.log(`App Server Node running on the port http://localhost:${PORT}!`);
});
