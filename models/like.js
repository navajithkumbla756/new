const mongoose = require('mongoose');
const { Schema } = mongoose;

const likeSchema = new Schema({
    // 'post' refers to the ID of the post being liked
    post: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'Post', 
        required: true 
    },
    // 'user' refers to the ID of the person liking it
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true 
    },
    likedAt: { 
        type: Date, 
        default: Date.now // No parentheses here!
    }
});

module.exports = mongoose.model('Like', likeSchema);