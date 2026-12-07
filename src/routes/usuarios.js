import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../database.js';

const router = express.Router();

// CADASTRO
router.post('/cadastro', async (req, res) => {
    try {
        const { nome, email, senha } = req.body;

        if (!nome || !email || !senha) {
            return res.status(400).json({
                erro: 'Preencha todos os campos.'
            });
        }

        const usuarioExiste = await pool.query(
            'SELECT * FROM usuarios WHERE email = $1',
            [email]
        );

        if (usuarioExiste.rows.length > 0) {
            return res.status(409).json({
                erro: 'Email já cadastrado.'
            });
        }

        const senhaHash = await bcrypt.hash(senha, 10);

        const resultado = await pool.query(
            `INSERT INTO usuarios (nome, email, senha)
             VALUES ($1, $2, $3)
             RETURNING id, nome, email`,
            [nome, email, senhaHash]
        );

        res.status(201).json({
            mensagem: 'Usuário cadastrado!',
            usuario: resultado.rows[0]
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno.' });
    }
});

// LOGIN
router.post('/login', async (req, res) => {
    try {
        const { email, senha } = req.body;

        const resultado = await pool.query(
            'SELECT * FROM usuarios WHERE email = $1',
            [email]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).json({
                erro: 'Email ou senha incorretos.'
            });
        }

        const usuario = resultado.rows[0];

        const senhaValida = await bcrypt.compare(
            senha,
            usuario.senha
        );

        if (!senhaValida) {
            return res.status(401).json({
                erro: 'Email ou senha incorretos.'
            });
        }

        const token = jwt.sign(
            { id: usuario.id },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.json({
            mensagem: 'Login realizado!',
            token
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ erro: 'Erro interno.' });
    }
});

// ROTA PROTEGIDA
router.get('/perfil', async (req, res) => {
    try {
        const autorizacao = req.headers.authorization;

        if (!autorizacao || !autorizacao.startsWith('Bearer ')) {
            return res.status(401).json({
                erro: 'Token não informado.'
            });
        }

        const token = autorizacao.split(' ')[1];

        const dados = jwt.verify(token, process.env.JWT_SECRET);

        const resultado = await pool.query(
            'SELECT id, nome, email FROM usuarios WHERE id = $1',
            [dados.id]
        );

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                erro: 'Usuário não encontrado.'
            });
        }

        res.json(resultado.rows[0]);

    } catch (erro) {
        res.status(401).json({
            erro: 'Token inválido ou expirado.'
        });
    }
});

export default router;