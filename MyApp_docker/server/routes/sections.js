import { Router } from 'express';
import Section from '../models/Section.js';

const router = Router();

// GET /api/sections
router.get('/', async (req, res) => {
  try {
    const sections = await Section.find();
    res.json(sections);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/sections
router.post('/', async (req, res) => {
  try {
    const section = new Section({
      name: req.body.name,
      items: req.body.items || []
    });
    const newSection = await section.save();
    res.status(201).json(newSection);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PUT /api/sections/:id
router.put('/:id', async (req, res) => {
  try {
    const updatedSection = await Section.findByIdAndUpdate(
      req.params.id,
      { name: req.body.name, items: req.body.items },
      { new: true, runValidators: true }
    );
    if (!updatedSection) {
      return res.status(404).json({ message: 'Sección no encontrada' });
    }
    res.json(updatedSection);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE /api/sections/:id
router.delete('/:id', async (req, res) => {
  try {
    const section = await Section.findByIdAndDelete(req.params.id);
    if (!section) {
      return res.status(404).json({ message: 'Sección no encontrada' });
    }
    res.json({ message: 'Sección eliminada' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
