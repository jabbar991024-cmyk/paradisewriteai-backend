const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Routes
const generateRoutes = require('./routes/generate');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const path = require('path');

app.use('/api/generate', generateRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`PARADISEWRITEAI Backend running on port ${PORT}`);
});
