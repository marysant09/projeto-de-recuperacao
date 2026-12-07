import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import usuariosRoutes from './routes/usuarios.js';

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.use('/usuarios', usuariosRoutes);

app.get('/', (req, res) => {
    res.json({ mensagem: 'API do Sistema de Cozinha funcionando!' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});