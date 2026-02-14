const express = require('express');
const router = express.Router();
const pool = require('../config/db');

// =====================================================
// OBTENER TODOS LOS PRODUCTOS (Con Stock Total desde Lotes)
// =====================================================
router.get('/', async (req, res) => {
    try {
        const [productos] = await pool.query(`
            SELECT p.*, 
                   c.catnombre AS categoria_nombre,
                   pr.provnombre AS proveedor_nombre,
                   COALESCE(SUM(l.lotcantidad), 0) AS prodstock -- Calculado desde lotes
            FROM productos p
            LEFT JOIN categorias c ON p.catid = c.catid
            LEFT JOIN proveedores pr ON p.provid = pr.provid
            LEFT JOIN lotes l ON p.prodid = l.prodid -- Unión con lotes
            WHERE p.prodactivo = TRUE
            GROUP BY p.prodid -- Agrupación necesaria para el SUM
            ORDER BY p.prodnombre
        `);
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// OBTENER UN PRODUCTO POR ID (Con Stock Detallado)
// =====================================================
router.get('/:id', async (req, res) => {
    try {
        const [producto] = await pool.query(`
            SELECT p.*, 
                   c.catnombre AS categoria_nombre,
                   pr.provnombre AS proveedor_nombre,
                   COALESCE(SUM(l.lotcantidad), 0) AS prodstock
            FROM productos p
            LEFT JOIN categorias c ON p.catid = c.catid
            LEFT JOIN proveedores pr ON p.provid = pr.provid
            LEFT JOIN lotes l ON p.prodid = l.prodid
            WHERE p.prodid = ?
            GROUP BY p.prodid
        `, [req.params.id]);

        if (producto.length === 0) {
            return res.status(404).json({ error: 'Producto no encontrado' });
        }
        res.json(producto[0]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// BUSCAR PRODUCTOS
// =====================================================
router.get('/buscar/:termino', async (req, res) => {
    try {
        const termino = `%${req.params.termino}%`;
        const [productos] = await pool.query(`
            SELECT p.*, c.catnombre AS categoria_nombre
            FROM productos p
            LEFT JOIN categorias c ON p.catid = c.catid
            WHERE p.prodactivo = TRUE 
              AND (p.prodnombre LIKE ? OR p.prodcodigo LIKE ?)
            ORDER BY p.prodnombre
        `, [termino, termino]);
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// PRODUCTOS CON STOCK BAJO (Lógica de Lotes)
// =====================================================
router.get('/alertas/stock-bajo', async (req, res) => {
    try {
        const [productos] = await pool.query(`
            SELECT p.*, c.catnombre AS categoria_nombre,
                   COALESCE(SUM(l.lotcantidad), 0) AS stock_total
            FROM productos p
            LEFT JOIN categorias c ON p.catid = c.catid
            LEFT JOIN lotes l ON p.prodid = l.prodid
            WHERE p.prodactivo = TRUE
            GROUP BY p.prodid
            HAVING stock_total <= p.prodstockminimo -- Filtro después de sumar
            ORDER BY stock_total ASC
        `);
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// PRODUCTOS PRÓXIMOS A VENCER (Vencimiento desde tabla Lotes)
// =====================================================
router.get('/alertas/proximos-vencer', async (req, res) => {
    try {
        const [productos] = await pool.query(`
            SELECT p.prodnombre, l.lotnumero, l.lotfechavencimiento,
                   DATEDIFF(l.lotfechavencimiento, CURDATE()) AS dias_restantes
            FROM lotes l
            JOIN productos p ON l.prodid = p.prodid
            WHERE l.lotfechavencimiento IS NOT NULL
              AND l.lotfechavencimiento <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
              AND l.lotfechavencimiento >= CURDATE()
              AND l.lotcantidad > 0 -- Solo lotes que aún tienen stock
            ORDER BY l.lotfechavencimiento ASC
        `);
        res.json(productos);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// CREAR PRODUCTO (Sin prodstock en el INSERT)
// =====================================================
router.post('/', async (req, res) => {
    try {
        const {
            catid, provid, codigo, nombre, descripcion,
            precio_compra, precio_venta, stock_minimo
        } = req.body;

        const [result] = await pool.query(`
            INSERT INTO productos 
            (catid, provid, prodcodigo, prodnombre, proddescripcion, 
             prodpreciocompra, prodprecioventa, prodstockminimo)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [catid, provid, codigo, nombre, descripcion,
            precio_compra || 0, precio_venta, stock_minimo || 5]);

        res.status(201).json({
            mensaje: 'Producto creado exitosamente',
            prodid: result.insertId
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'El código de producto ya existe' });
        }
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// ACTUALIZAR PRODUCTO
// =====================================================
router.put('/:id', async (req, res) => {
    try {
        const {
            catid, provid, codigo, nombre, descripcion,
            precio_compra, precio_venta, stock_minimo
        } = req.body;

        await pool.query(`
            UPDATE productos SET
                catid = ?, 
                provid = ?, 
                prodcodigo = ?, 
                prodnombre = ?, 
                proddescripcion = ?, 
                prodpreciocompra = ?, 
                prodprecioventa = ?,
                prodstockminimo = ?
            WHERE prodid = ?
        `, [
            catid, 
            provid, 
            codigo, 
            nombre, 
            descripcion,
            precio_compra, 
            precio_venta, 
            stock_minimo, 
            req.params.id
        ]);

        res.json({ mensaje: 'Producto actualizado exitosamente' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ error: 'El nuevo código ya está en uso por otro producto' });
        }
        res.status(500).json({ error: error.message });
    }
});

// =====================================================
// ELIMINAR PRODUCTO (Soft Delete)
// =====================================================
router.delete('/:id', async (req, res) => {
    try {
        await pool.query('UPDATE productos SET prodactivo = FALSE WHERE prodid = ?', [req.params.id]);
        res.json({ mensaje: 'Producto eliminado exitosamente' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
