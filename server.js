const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Better CORS configuration
app.use(cors({
  origin: '*',                    // Allow all for local development
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());   // Important: This must come BEFORE routes
app.use(express.static(path.join(__dirname, 'public')));

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'public', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});

const upload = multer({ storage });

// Load data
const dataPath = path.join(__dirname, 'data.json');
let data = fs.existsSync(dataPath) 
  ? JSON.parse(fs.readFileSync(dataPath, 'utf8')) 
  : { visitors: 0, hero: {}, about: {}, experiences: [], messages: [], contactInfo: {} };

function saveData() {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

// ====================== ROUTES ======================

app.get('/api/data', (req, res) => res.json(data));

app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' });
  res.json({ imageUrl: `/uploads/${req.file.filename}` });
});

// Experiences routes (keep as before)
app.post('/api/experiences', (req, res) => { /* your code */ });
app.put('/api/experiences/:id', (req, res) => { /* your code */ });
app.delete('/api/experiences/:id', (req, res) => { /* your code */ });

// Messages - Fixed
app.post('/api/messages', (req, res) => {
  if (!req.body.name || !req.body.email || !req.body.message) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const newMsg = {
    id: Date.now(),
    name: req.body.name,
    email: req.body.email,
    message: req.body.message,
    date: new Date().toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    read: false
  };

  data.messages.unshift(newMsg);
  saveData();
  res.json({ success: true, message: newMsg });
});

// Other message routes
app.patch('/api/messages/:id/read', (req, res) => {
  const msg = data.messages.find(m => m.id == req.params.id);
  if (msg) msg.read = true;
  saveData();
  res.json({ success: true });
});

app.delete('/api/messages/:id', (req, res) => {
  data.messages = data.messages.filter(m => m.id != req.params.id);
  saveData();
  res.json({ success: true });
});

app.post('/api/visitors/increment', (req, res) => {
  data.visitors = (data.visitors || 0) + 1;
  saveData();
  res.json({ visitors: data.visitors });
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
  console.log(`   Admin: http://localhost:${PORT}/admin.html`);
  console.log(`   Portfolio: http://localhost:${PORT}/index.html`);
});