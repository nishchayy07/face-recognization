const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const axios = require('axios');
const fs = require('fs');
const FormData = require('form-data');

const app = express();
const PORT = process.env.PORT || 3001;
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8001';

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// DB Setup
const db = new sqlite3.Database('./database.sqlite', (err) => {
    if (err) console.error('Error opening database', err);
    else {
        console.log('Connected to SQLite');
        db.serialize(() => {
            db.run(`CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                date TEXT
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS photos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_id INTEGER,
                filename TEXT NOT NULL,
                FOREIGN KEY(event_id) REFERENCES events(id)
            )`);
            db.run(`CREATE TABLE IF NOT EXISTS face_encodings (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                photo_id INTEGER,
                encoding TEXT NOT NULL,
                FOREIGN KEY(photo_id) REFERENCES photos(id)
            )`);
        });
    }
});

// Multer Setup
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname)
});
const upload = multer({ storage });

// API Endpoints
app.get('/', (req, res) => res.json({ status: "Backend is running" }));

// Create Event
app.post('/api/events', (req, res) => {
    const { name, date } = req.body;
    db.run('INSERT INTO events (name, date) VALUES (?, ?)', [name, date], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, name, date });
    });
});

// Upload Photos
app.post('/api/events/:id/upload', upload.array('photos'), async (req, res) => {
    const eventId = req.params.id;
    const files = req.files;
    const results = [];

    for (const file of files) {
        try {
            // 1. Save photo to DB
            const photoId = await new Promise((resolve, reject) => {
                db.run('INSERT INTO photos (event_id, filename) VALUES (?, ?)', [eventId, file.filename], function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                });
            });

            // 2. Send to ML service for indexing
            const formData = new FormData();
            formData.append('file', fs.createReadStream(file.path));

            const mlResponse = await axios.post(`${ML_SERVICE_URL}/extract-faces`, formData, {
                headers: { ...formData.getHeaders() }
            });

            // 3. Save encodings to DB
            for (const face of mlResponse.data.results) {
                db.run('INSERT INTO face_encodings (photo_id, encoding) VALUES (?, ?)', 
                    [photoId, JSON.stringify(face.encoding)]);
            }

            results.push({ photoId, filename: file.filename, faces_found: mlResponse.data.faces_found });
        } catch (error) {
            console.error(`Error processing ${file.filename}:`, error.message);
        }
    }

    res.json({ message: "Upload and indexing complete", results });
});

// Match Face (Guest Flow)
app.post('/api/match-face', upload.single('face'), async (req, res) => {
    const eventId = req.body.eventId;
    const file = req.file;

    if (!file || !eventId) return res.status(400).json({ error: "Missing face or eventId" });

    try {
        // 1. Extract encoding for the guest face
        const formData = new FormData();
        formData.append('file', fs.createReadStream(file.path));

        const guestEncodingResponse = await axios.post(`${ML_SERVICE_URL}/extract-faces`, formData, {
            headers: { ...formData.getHeaders() }
        });

        if (guestEncodingResponse.data.faces_found === 0) {
            fs.unlinkSync(file.path);
            return res.status(400).json({ error: "No face detected in scan" });
        }

        const guestEncoding = guestEncodingResponse.data.results[0].encoding;

        // 2. Get all face encodings for this event
        const dbEncodings = await new Promise((resolve, reject) => {
            db.all(`
                SELECT fe.encoding, p.filename, p.id as photo_id
                FROM face_encodings fe
                JOIN photos p ON fe.photo_id = p.id
                WHERE p.event_id = ?
            `, [eventId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        if (dbEncodings.length === 0) {
            fs.unlinkSync(file.path);
            return res.json({ matches: [] });
        }

        // 3. Compare guest encoding with DB encodings
        const targetEncodings = dbEncodings.map(row => JSON.parse(row.encoding));
        const comparisonResponse = await axios.post(`${ML_SERVICE_URL}/compare-faces`, {
            reference_encoding: guestEncoding,
            target_encodings: targetEncodings
        });

        const matches = [];
        const seenPhotos = new Set();

        comparisonResponse.data.matches.forEach((isMatch, index) => {
            if (isMatch) {
                const photo = dbEncodings[index];
                if (!seenPhotos.has(photo.photo_id)) {
                    matches.push({
                        photo_id: photo.photo_id,
                        url: `/uploads/${photo.filename}`
                    });
                    seenPhotos.add(photo.photo_id);
                }
            }
        });

        // Cleanup guest scan file
        fs.unlinkSync(file.path);

        res.json({ matches });

    } catch (error) {
        console.error("Error matching face:", error.message);
        if (file && fs.existsSync(file.path)) fs.unlinkSync(file.path);
        res.status(500).json({ error: error.message });
    }
});

app.listen(PORT, () => console.log(`Backend server running on port ${PORT}`));
