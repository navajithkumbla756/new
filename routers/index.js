const express = require('express');
const router = express.Router();
const multer = require('multer');
const auth = require('../../libs/auth');
const Post = require('../../models/Post');
const Like = require('../../models/like');
const Comment = require('../../models/comment');

// 1. Configure Multer Disk Storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Make sure a folder named 'uploads' exists in your project root
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 } // 2MB file limit
});

// 2. IMAGE UPLOAD ROUTE
// Because app.js mounts this file at '/post', this becomes 'POST /post/upload'
router.post('/upload', auth.isLoggedIn, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    // Generate the full URL path so the frontend can display it
    const fileUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    
    return res.status(200).json({ 
      message: "Uploaded successfully", 
      url: fileUrl 
    });
  } catch (err) {
    console.error("Upload route error:", err);
    return res.status(500).json({ message: "Server upload error", error: err.message });
  }
});

// --- GET ALL POSTS (/post/list) ---
router.get('/list', auth.isLoggedIn, async (req, res) => {
    try {
        let page = parseInt(req.query.page, 10) || 0;
        let limit = parseInt(req.query.limit, 10) || 10;

        const posts = await Post.find()
            .sort({ createdAt: -1 })
            .skip(page * limit)
            .limit(limit)
            .populate('postedBy', 'username fullName');

        return res.status(200).json({
            count: posts.length,
            page: page,
            posts: posts
        });
    } catch (err) {
        console.error("Fetch Error:", err);
        return res.status(500).json({ message: "Error fetching posts", error: err.message });
    }
});

// --- CREATE POST (/post/create) ---
router.post("/create", auth.isLoggedIn, async (req, res) => {
    try {
        const { contentLink, contentType, description } = req.body;
        if (!req.user || !req.user._id) {
            return res.status(401).json({ message: "User not authenticated" });
        }

        const newPost = await Post.create({
            contentLink,
            contentType,
            description,
            postedBy: req.user._id
        });
        return res.status(201).json({ message: "Post created!", post: newPost });
    } catch (err) {
        return res.status(500).json({ message: "Failed to create post", error: err.message });
    }
});

// --- TOGGLE LIKE (/post/like/toggle/:postId) ---
router.post('/like/toggle/:postId', auth.isLoggedIn, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        const postExists = await Post.findById(postId);
        if (!postExists) {
            return res.status(404).json({ message: "Post not found" });
        }

        const existingLike = await Like.findOne({ post: postId, user: userId });

        if (existingLike) {
            await Like.findByIdAndDelete(existingLike._id);
            await Post.findByIdAndUpdate(postId, { $inc: { likesCount: -1 } });
            return res.status(200).json({ message: "Post unliked successfully", liked: false });
        } else {
            await Like.create({ post: postId, user: userId });
            await Post.findByIdAndUpdate(postId, { $inc: { likesCount: 1 } });
            return res.status(200).json({ message: "Post liked successfully", liked: true });
        }
    } catch (err) {
        console.error("Toggle Like Error:", err);
        if (err.name === 'CastError') {
            return res.status(400).json({ message: "Invalid Post ID format" });
        }
        return res.status(500).json({ message: "Server error" });
    }
});

// --- REMOVE LIKE EXPLICITLY (/post/like/:postId) ---
router.delete('/like/:postId', auth.isLoggedIn, async (req, res) => {
    try {
        const { postId } = req.params;
        const userId = req.user._id;

        const existingLike = await Like.findOne({ post: postId, user: userId });
        if (!existingLike) {
            return res.status(400).json({ message: "You haven't liked this post yet" });
        }

        await Like.findByIdAndDelete(existingLike._id);
        await Post.findByIdAndUpdate(postId, { $inc: { likesCount: -1 } });

        return res.status(200).json({ message: "Like removed successfully", liked: false });
    } catch (err) {
        console.error("Delete Like Error:", err);
        if (err.name === 'CastError') {
            return res.status(400).json({ message: "Invalid Post ID format" });
        }
        return res.status(500).json({ message: "Server error" });
    }
});

// --- COMMENT ON A POST (/post/comment/:postId) ---
router.post('/comment/:postId', auth.isLoggedIn, async (req, res) => {
    try {
        const { postId } = req.params;
        const { content } = req.body;
        const userId = req.user._id;

        if (!content || content.trim() === "") {
            return res.status(400).json({ message: "Comment content is required" });
        }

        const post = await Post.findById(postId);
        if (!post) {
            return res.status(404).json({ message: "Post not found" });
        }

        const newComment = await Comment.create({
            post: postId,
            commentedBy: userId,
            content: content.trim()
        });

        await Post.findByIdAndUpdate(postId, { $inc: { commentsCount: 1 } });

        return res.status(201).json({ message: "Comment added successfully", comment: newComment });
    } catch (err) {
        console.error("Comment Error:", err);
        if (err.name === 'CastError') {
            return res.status(400).json({ message: "Invalid Post ID format" });
        }
        return res.status(500).json({ message: "Server error", error: err.message });
    }
});

// --- LIST COMMENTS (/post/comment/list/:postId) ---
router.get('/comment/list/:postId', auth.isLoggedIn, async (req, res) => {
    try {
        const { postId } = req.params;

        const postExists = await Post.findById(postId);
        if (!postExists) {
            return res.status(404).json({ message: "Post not found" });
        }

        const comments = await Comment.find({ post: postId })
            .populate('commentedBy', 'username fullName') 
            .sort({ createdAt: -1 });

        return res.status(200).json({
            count: comments.length,
            comments: comments
        });
    } catch (err) {
        console.error("Fetch Comments Error:", err);
        if (err.name === 'CastError') {
            return res.status(400).json({ message: "Invalid Post ID format" });
        }
        return res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;