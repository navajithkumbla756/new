const mongoose = require('mongoose');
const { Schema } = mongoose;



const commentSchema = new mongoose.Schema({
    post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    commentedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    commentedAt: { type: Date, default: Date.now }
}, { timestamps: true });

// Check this line!
module.exports = mongoose.model('Comment', commentSchema);

