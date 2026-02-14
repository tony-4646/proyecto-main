const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// Obtener usuarios
router.get('/', async (req, res) => {
    try {
        const [usuarios] = await pool.query(`
            SELECT u.usuid, u.usuusuario, u.usuactivo, r.rolnombre
            FROM usuarios u
            JOIN roles r ON u.rolid = r.rolid
            ORDER BY u.usuusuario
        `);
        res.json(usuarios);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Obtener un usuario
router.get('/:id', async (req, res) => {
    try {
        const [usuarios] = await pool.query(`
            SELECT u.usuid, u.usuusuario, u.usuactivo, u.rolid, r.rolnombre
            FROM usuarios u
            JOIN roles r ON u.rolid = r.rolid
            WHERE u.usuid = ?
        `, [req.params.id]);

        if (usuarios.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }
        res.json(usuarios[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/roles/lista', async (req, res) => {
    try {
        const [roles] = await pool.query('SELECT rolid, rolnombre FROM roles WHERE rolactivo = 1');
        res.json(roles);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Crear usuario
router.post('/', async (req, res) => {
    try {
        const { usuario, contrasena, rolid } = req.body;

        await pool.query('CALL p_insertar_usuario(?, ?, ?)',
            [usuario, contrasena, rolid]);

        res.status(201).json({ mensaje: 'Usuario creado exitosamente' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'El nombre de usuario ya existe' });
        }
        res.status(500).json({ error: error.message });
    }
});

// Log in
router.post('/login', async (req, res) => {
    try {
        const { usuario, contrasena } = req.body;

        const [rows] = await pool.query('CALL p_login(?, ?)', [usuario, contrasena]);
        const resultado = rows[0];

        if (!resultado || resultado.length === 0) {
            return res.status(401).json({ error: 'Usuario o contraseña incorrectos' });
        }
        res.json({
            mensaje: 'Login exitoso',
            usuario: resultado[0]
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Actualizar usuario
router.put('/:id', async (req, res) => {
    try {
        const {
            contrasena_confirmacion,
            nuevo_usuario,
            nueva_contrasena,
            nuevo_rolid,
            nuevo_activo
        } = req.body;

        const [rows] = await pool.query('CALL p_actualizar_usuario(?, ?, ?, ?, ?, ?)', [
            req.params.id,
            contrasena_confirmacion,
            nuevo_usuario || '',
            nueva_contrasena || '',
            nuevo_rolid || 0,
            nuevo_activo !== undefined ? nuevo_activo : null
        ]);

        const respuesta = rows[0][0];

        if (respuesta.mensaje === 'ERROR') {
            return res.status(401).json({ error: respuesta.detalle });
        }

        res.json({ mensaje: respuesta.detalle });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Recuperar contraseña
router.post('/recuperar/:id', async (req, res) => {
    try {
        const { llave_maestra } = req.body;

        const [rows] = await pool.query('CALL p_recuperar_contrasena(?, ?)',
            [req.params.id, llave_maestra]);

        const resultado = rows[0][0];

        if (resultado.mensaje === 'ERROR') {
            return res.status(403).json({ error: resultado.detalle });
        }

        res.json(resultado);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Desactivar usuario
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('UPDATE usuarios SET usuactivo = 0 WHERE usuid = ?', [req.params.id]);
        res.json({ mensaje: 'Usuario desactivado exitosamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;