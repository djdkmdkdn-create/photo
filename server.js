require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Схема фотографии
const photoSchema = new mongoose.Schema({
  title: { type: String, default: '' },
  caption: { type: String, default: '' },
  imageUrl: { type: String, required: true },
  likes: { type: Number, default: 0 },
  likedBy: [{ type: String }],
  comments: [
    {
      author: String,
      userId: String,
      text: String,
      createdAt: { type: Date, default: Date.now },
    },
  ],
  createdAt: { type: Date, default: Date.now },
});

const Photo = mongoose.model('Photo', photoSchema);

// 1. Получить все фото
app.get('/photos', async (req, res) => {
  try {
    const photos = await Photo.find().sort({ createdAt: -1 });
    res.json(photos);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Добавить фото (из админки после загрузки в Supabase)
app.post('/photos', async (req, res) => {
  try {
    const { title, caption, imageUrl } = req.body;
    const photo = await Photo.create({ title, caption, imageUrl });
    res.status(201).json(photo);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 3. Обновить описание или заголовок
app.patch('/photos/:id', async (req, res) => {
  try {
    const updated = await Photo.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 4. Удалить фото
app.delete('/photos/:id', async (req, res) => {
  try {
    await Photo.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 5. Поставить/убрать лайк
app.post('/photos/:id/like', async (req, res) => {
  try {
    const { userId } = req.body;
    const photo = await Photo.findById(req.params.id);
    if (!photo) return res.status(404).json({ error: 'Not found' });

    if (userId) {
      const idx = photo.likedBy.indexOf(userId);
      if (idx === -1) {
        photo.likedBy.push(userId);
      } else {
        photo.likedBy.splice(idx, 1);
      }
      photo.likes = photo.likedBy.length;
    } else {
      photo.likes += 1;
    }

    await photo.save();
    res.json(photo);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 6. Добавить комментарий
app.post('/photos/:id/comments', async (req, res) => {
  try {
    const { author, userId, text } = req.body;
    const photo = await Photo.findById(req.params.id);
    if (!photo) return res.status(404).json({ error: 'Not found' });

    photo.comments.push({ author, userId, text });
    await photo.save();
    res.status(201).json(photo);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// 7. Удалить комментарий
app.delete('/photos/:id/comments/:commentId', async (req, res) => {
  try {
    const photo = await Photo.findById(req.params.id);
    if (!photo) return res.status(404).json({ error: 'Not found' });

    photo.comments = photo.comments.filter(
      (c) => c._id.toString() !== req.params.commentId
    );
    await photo.save();
    res.json(photo);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => console.error('MongoDB connection error:', err));