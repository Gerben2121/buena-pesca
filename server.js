const express = require('express');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// "Base de datos" en memoria
const clientes = {}; // key: qrId, value: { nombre, telefono, puntos, historial }

// REGLAS DEL PROGRAMA
const SOLES_POR_PUNTO = 10;
const PUNTOS_PARA_CEVICHE = 30;

// Crear nuevo cliente
app.post('/api/clientes', (req, res) => {
  const { nombre, telefono } = req.body;

  if (!nombre || !telefono) {
    return res.status(400).json({ error: 'Nombre y teléfono son obligatorios' });
  }

  const qrId = uuidv4();
  clientes[qrId] = {
    nombre,
    telefono,
    puntos: 0,
    historial: [] // { tipo: 'compra'|'canje', descripcion, puntos, fecha }
  };

  res.json({
    qrId,
    nombre,
    telefono,
    puntos: 0
  });
});

// Obtener datos de cliente por qrId
app.get('/api/clientes/:qrId', (req, res) => {
  const { qrId } = req.params;
  const cliente = clientes[qrId];

  if (!cliente) {
    return res.status(404).json({ error: 'Cliente no encontrado' });
  }

  res.json({
    qrId,
    nombre: cliente.nombre,
    telefono: cliente.telefono,
    puntos: cliente.puntos,
    historial: cliente.historial
  });
});

// Registrar consumo (sumar puntos)
app.post('/api/consumo', (req, res) => {
  const { qrId, monto } = req.body;

  if (!qrId || !monto) {
    return res.status(400).json({ error: 'qrId y monto son obligatorios' });
  }

  const cliente = clientes[qrId];
  if (!cliente) {
    return res.status(404).json({ error: 'Cliente no encontrado' });
  }

  const puntosGanados = Math.floor(monto / SOLES_POR_PUNTO);
  cliente.puntos += puntosGanados;
  const registro = {
    tipo: 'compra',
    descripcion: `Consumo de S/ ${monto}`,
    puntos: puntosGanados,
    fecha: new Date().toISOString()
  };
  cliente.historial.push(registro);

  res.json({
    mensaje: 'Consumo registrado',
    puntosGanados,
    puntosActuales: cliente.puntos,
    historial: cliente.historial
  });
});

// Canjear ceviche
app.post('/api/canje', (req, res) => {
  const { qrId } = req.body;

  if (!qrId) {
    return res.status(400).json({ error: 'qrId es obligatorio' });
  }

  const cliente = clientes[qrId];
  if (!cliente) {
    return res.status(404).json({ error: 'Cliente no encontrado' });
  }

  if (cliente.puntos < PUNTOS_PARA_CEVICHE) {
    return res.status(400).json({
      error: `Puntos insuficientes. Necesitas ${PUNTOS_PARA_CEVICHE} puntos para un ceviche gratis`
    });
  }

  cliente.puntos -= PUNTOS_PARA_CEVICHE;
  const registro = {
    tipo: 'canje',
    descripcion: 'Canje de ceviche clásico gratis',
    puntos: -PUNTOS_PARA_CEVICHE,
    fecha: new Date().toISOString()
  };
  cliente.historial.push(registro);

  res.json({
    mensaje: 'Canje exitoso: Ceviche clásico gratis',
    puntosActuales: cliente.puntos,
    historial: cliente.historial
  });
});

// Rutas para servir las páginas
app.get('/cliente', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'cliente.html'));
});

app.get('/panel', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'panel.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor escuchando en http://localhost:${PORT}`);
});
