const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../../models/user'); // Ensure this path is correct
const router = express.Router();

const saltRounds = 10;

// REGISTRATION
router.post('/register', async (req, res) => {
    try {
        const { fullName, username, email, password } = req.body;

        // Basic check for missing fields
        if (!fullName || !username || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Check if user already exists
        let existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(400).json({ message: 'User with this email or username already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, saltRounds);
        
        const newUser = await User.create({ 
            fullName, 
            username, 
            email, 
            password: hashedPassword 
        });

        return res.status(201).json({ 
            message: 'User created successfully',
            userId: newUser._id 
        });
    } catch (error) {
        console.error("Reg Error:", error);
        return res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// LOGIN
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body; // 'email' can be username or email

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ $or: [{ username: email }, { email }] });
        if (!user) {
            return res.status(400).json({ message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Generate Token
        const token = jwt.sign(
            { userId: user._id }, 
            process.env.AUTH_SECRET_KEY, 
            { expiresIn: '1d' }
        );
        
        return res.status(200).json({ 
            message: 'Login successful', 
            token,
            user: { id: user._id, username: user.username }
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ message: 'Login error', error: error.message });
    }
});

module.exports = router;