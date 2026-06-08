const User = require('../models/user'); 
const jwt = require('jsonwebtoken');

module.exports = {
    isLoggedIn: async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                return res.status(401).json({ message: 'No token provided' });
            }

            const token = authHeader.split(' ')[1];
            const decoded = jwt.verify(token, process.env.AUTH_SECRET_KEY);
            
            const userData = await User.findById(decoded.userId).select('fullName username email');

            if (!userData) {
                return res.status(404).json({ message: 'User not found' });
            }

            req.user = userData;
            next();
        } catch (jwtError) {
            console.error("❌ JWT Error:", jwtError.message);
            return res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
        }
    }
};