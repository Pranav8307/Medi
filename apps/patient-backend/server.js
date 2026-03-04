require('dotenv').config();
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const { setupWebSocket } = require('./routes/websockets');

const authRoutes = require('./routes/auth');
const appointmentRoutes = require('./routes/appointments');
const prescriptionRoutes = require('./routes/prescriptions');
const diagnosticRoutes = require('./routes/diagnostics');
const aiRoutes = require('./routes/ai');
const voiceRoutes = require('./routes/voice');
const demoRoutes = require('./routes/demo');
const consultationRoutes = require('./routes/consultations');
const publicIntegrationsRoutes = require('./routes/publicIntegrations');

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'mediverse-backend' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/diagnostics', diagnosticRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/voice-command', voiceRoutes);
app.use('/api/demo', demoRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/public/integrations', publicIntegrationsRoutes);

// Connect to database then start server with WebSocket
const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();

    const server = http.createServer(app);
    const io = new Server(server, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      }
    });

    setupWebSocket(io);

    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
