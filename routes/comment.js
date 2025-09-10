import express from 'express';
import Comment from '../models/Comment.js';
import Blog from '../models/Blog.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// POST a comment to a blog
router.post('/blogs/:id/comments', authMiddleware, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog not found' });

    const comment = new Comment({
      content: req.body.content,
      blog: blog._id,
      author: req.user._id,
    });

    await comment.save();
    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET all comments for a blog
router.get('/blogs/:id/comments', async (req, res) => {
  try {
    const comments = await Comment.find({ blog: req.params.id })
      .populate('author', 'username')
      .sort({ createdAt: -1 });
    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
