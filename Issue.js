const mongoose = require('mongoose');

const IssueSchema = new mongoose.Schema({
    category: {
        type: String,
        enum: ['Pothole', 'Garbage', 'Streetlight', 'Water Leakage', 'Illegal Dumping', 'Flooding', 'Road Damage', 'Other', 'Others'],
        required: true
    },
    description: {
        type: String,
        required: true
    },
    location: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true }
    },
    image: {
        type: String,
        default: ''
    },
    status: {
        type: String,
        enum: ['Reported', 'Pending', 'Under Review', 'In Progress', 'Resolved'],
        default: 'Reported'
    },
    priority: {
        type: String,
        enum: ['Low', 'Medium', 'High', 'Critical'],
        default: 'Medium'
    },
    upvotes: {
        type: Number,
        default: 0
    },
    upvotedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    reporter: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Issue', IssueSchema);
