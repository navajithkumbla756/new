const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ✅ Correct relative paths from routers/post/ subfolder depth positions
const auth = require('../../libs/auth');   
const Post = require('../../models/Post'); // Check if your file name is lowercase 'post' or uppercase 'Post'

// Configure local file storage destination rules
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const targetDir = path.resolve(__dirname, '../../public/images');
    if (!fs.existsSync(targetDir)) {
      fs.mkdirSync(targetDir, { recursive: true });
    }
    cb(null, targetDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/\s+/g, '_')); 
  }
});

const upload = multer({ storage: storage });

// Unified endpoint for React Frontend Form submission
router.post('/public/images', auth.isLoggedIn, upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const fileUrl = `${req.protocol}://${req.get('host')}/images/${req.file.filename}`;
    
    const newPost = new Post({
      contentLink: fileUrl,                  
      user: req.user?._id || req.user?.id,   
      caption: req.body.caption || '',       
    });

    const savedPost = await newPost.save();

    return res.status(200).json({ 
      message: "Uploaded and saved to database successfully", 
      url: fileUrl,
      post: savedPost 
    });
  } catch (err) {
    console.error("Database Transaction Error:", err);
    return res.status(500).json({ message: "Server error", error: err.message });
  }
});

module.exports = router;