const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Issue = require('../models/Issue');
const { protect, authorize } = require('../middleware/auth');

// Setup Multer for Image Uploads
const storage = multer.diskStorage({
    destination(req, file, cb) {
        cb(null, 'uploads/');
    },
    filename(req, file, cb) {
        cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
    }
});

const checkFileType = (file, cb) => {
    const filetypes = /jpg|jpeg|png/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (extname && mimetype) {
        return cb(null, true);
    } else {
        cb(new Error('Images only! (JPG, JPEG, PNG)'));
    }
};

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
    fileFilter: function (req, file, cb) {
        checkFileType(file, cb);
    }
});

// Get all issues (Public feed for Citizens and Authority)
router.get('/', protect, async (req, res) => {
    try {
        const { category, status, priority } = req.query;
        let query = {};
        if (category) query.category = category;
        if (status) query.status = status;
        if (priority) query.priority = priority;

        const issues = await Issue.find(query).populate('reporter', 'name email').sort('-createdAt');
        res.json(issues);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get user's issues (For Citizen)
router.get('/me', protect, authorize('Citizen'), async (req, res) => {
    try {
        const issues = await Issue.find({ reporter: req.user._id }).sort('-createdAt');
        res.json(issues);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get a single issue by ID
router.get('/:id', protect, async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id).populate('reporter', 'name email');
        if (!issue) {
            return res.status(404).json({ message: 'Issue not found' });
        }
        res.json(issue);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Upvote an issue (Citizen only)
router.post('/:id/upvote', protect, authorize('Citizen'), async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) {
            return res.status(404).json({ message: 'Issue not found' });
        }

        const userId = req.user._id;
        
        // Toggle upvote logic
        if (issue.upvotedBy.includes(userId)) {
            issue.upvotedBy = issue.upvotedBy.filter(id => id.toString() !== userId.toString());
            issue.upvotes -= 1;
        } else {
            issue.upvotedBy.push(userId);
            issue.upvotes += 1;
        }

        await issue.save();
        res.json({ upvotes: issue.upvotes, upvotedBy: issue.upvotedBy });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Create new issue (Citizen only)
router.post('/', protect, authorize('Citizen'), (req, res, next) => {
    upload.single('image')(req, res, function (err) {
        if (err instanceof multer.MulterError) {
            // A Multer error occurred when uploading.
            return res.status(400).json({ message: err.message });
        } else if (err) {
            // An unknown error occurred when uploading.
            return res.status(400).json({ message: err.message });
        }
        // Everything went fine.
        next();
    });
}, async (req, res) => {
    try {
        const { category, description, lat, lng, priority } = req.body;
        
        // Handle image path if a file was uploaded
        let imagePath = '';
        if (req.file) {
            imagePath = `http://localhost:5000/uploads/${req.file.filename}`;
        }

        let calculatedPriority = priority || 'Medium';
        if (category === 'Water Leakage') {
            calculatedPriority = 'High';
        }

        const issue = await Issue.create({
            category,
            description,
            location: { lat: Number(lat), lng: Number(lng) }, // Convert to numbers from FormData strings
            image: imagePath,
            priority: calculatedPriority,
            reporter: req.user._id
        });

        res.status(201).json(issue);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Update issue status and/or priority (Authority only)
router.patch('/:id/status', protect, authorize('Authority'), async (req, res) => {
    try {
        const { status, priority } = req.body;
        
        const issue = await Issue.findById(req.params.id);
        if (!issue) {
            return res.status(404).json({ message: 'Issue not found' });
        }

        if (status) issue.status = status;
        if (priority) issue.priority = priority;
        
        await issue.save();

        res.json(issue);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Delete an issue (Authority only)
router.delete('/:id', protect, authorize('Authority'), async (req, res) => {
    try {
        const issue = await Issue.findById(req.params.id);
        if (!issue) {
            return res.status(404).json({ message: 'Issue not found' });
        }
        await issue.deleteOne();
        res.json({ message: 'Issue removed' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
