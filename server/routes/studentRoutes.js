const router = require('express').Router();
const { body, validationResult } = require('express-validator');
const Student = require('../models/Student');
const auth = require('../middleware/authMiddleware');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, message: errors.array()[0].msg });
  next();
};

const studentRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional({ nullable: true }).isEmail().withMessage('Valid email is required'),
  body('marks').optional().isArray().withMessage('Marks must be an array'),
  body('marks.*.subject').optional().trim().notEmpty(),
  body('marks.*.score').optional().isFloat({ min: 0, max: 100 }).withMessage('Mark must be between 0 and 100')
];

// Public create endpoint supports the portfolio/contact-form flow.
// All student read/update/delete operations require a valid JWT.
router.get('/', auth, async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const search = String(req.query.search || '').trim();
    const filter = search ? { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } } : {};
    const sort = req.query.sort === 'marks' ? { 'marks.score': -1 } : { createdAt: -1 };
    const [data, total] = await Promise.all([
      Student.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Student.countDocuments(filter)
    ]);
    res.json({ success: true, data, total, page, limit, totalPages: Math.ceil(total / limit) });
  } catch (error) { next(error); }
});

router.get('/:id', auth, async (req, res, next) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (error) { next(error); }
});

router.post('/', studentRules, validate, async (req, res, next) => {
  try {
    const { name, rollNumber, email, marks, isActive } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Name is required' });
    const student = await Student.create({ name, rollNumber, email, marks, isActive });
    res.status(201).json({ success: true, id: student._id, data: student });
  } catch (error) { next(error); }
});

router.put('/:id', auth, [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').optional({ nullable: true }).isEmail().withMessage('Valid email is required')
], validate, async (req, res, next) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, {
      name: req.body.name, rollNumber: req.body.rollNumber, email: req.body.email,
      marks: req.body.marks || [], enrolledAt: req.body.enrolledAt, isActive: req.body.isActive
    }, { new: true, runValidators: true, overwrite: true });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (error) { next(error); }
});

router.patch('/:id', studentRules, validate, async (req, res, next) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true, runValidators: true });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (error) { next(error); }
});

router.delete('/:id', auth, async (req, res, next) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.status(204).send();
  } catch (error) { next(error); }
});

module.exports = router;
