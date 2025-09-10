import express from 'express';
import Blog from '../models/Blog.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

// GET /api/blogs?search= - Get all blogs, optionally filtered by search in title or content
router.get('/', async (req, res) => {
  try {
    const searchQuery = req.query.search || '';
    const regex = new RegExp(searchQuery, 'i'); // case-insensitive search

    const blogs = await Blog.find({
      $or: [
        { title: regex },
        { content: regex }
      ],
    }).populate('author', 'username');

    res.json(blogs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/blogs/my - Get blogs of logged-in user
router.get('/my', authMiddleware, async (req, res) => {
  try {
    const userBlogs = await Blog.find({ author: req.user._id }).populate('author', 'username');
    res.json(userBlogs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/blogs - Create new blog (private)
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { title, content } = req.body;
    const blog = new Blog({ title, content, author: req.user._id });
    await blog.save();
    res.status(201).json(blog);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// POST /api/blogs/import - Bulk import blogs (private)
router.post('/import', authMiddleware, async (req, res) => {
  try {
    const blogs = req.body.blogs; // expects array of {title, content}

    if (!Array.isArray(blogs)) {
      return res.status(400).json({ message: 'Blogs should be an array' });
    }

    // Optional: clear all existing blogs before import
    // await Blog.deleteMany();

    const savedBlogs = [];
    for (const blogData of blogs) {
      const blog = new Blog({
        title: blogData.title,
        content: blogData.content,
        author: req.user._id,
      });
      await blog.save();
      savedBlogs.push(blog);
    }

    res.status(201).json({ message: 'Blogs imported successfully', count: savedBlogs.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/blogs/:id - Get single blog by ID
router.get('/:id', async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id).populate('author', 'username');
    if (!blog) return res.status(404).json({ message: 'Blog not found' });
    res.json(blog);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/blogs/:id - Update blog (private, only owner)
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog not found' });
    if (!blog.author.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });

    blog.title = req.body.title;
    blog.content = req.body.content;
    await blog.save();
    res.json(blog);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/blogs/:id - Delete blog (private, only owner)
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) return res.status(404).json({ message: 'Blog not found' });
    if (!blog.author.equals(req.user._id)) return res.status(403).json({ message: 'Forbidden' });

    await blog.deleteOne();
    res.json({ message: 'Blog deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
