const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { JWT_SECRET, authenticateToken, authorizeRole } = require('../middleware/auth');
const rateLimiter = require('../middleware/rateLimiter');
const { getIo } = require('../utils/socket');
const {
  User,
  Book,
  Test,
  ReadingPassage,
  RewardHistory,
  Violation,
  Notification,
  Settings
} = require('../models/schemas');

// ==========================================
// 1. AUTHENTICATION & PROFILE ROUTES
// ==========================================

// Login endpoint
router.post('/auth/login', rateLimiter(15, 60000), async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: 'Username and password are required.' });
  }

  try {
    // 1. Check for Admin Login
    if (username.toUpperCase() === 'SITORA') {
      if (password === 'SITORATEACHER') {
        let admin = await User.findOne({ username: 'SITORA' });
        if (!admin) {
          // Auto create admin in database if missing
          admin = await User.create({
            name: "Sitora Teacher",
            username: "SITORA",
            password: bcrypt.hashSync("SITORATEACHER", 10),
            role: "admin",
            status: "active"
          });
        }
        
        // Update login history
        const updatedAdmin = await User.findByIdAndUpdate(admin._id || admin.id, {
          $push: { loginHistory: { date: new Date(), ip: req.ip } }
        });

        const token = jwt.sign({ id: admin._id || admin.id, username: 'SITORA', role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
        return res.json({
          token,
          user: {
            id: admin._id || admin.id,
            name: admin.name,
            username: admin.username,
            role: admin.role,
            avatar: admin.avatar,
            level: admin.level,
            status: admin.status
          }
        });
      } else {
        return res.status(401).json({ message: 'Invalid admin credentials.' });
      }
    }

    // 2. Check for Student Login
    const user = await User.findOne({ username });
    if (!user || user.role !== 'student') {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    // Verify password
    const isMatch = bcrypt.compareSync(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid username or password.' });
    }

    // Check if blocked and block expired
    if (user.status === 'blocked') {
      const now = new Date();
      if (user.blockExpiresAt && now > new Date(user.blockExpiresAt)) {
        // Auto unblock
        await User.findByIdAndUpdate(user._id || user.id, {
          status: 'active',
          blockExpiresAt: null
        });
        user.status = 'active';
        user.blockExpiresAt = null;
      } else {
        const expires = user.blockExpiresAt ? new Date(user.blockExpiresAt).toLocaleTimeString() : 'indefinite';
        return res.status(403).json({
          message: `Your account is temporarily blocked. Try again after block expires at ${expires}.`,
          isBlocked: true,
          blockExpiresAt: user.blockExpiresAt
        });
      }
    }

    // Update login history
    await User.findByIdAndUpdate(user._id || user.id, {
      $push: { loginHistory: { date: new Date(), ip: req.ip } }
    });

    const token = jwt.sign({ id: user._id || user.id, username: user.username, role: 'student' }, JWT_SECRET, { expiresIn: '24h' });
    return res.json({
      token,
      user: {
        id: user._id || user.id,
        name: user.name,
        username: user.username,
        phone: user.phone,
        role: user.role,
        avatar: user.avatar,
        level: user.level,
        status: user.status,
        balance: user.balance,
        earnedMoney: user.earnedMoney,
        completedTests: user.completedTests,
        booksRead: user.booksRead,
        joinDate: user.joinDate
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error during login.' });
  }
});

// Get currently logged-in user profile
router.get('/auth/me', authenticateToken, async (req, res) => {
  // Fresh fetch from DB
  const user = await User.findById(req.user._id || req.user.id);
  res.json({
    id: user._id || user.id,
    name: user.name,
    username: user.username,
    phone: user.phone,
    role: user.role,
    avatar: user.avatar,
    level: user.level,
    status: user.status,
    balance: user.balance,
    earnedMoney: user.earnedMoney,
    completedTests: user.completedTests,
    booksRead: user.booksRead,
    joinDate: user.joinDate,
    loginHistory: user.loginHistory
  });
});

// Update profile avatar
router.put('/auth/avatar', authenticateToken, async (req, res) => {
  const { avatar } = req.body;
  if (!avatar) return res.status(400).json({ message: 'Avatar key is required.' });

  try {
    const user = await User.findByIdAndUpdate(req.user._id || req.user.id, { avatar }, { new: true });
    res.json({ message: 'Avatar updated successfully.', avatar: user.avatar });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update avatar.' });
  }
});

// ==========================================
// 2. ADMIN STUDENT MANAGEMENT ROUTES
// ==========================================

// Get all students
router.get('/students', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const students = await User.find({ role: 'student' });
    res.json(students);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch students.' });
  }
});

// Create student
router.post('/students', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { name, username, password, phone, level } = req.body;

  if (!name || !username || !password) {
    return res.status(400).json({ message: 'Name, username, and password are required.' });
  }

  try {
    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(400).json({ message: 'Username is already taken.' });
    }

    const student = await User.create({
      name,
      username,
      password: bcrypt.hashSync(password, 10),
      phone,
      level: level || 'Beginner',
      role: 'student',
      status: 'active'
    });

    res.status(201).json({
      message: 'Student account created successfully.',
      student: {
        id: student._id || student.id,
        name: student.name,
        username: student.username,
        phone: student.phone,
        level: student.level,
        status: student.status,
        joinDate: student.joinDate
      }
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to create student account.' });
  }
});

// Edit student
router.put('/students/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { name, phone, level, balance, password } = req.body;
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (level !== undefined) updates.level = level;
  if (balance !== undefined) updates.balance = Number(balance);
  if (password) updates.password = bcrypt.hashSync(password, 10);

  try {
    const updated = await User.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    
    // Broadcast setting changes if balance or level was updated
    const io = getIo();
    if (io) {
      io.to(updated.username).emit('profile-updated', {
        balance: updated.balance,
        level: updated.level
      });
    }

    res.json({ message: 'Student updated successfully.', student: updated });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update student.' });
  }
});

// Delete student
router.delete('/students/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student) return res.status(404).json({ message: 'Student not found.' });

    await User.deleteOne({ _id: req.params.id });

    // Force disconnect socket
    const io = getIo();
    if (io) {
      io.to(student.username).emit('account-deleted');
    }

    res.json({ message: 'Student deleted successfully.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete student.' });
  }
});

// Manually block student
router.post('/students/:id/block', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { durationHours } = req.body;
  const expiry = new Date(Date.now() + (durationHours || 5) * 60 * 60 * 1000);

  try {
    const student = await User.findByIdAndUpdate(req.params.id, {
      status: 'blocked',
      blockExpiresAt: expiry
    }, { new: true });

    // Live logout or warning broadcast via socket
    const io = getIo();
    if (io) {
      io.to(student.username).emit('account-blocked', {
        reason: `Blocked manually by admin for ${durationHours || 5} hours.`,
        blockExpiresAt: expiry
      });
      // Broadcast to admin room to update dashboard view
      io.to('admins').emit('student-status-changed', { username: student.username, status: 'blocked' });
    }

    res.json({ message: 'Student blocked successfully.', blockExpiresAt: expiry });
  } catch (e) {
    res.status(500).json({ message: 'Failed to block student.' });
  }
});

// Manually unblock student
router.post('/students/:id/unblock', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const student = await User.findByIdAndUpdate(req.params.id, {
      status: 'active',
      blockExpiresAt: null
    }, { new: true });

    const io = getIo();
    if (io) {
      io.to(student.username).emit('account-unblocked');
      io.to('admins').emit('student-status-changed', { username: student.username, status: 'active' });
    }

    res.json({ message: 'Student unblocked successfully.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to unblock student.' });
  }
});

// ==========================================
// 3. BOOKS SECTION ROUTES
// ==========================================

// Get all books
router.get('/books', authenticateToken, async (req, res) => {
  try {
    const books = await Book.find({});
    res.json(books);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch books.' });
  }
});

// Add book
router.post('/books', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { title, author, level, coverImageUrl, description, pages } = req.body;
  if (!title || !author || !level || !pages || !pages.length) {
    return res.status(400).json({ message: 'Title, author, level, and content pages are required.' });
  }

  try {
    const book = await Book.create({ title, author, level, coverImageUrl, description, pages });
    // Notify users
    const io = getIo();
    if (io) {
      io.emit('book-added', book);
    }
    res.status(201).json({ message: 'Book added successfully.', book });
  } catch (e) {
    res.status(500).json({ message: 'Failed to add book.' });
  }
});

// Edit book
router.put('/books/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const updated = await Book.findByIdAndUpdate(req.params.id, req.body, { new: true });
    const io = getIo();
    if (io) {
      io.emit('book-updated', updated);
    }
    res.json({ message: 'Book updated successfully.', book: updated });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update book.' });
  }
});

// Delete book
router.delete('/books/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await Book.deleteOne({ _id: req.params.id });
    const io = getIo();
    if (io) {
      io.emit('book-deleted', { id: req.params.id });
    }
    res.json({ message: 'Book deleted successfully.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete book.' });
  }
});

// Record book completion
router.post('/books/:id/complete', authenticateToken, async (req, res) => {
  try {
    await Book.findByIdAndUpdate(req.params.id, { $inc: { readCount: 1 } });
    const user = await User.findByIdAndUpdate(req.user._id || req.user.id, {
      $inc: { booksRead: 1 }
    }, { new: true });

    res.json({ message: 'Book completion recorded.', booksRead: user.booksRead });
  } catch (e) {
    res.status(500).json({ message: 'Failed to record book completion.' });
  }
});

// ==========================================
// 4. TEST SYSTEM ROUTES
// ==========================================

// Get all tests (shuffles questions if student calls it)
router.get('/tests', authenticateToken, async (req, res) => {
  try {
    const tests = await Test.find({});
    
    // If it's a student, randomize/shuffle questions order
    if (req.user.role === 'student') {
      const randomizedTests = tests.map(test => {
        // Clone test questions and shuffle
        const questions = [...test.questions];
        for (let i = questions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [questions[i], questions[j]] = [questions[j], questions[i]];
        }
        return {
          _id: test._id || test.id,
          title: test.title,
          level: test.level,
          questions: questions.map(q => ({
            _id: q._id || q.id,
            question: q.question,
            options: q.options,
            category: q.category
          })) // Hide correctOption on fetch
        };
      });
      return res.json(randomizedTests);
    }

    res.json(tests);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch tests.' });
  }
});

// Add test
router.post('/tests', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { title, level, questions } = req.body;
  if (!title || !level || !questions || !questions.length) {
    return res.status(400).json({ message: 'Title, level, and questions are required.' });
  }

  try {
    const test = await Test.create({ title, level, questions });
    res.status(201).json({ message: 'Test added successfully.', test });
  } catch (e) {
    res.status(500).json({ message: 'Failed to add test.' });
  }
});

// Edit test
router.put('/tests/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: 'Test updated successfully.', test });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update test.' });
  }
});

// Delete test
router.delete('/tests/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await Test.deleteOne({ _id: req.params.id });
    res.json({ message: 'Test deleted successfully.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete test.' });
  }
});

// Submit test answers and distribute rewards
router.post('/tests/:id/submit', authenticateToken, async (req, res) => {
  const { answers } = req.body; // Array of correct option indices mapped to question ids
  
  if (req.user.status === 'blocked') {
    return res.status(403).json({ message: 'Blocked students cannot submit tests or earn rewards.' });
  }

  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ message: 'Test not found.' });

    // Load rewards settings
    let settings = await Settings.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = { testRewards: { Beginner: 50, Elementary: 100, Intermediate: 150 } };
    }

    const levelReward = settings.testRewards[test.level] || 50;

    let correctCount = 0;
    const totalQuestions = test.questions.length;

    test.questions.forEach((q) => {
      const qIdStr = (q._id || q.id).toString();
      const studentAnswer = answers[qIdStr];
      if (studentAnswer !== undefined && Number(studentAnswer) === q.correctOption) {
        correctCount++;
      }
    });

    // Score proportional reward
    const rewardEarned = Math.round((correctCount / totalQuestions) * levelReward);

    // Update user balance
    const updatedUser = await User.findByIdAndUpdate(req.user._id || req.user.id, {
      $inc: {
        balance: rewardEarned,
        earnedMoney: rewardEarned,
        completedTests: 1
      }
    }, { new: true });

    // Store reward history
    if (rewardEarned > 0) {
      await RewardHistory.create({
        studentId: req.user._id || req.user.id,
        studentName: req.user.name,
        amount: rewardEarned,
        source: 'test',
        targetId: test._id || test.id,
        targetTitle: test.title
      });
    }

    // Broadcast update to admins for live analytics
    const io = getIo();
    if (io) {
      io.to('admins').emit('new-test-submission', {
        studentName: req.user.name,
        testTitle: test.title,
        score: `${correctCount}/${totalQuestions}`,
        reward: rewardEarned
      });
    }

    res.json({
      score: `${correctCount}/${totalQuestions}`,
      correctCount,
      totalQuestions,
      rewardEarned,
      newBalance: updatedUser.balance
    });

  } catch (error) {
    console.error('Test submission error:', error);
    res.status(500).json({ message: 'Failed to process test submission.' });
  }
});

// ==========================================
// 5. READING PRACTICE SECTION ROUTES
// ==========================================

// Get all reading passages
router.get('/readings', authenticateToken, async (req, res) => {
  try {
    const readings = await ReadingPassage.find({});
    
    // Hide correctOption if user is a student
    if (req.user.role === 'student') {
      const sanitizedReadings = readings.map(r => ({
        _id: r._id || r.id,
        title: r.title,
        level: r.level,
        passageText: r.passageText,
        questions: r.questions.map(q => ({
          _id: q._id || q.id,
          question: q.question,
          options: q.options
        }))
      }));
      return res.json(sanitizedReadings);
    }
    
    res.json(readings);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch readings.' });
  }
});

// Get single reading passage
router.get('/readings/:id', authenticateToken, async (req, res) => {
  try {
    const reading = await ReadingPassage.findById(req.params.id);
    if (!reading) return res.status(404).json({ message: 'Reading passage not found.' });

    if (req.user.role === 'student') {
      const sanitizedReading = {
        _id: reading._id || reading.id,
        title: reading.title,
        level: reading.level,
        passageText: reading.passageText,
        questions: reading.questions.map(q => ({
          _id: q._id || q.id,
          question: q.question,
          options: q.options
        }))
      };
      return res.json(sanitizedReading);
    }

    res.json(reading);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch passage.' });
  }
});

// Add reading passage
router.post('/readings', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { title, level, passageText, questions } = req.body;
  if (!title || !level || !passageText || !questions || questions.length !== 25) {
    return res.status(400).json({ message: 'Title, level, passage, and exactly 25 questions are required.' });
  }

  try {
    const passage = await ReadingPassage.create({ title, level, passageText, questions });
    res.status(201).json({ message: 'Reading passage added successfully.', passage });
  } catch (e) {
    res.status(500).json({ message: 'Failed to add reading passage.' });
  }
});

// Edit reading passage
router.put('/readings/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const passage = await ReadingPassage.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: 'Reading passage updated successfully.', passage });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update reading passage.' });
  }
});

// Delete reading passage
router.delete('/readings/:id', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    await ReadingPassage.deleteOne({ _id: req.params.id });
    res.json({ message: 'Reading passage deleted successfully.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to delete reading passage.' });
  }
});

// Submit reading answers
router.post('/readings/:id/submit', authenticateToken, async (req, res) => {
  const { answers } = req.body; // Map of question ids to indices

  if (req.user.status === 'blocked') {
    return res.status(403).json({ message: 'Blocked students cannot submit reading passages or earn rewards.' });
  }

  try {
    const passage = await ReadingPassage.findById(req.params.id);
    if (!passage) return res.status(404).json({ message: 'Reading passage not found.' });

    let settings = await Settings.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = { readingReward: 5000, minReadingScoreForReward: 22 };
    }

    let correctCount = 0;
    const totalQuestions = passage.questions.length;

    passage.questions.forEach((q) => {
      const qIdStr = (q._id || q.id).toString();
      const studentAnswer = answers[qIdStr];
      if (studentAnswer !== undefined && Number(studentAnswer) === q.correctOption) {
        correctCount++;
      }
    });

    const passed = correctCount >= settings.minReadingScoreForReward;
    const rewardEarned = passed ? settings.readingReward : 0;

    // Update student balance
    const updatedUser = await User.findByIdAndUpdate(req.user._id || req.user.id, {
      $inc: {
        balance: rewardEarned,
        earnedMoney: rewardEarned
      }
    }, { new: true });

    // Store reward history
    if (rewardEarned > 0) {
      await RewardHistory.create({
        studentId: req.user._id || req.user.id,
        studentName: req.user.name,
        amount: rewardEarned,
        source: 'reading',
        targetId: passage._id || passage.id,
        targetTitle: passage.title
      });
    }

    // Broadcast to admins
    const io = getIo();
    if (io) {
      io.to('admins').emit('new-reading-submission', {
        studentName: req.user.name,
        readingTitle: passage.title,
        score: `${correctCount}/${totalQuestions}`,
        reward: rewardEarned,
        passed
      });
    }

    res.json({
      score: `${correctCount}/${totalQuestions}`,
      correctCount,
      totalQuestions,
      passed,
      rewardEarned,
      newBalance: updatedUser.balance
    });

  } catch (error) {
    console.error('Reading submit error:', error);
    res.status(500).json({ message: 'Failed to process reading submission.' });
  }
});

// ==========================================
// 6. ANTI-CHEATING VIOLATION TRACKER
// ==========================================

// Report cheating violation (e.g. exit tab / blur event)
router.post('/violations/report', authenticateToken, async (req, res) => {
  if (req.user.role === 'admin') return res.json({ message: 'Admins are exempt.' });

  try {
    const studentId = req.user._id || req.user.id;
    const studentName = req.user.name;

    // Count today's warning counts
    const today = new Date();
    today.setHours(0,0,0,0);
    
    // Find how many violations this user had since midnight
    const recentViolations = await Violation.find({
      studentId,
      timestamp: { $gte: today }
    });

    const warningCount = recentViolations.length + 1;
    let actionTaken = 'warning';
    let blockExpiresAt = null;

    if (warningCount >= 3) {
      // 3rd warning: Auto terminate and Block account for 5 hours
      actionTaken = 'blocked';
      blockExpiresAt = new Date(Date.now() + 5 * 60 * 60 * 1000);

      await User.findByIdAndUpdate(studentId, {
        status: 'blocked',
        blockExpiresAt
      });

      // Broadcast ban instantly to student room so UI responds
      const io = getIo();
      if (io) {
        io.to(req.user.username).emit('account-blocked', {
          reason: 'Exam terminated automatically: Exited exam window 3 times.',
          blockExpiresAt
        });
        io.to('admins').emit('student-status-changed', { username: req.user.username, status: 'blocked' });
      }
    }

    const violation = await Violation.create({
      studentId,
      studentName,
      warningCount,
      type: 'tab_exit',
      actionTaken
    });

    // Notify admins of violation
    const io = getIo();
    if (io) {
      io.to('admins').emit('new-violation-logged', {
        studentName,
        warningCount,
        actionTaken,
        timestamp: violation.timestamp
      });
    }

    res.json({
      message: actionTaken === 'blocked' ? 'Account blocked due to multiple violations.' : 'Warning logged.',
      warningCount,
      actionTaken,
      blockExpiresAt
    });

  } catch (error) {
    console.error('Violation logging error:', error);
    res.status(500).json({ message: 'Failed to log violation.' });
  }
});

// ==========================================
// 7. LEADERBOARD & REWARDS LOGS
// ==========================================

// Global Leaderboard
router.get('/leaderboard', authenticateToken, async (req, res) => {
  try {
    const topEarners = await User.find({ role: 'student' });
    
    // Sort and format in JS for database fallback compatibility
    const formatted = topEarners
      .map(u => ({
        id: u._id || u.id,
        name: u.name,
        username: u.username,
        level: u.level,
        earnedMoney: u.earnedMoney || 0,
        completedTests: u.completedTests || 0,
        avatar: u.avatar
      }))
      .sort((a, b) => b.earnedMoney - a.earnedMoney)
      .slice(0, 10); // Top 10

    res.json(formatted);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch leaderboard.' });
  }
});

// Get user reward logs
router.get('/rewards/history', authenticateToken, async (req, res) => {
  try {
    const logs = await RewardHistory.find({ studentId: req.user._id || req.user.id });
    // Sort descending by date
    const sorted = logs.sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json(sorted);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch reward logs.' });
  }
});

// ==========================================
// 8. NOTIFICATIONS PUSHER
// ==========================================

// Get user notifications
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const notifications = await Notification.find({});
    
    // Filter in-memory for database fallback compatibility
    const filtered = notifications.filter(n => {
      if (n.type === 'all') return true;
      return n.recipients && n.recipients.includes(req.user.username);
    });

    const formatted = filtered.map(n => ({
      _id: n._id || n.id,
      message: n.message,
      createdAt: n.createdAt,
      read: n.readBy && n.readBy.includes(req.user.username)
    }));

    // Sort newest first
    res.json(formatted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch notifications.' });
  }
});

// Create/Send notifications (Admin only)
router.post('/notifications', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { message, type, recipients } = req.body; // type: 'all' | 'selected', recipients: Array of usernames

  if (!message) return res.status(400).json({ message: 'Message is required.' });

  try {
    const notif = await Notification.create({
      message,
      type: type || 'all',
      recipients: recipients || []
    });

    // Broadcast via socket
    const io = getIo();
    if (io) {
      const payload = {
        _id: notif._id || notif.id,
        message: notif.message,
        createdAt: notif.createdAt,
        read: false
      };
      if (notif.type === 'all') {
        io.emit('notification-received', payload);
      } else {
        notif.recipients.forEach(username => {
          io.to(username).emit('notification-received', payload);
        });
      }
    }

    res.status(201).json({ message: 'Notification broadcasted successfully.', notification: notif });
  } catch (e) {
    res.status(500).json({ message: 'Failed to send notification.' });
  }
});

// Mark notification as read
router.post('/notifications/read', authenticateToken, async (req, res) => {
  const { notificationId } = req.body;
  if (!notificationId) return res.status(400).json({ message: 'Notification ID is required.' });

  try {
    await Notification.findByIdAndUpdate(notificationId, {
      $push: { readBy: req.user.username }
    });
    res.json({ message: 'Notification marked as read.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update notification status.' });
  }
});

// ==========================================
// 9. ADMIN ANALYTICS & SETTINGS
// ==========================================

// Analytics dashboard data
router.get('/admin/analytics', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    const students = await User.find({ role: 'student' });
    const totalStudents = students.length;
    const activeStudents = students.filter(s => s.status === 'active').length;
    
    // Reward statistics
    const rewardLogs = await RewardHistory.find({});
    const totalPayout = rewardLogs.reduce((sum, log) => sum + (log.amount || 0), 0);
    const testPayout = rewardLogs.filter(l => l.source === 'test').reduce((sum, l) => sum + l.amount, 0);
    const readingPayout = rewardLogs.filter(l => l.source === 'reading').reduce((sum, l) => sum + l.amount, 0);

    const completedTests = students.reduce((sum, s) => sum + (s.completedTests || 0), 0);
    
    // Violations count
    const violationsCount = await Violation.countDocuments({});

    res.json({
      totalStudents,
      activeStudents,
      blockedStudents: totalStudents - activeStudents,
      completedTests,
      totalPayout,
      testPayout,
      readingPayout,
      violationsCount,
      recentActivity: rewardLogs.slice(-5).map(l => ({
        studentName: l.studentName,
        amount: l.amount,
        source: l.source,
        title: l.targetTitle,
        date: l.date
      })).reverse()
    });

  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch analytics.' });
  }
});

// Get settings
router.get('/admin/settings', authenticateToken, async (req, res) => {
  try {
    let settings = await Settings.findOne({ key: 'global_settings' });
    if (!settings) {
      settings = await Settings.create({
        key: 'global_settings',
        testRewards: { Beginner: 50, Elementary: 100, Intermediate: 150 },
        readingReward: 5000,
        minReadingScoreForReward: 22
      });
    }
    res.json(settings);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch settings.' });
  }
});

// Update settings
router.put('/admin/settings', authenticateToken, authorizeRole('admin'), async (req, res) => {
  const { testRewards, readingReward, minReadingScoreForReward } = req.body;

  try {
    const updated = await Settings.findOneAndUpdate(
      { key: 'global_settings' },
      {
        $set: {
          testRewards,
          readingReward: Number(readingReward),
          minReadingScoreForReward: Number(minReadingScoreForReward)
        }
      },
      { new: true, upsert: true }
    );

    // Broadcast instantly to all users via socket
    const io = getIo();
    if (io) {
      io.emit('settings-updated', updated);
    }

    res.json({ message: 'Settings updated successfully.', settings: updated });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update settings.' });
  }
});

// Reset all rewards
router.post('/admin/settings/reset-rewards', authenticateToken, authorizeRole('admin'), async (req, res) => {
  try {
    // Reset balance and earnedMoney for all student roles in DB
    await User.updateMany({ role: 'student' }, {
      $set: { balance: 0, earnedMoney: 0, completedTests: 0, booksRead: 0 }
    });

    // Clear reward history
    await RewardHistory.deleteMany({});
    
    // Broadcast reset to all connected clients
    const io = getIo();
    if (io) {
      io.emit('rewards-reset');
    }

    res.json({ message: 'All student rewards and histories have been reset.' });
  } catch (e) {
    res.status(500).json({ message: 'Failed to reset rewards.' });
  }
});

module.exports = router;
