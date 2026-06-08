const e = require('express');
const mongoose = require('mongoose');
const { Schema } = mongoose;

const followSchema = new Schema({
    followingBy:{ type:mongoose.Types.ObjectId, ref:'User', required:true},
    followingTo:{ type:mongoose.Types.ObjectId, ref:'User', required:true},

    
});

module.exports = mongoose.model('Follow', followSchema)