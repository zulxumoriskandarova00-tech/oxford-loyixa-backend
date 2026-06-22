const mongoose = require('mongoose');
const { getModel } = require('../config/db');

const QuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String, required: true }],
  correctOption: { type: Number, required: true }, // Index 0-3
  category: { type: String } // e.g. grammar, vocabulary, reading
});

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true },
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String },
  level: { type: String, enum: ['Beginner', 'Elementary', 'Intermediate'], default: 'Beginner' },
  balance: { type: Number, default: 0 },
  earnedMoney: { type: Number, default: 0 },
  completedTests: { type: Number, default: 0 },
  booksRead: { type: Number, default: 0 },
  joinDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['active', 'blocked'], default: 'active' },
  blockExpiresAt: { type: Date, default: null },
  avatar: { type: String, default: 'avatar1' },
  role: { type: String, enum: ['admin', 'student'], default: 'student' },
  loginHistory: [
    {
      date: { type: Date, default: Date.now },
      ip: { type: String }
    }
  ]
}, { timestamps: true });

const BookSchema = new mongoose.Schema({
  title: { type: String, required: true },
  author: { type: String, required: true },
  level: { type: String, enum: ['Beginner', 'Elementary', 'Intermediate'], required: true },
  coverImageUrl: { type: String },
  description: { type: String },
  pages: [{ type: String }], // Array of text paragraphs/pages
  readCount: { type: Number, default: 0 }
}, { timestamps: true });

const TestSchema = new mongoose.Schema({
  title: { type: String, required: true },
  level: { type: String, enum: ['Beginner', 'Elementary', 'Intermediate'], required: true },
  questions: [QuestionSchema]
}, { timestamps: true });

const ReadingPassageSchema = new mongoose.Schema({
  title: { type: String, required: true },
  level: { type: String, enum: ['Beginner', 'Elementary', 'Intermediate'], required: true },
  passageText: { type: String, required: true },
  questions: [QuestionSchema] // Requirements say 25 questions
}, { timestamps: true });

const RewardHistorySchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  amount: { type: Number, required: true },
  source: { type: String, enum: ['test', 'reading'], required: true },
  targetId: { type: String },
  targetTitle: { type: String },
  date: { type: Date, default: Date.now }
});

const ViolationSchema = new mongoose.Schema({
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  warningCount: { type: Number, required: true },
  type: { type: String, default: 'tab_exit' },
  timestamp: { type: Date, default: Date.now },
  actionTaken: { type: String, enum: ['warning', 'blocked'], required: true }
});

const NotificationSchema = new mongoose.Schema({
  message: { type: String, required: true },
  type: { type: String, enum: ['all', 'selected'], default: 'all' },
  recipients: [{ type: String }], // usernames of students
  createdAt: { type: Date, default: Date.now },
  readBy: [{ type: String }] // usernames of students who have read it
});

const SettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'global_settings', unique: true },
  testRewards: {
    Beginner: { type: Number, default: 50 },
    Elementary: { type: Number, default: 100 },
    Intermediate: { type: Number, default: 150 }
  },
  readingReward: { type: Number, default: 5000 },
  minReadingScoreForReward: { type: Number, default: 22 }
});

// Compile and export models using getModel wrapper
module.exports = {
  User: getModel('User', UserSchema),
  Book: getModel('Book', BookSchema),
  Test: getModel('Test', TestSchema),
  ReadingPassage: getModel('ReadingPassage', ReadingPassageSchema),
  RewardHistory: getModel('RewardHistory', RewardHistorySchema),
  Violation: getModel('Violation', ViolationSchema),
  Notification: getModel('Notification', NotificationSchema),
  Settings: getModel('Settings', SettingsSchema)
};
