require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path'); 
const app = express();

// ====================================================================
// 1. FIXED CORS CONFIGURATION (Handles Preflight Options Cleanly)
// ====================================================================
const corsOptions = {
    origin: 'http://localhost:3000', // Matches your React app origin
    credentials: true,               // Allows your JWT auth tokens/cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 204        // Resolves the "No content available for preflight" error
};

// Apply standard CORS rules across all endpoints
app.use(cors(corsOptions));

// Explicitly handle and return an early response for browser preflight checks
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// ====================================================================
// 2. MIDDLEWARE
// ====================================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve both legacy uploads and new public/images paths statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// ====================================================================
// 3. DATABASE CONNECTION
// ====================================================================
mongoose.connect(process.env.MONGOOSE_DB_CONNECT)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('MongoDB connection error:', err));

// ====================================================================
// 4. ROUTE IMPORTS & MOUNTING (Correct relative paths from root folder)
// ====================================================================
const authRoutes = require('./routers/auth/index');
const profileRoutes = require('./routers/profile/index');
const postRoutes = require('./routers/post/index'); 

app.use('/auth', authRoutes);
app.use('/profile', profileRoutes);
app.use('/', postRoutes); // Mounts /public/images cleanly to the base domain

// Ensure Schema Models are registered inside core process
require('./models/comment'); 
require('./models/like'); 

app.get('/', (req, res) => res.send('Server is alive!'));

// ====================================================================
// 5. START SERVER
// ====================================================================
const PORT = process.env.PORT || 3001; 
app.listen(PORT, () => console.log(`Server running on port: ${PORT}`));