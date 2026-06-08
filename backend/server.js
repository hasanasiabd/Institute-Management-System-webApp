const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// ডেটাবেজ কানেকশন
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ims_db'
});

db.connect((err) => {
  if (err) { console.error('Database connection failed: ' + err.stack); return; }
  console.log('Connected to MySQL Database.');
});

// ১. ড্যাশবোর্ড সামারি (নতুন ৪টি কোর্স কার্ড সহ)
app.get('/api/dashboard/summary', (req, res) => {
  const qTotalVisitors = "SELECT COUNT(*) as count FROM visitors";
  const qInterested = "SELECT COUNT(*) as count FROM visitors WHERE status = 'Interested'";
  const qConverted = "SELECT COUNT(*) as count FROM visitors WHERE status = 'Admitted'";
  const qActiveStudents = "SELECT COUNT(*) as count FROM students";
  
  // নতুন ক্যাটাগরি ভিত্তিক কাউন্ট কুয়েরি
  const qOfflinePaid = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Offline' AND course_type = 'Paid'";
  const qOfflineFree = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Offline' AND course_type = 'Free'";
  const qOnlinePaid = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Online' AND course_type = 'Paid'";
  const qOnlineFree = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Online' AND course_type = 'Free'";

  db.query(qTotalVisitors, (err, r1) => {
    db.query(qInterested, (err, r2) => {
      db.query(qConverted, (err, r3) => {
        db.query(qActiveStudents, (err, r4) => {
          db.query(qOfflinePaid, (err, r5) => {
            db.query(qOfflineFree, (err, r6) => {
              db.query(qOnlinePaid, (err, r7) => {
                db.query(qOnlineFree, (err, r8) => {
                  res.json({
                    total_visitors: r1[0].count,
                    interested: r2[0].count,
                    converted: r3[0].count,
                    active_students: r4[0].count,
                    offline_paid: r5[0].count,
                    offline_free: r6[0].count,
                    online_paid: r7[0].count,
                    online_free: r8[0].count
                  });
                });
              });
            });
          });
        });
      });
    });
  });
});

// ২. ভিজিটর তৈরি ও রিট্রিভ
app.post('/api/visitors', (req, res) => {
  const { student_name, whatsapp_number, guardian_number, gender, date_of_birth, current_age, previous_institute, current_occupation, ssc_batch } = req.body;
  const q = `INSERT INTO visitors (student_name, whatsapp_number, guardian_number, gender, date_of_birth, current_age, previous_institute, current_occupation, ssc_batch, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Interested')`;
  db.query(q, [student_name, whatsapp_number, guardian_number, gender, date_of_birth, current_age, previous_institute, current_occupation, ssc_batch], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Visitor added successfully' });
  });
});

app.get('/api/visitors/interested', (req, res) => {
  db.query("SELECT * FROM visitors WHERE status = 'Interested'", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// ৩. স্টুডেন্ট আইডি সিরিয়াল জেনারেটর (NaN ফিক্সড লজিক)
app.get('/api/students/next-id', (req, res) => {
  db.query("SELECT MAX(CAST(SUBSTRING(student_id_number, 4) AS UNSIGNED)) as maxId FROM students", (err, results) => {
    if (err) return res.status(500).json(err);
    let nextId = 260001; 
    if (results[0] && results[0].maxId) {
      nextId = parseInt(results[0].maxId) + 1;
    }
    res.json({ nextId: nextId });
  });
});

// ৪. ভিজিটর থেকে স্টুডেন্ট কনভার্সন
app.post('/api/visitors/convert', (req, res) => {
  const { visitor_id, student_id_number, student_name, whatsapp_number, father_name, course_applied, admission_type, course_type, religion, email, date_of_birth, gender } = req.body;
  
  db.beginTransaction((err) => {
    if (err) return res.status(500).json(err);

    const qStudent = `INSERT INTO students (student_id_number, student_name, whatsapp_number, father_name, course_applied, admission_type, course_type, religion, email, date_of_birth, gender) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(qStudent, [student_id_number, student_name, whatsapp_number, father_name, course_applied, admission_type, course_type, religion, email, date_of_birth, gender], (err, result) => {
      if (err) { return db.rollback(() => res.status(500).json(err)); }

      const qUpdateVisitor = "UPDATE visitors SET status = 'Admitted' WHERE id = ?";
      db.query(qUpdateVisitor, [visitor_id], (err, resUpdate) => {
        if (err) { return db.rollback(() => res.status(500).json(err)); }
        
        db.commit((err) => {
          if (err) { return db.rollback(() => res.status(500).json(err)); }
          res.json({ message: 'Conversion successful', studentId: student_id_number });
        });
      });
    });
  });
});

// ৫. সকল স্টুডেন্ট ডেটা নিয়ে আসা
app.get('/api/students', (req, res) => {
  db.query("SELECT * FROM students ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// 🚀 ৬. কোর্স ম্যানেজমেন্ট API (নতুন যুক্ত করা হয়েছে)
app.get('/api/courses', (req, res) => {
  db.query("SELECT * FROM courses ORDER BY course_name ASC", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/api/courses', (req, res) => {
  const { course_name } = req.body;
  db.query("INSERT INTO courses (course_name) VALUES (?)", [course_name], (err, result) => {
    if (err) {
      if(err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'এই কোর্সটি অলরেডি যুক্ত করা আছে।' });
      return res.status(500).json(err);
    }
    res.json({ id: result.insertId, course_name });
  });
});

app.delete('/api/courses/:id', (req, res) => {
  db.query("DELETE FROM courses WHERE id = ?", [req.params.id], (err, result) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Course deleted successfully' });
  });
});

app.listen(5000, () => console.log('Server is running on port 5000'));