const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const pool = require('./db');
const bcrypt = require('bcrypt');

const app = express();
const PORT = 3000;
const saltRounds = 10;

// MIDDLEWARES
app.use(cors({
  origin: ["http://localhost:5173", "http://127.0.0.1:5173"], 
  credentials: true
}));
app.use(bodyParser.json());

// ==========================================
// 1. ZONA DE USUARIOS Y LOGIN (Tabla 'usuario')
// ==========================================

// REGISTRO (Necesario para poder hacer Login después)
app.post('/register', async (req, res) => {
  const { email, contraseña } = req.body;
  
  if (!email || !contraseña) {
    return res.status(400).json({ error: 'Faltan datos' });
  }

  try {
    const hashedPass = await bcrypt.hash(contraseña, saltRounds);
    
    const result = await pool.query(
      'INSERT INTO usuario (email, contraseña) VALUES ($1, $2) RETURNING id, email',
      [email, hashedPass]
    );
    
    res.json({ msg: 'Usuario registrado', user: result.rows[0] });
  } catch (err) {
    console.error(err);
    if (err.code === '23505') {
        return res.status(400).json({ error: 'El email ya está registrado' });
    }
    res.status(500).json({ error: err.message });
  }
});

// LOGIN
app.post('/login', async (req, res) => {
  const { email, contraseña } = req.body;
  try {
    // Buscamos en la tabla 'usuario'
    const result = await pool.query('SELECT * FROM usuario WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ msg: 'Usuario no encontrado' });
    }

    const usuarioEncontrado = result.rows[0];
    // Comparamos la contraseña que llega con la encriptada en BD
    const claveValida = await bcrypt.compare(contraseña, usuarioEncontrado.contraseña);

    if (!claveValida) {
      return res.status(401).json({ msg: 'Contraseña incorrecta' });
    }

    res.json({ 
      msg: 'Login exitoso', 
      user: { id: usuarioEncontrado.id, email: usuarioEncontrado.email } 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});


// ==========================================
// 2. CRUD DE PRODUCTOS (Tabla 'productos')
// ==========================================

// CREATE (Crear producto)
app.post('/productos', async (req, res) => {
  const { nombre, descripcion, precio, stock } = req.body;
  try {
    const result = await pool.query(
      'INSERT INTO productos (nombre, descripcion, precio, stock) VALUES ($1, $2, $3, $4) RETURNING *',
      [nombre, descripcion, precio, stock]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// READ ALL (Leer todos los productos)
app.get('/productos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM productos ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// READ ONE (Leer un producto específico)
app.get('/productos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM productos WHERE id = $1', [id]);
    if (result.rows.length === 0) return res.status(404).json({ msg: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE (Actualizar producto)
app.put('/productos/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, descripcion, precio, stock } = req.body;
  try {
    const result = await pool.query(
      'UPDATE productos SET nombre = $1, descripcion = $2, precio = $3, stock = $4 WHERE id = $5 RETURNING *',
      [nombre, descripcion, precio, stock, id]
    );
    
    if (result.rows.length === 0) return res.status(404).json({ msg: 'Producto no encontrado' });
    res.json({ msg: 'Producto actualizado', producto: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE (Eliminar producto)
app.delete('/productos/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM productos WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) return res.status(404).json({ msg: 'Producto no encontrado' });
    res.json({ msg: 'Producto eliminado' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. EXTRAS (Dashboard)
// ==========================================
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    // Contamos productos en lugar de usuarios para el dashboard
    const result = await pool.query('SELECT COUNT(*) AS total FROM productos');
    const total_productos = parseInt(result.rows[0].total, 10);
    
    res.json({
      total_productos,
      mensaje: "Sistema operativo"
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener estadísticas' });
  }
});

app.listen(PORT, () => console.log(`🚀 Servidor listo en http://localhost:${PORT}`));