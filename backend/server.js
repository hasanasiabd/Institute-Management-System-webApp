const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const axios = require('axios'); // স্পেস টেল এপিআই কল করার জন্য axios প্রয়োজন
require('dotenv').config();
const cloudinary = require('cloudinary').v2; // 👈 ১. ক্লাউডিনারি রিকোয়ার করুন
require('dotenv').config();

const app = express();

// 👈 ২. মিডলওয়্যারগুলো এখানে সেট করুন (সব API-র উপরে)
app.use(cors());
app.use(express.json({ limit: '10mb' })); 
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// 👈 ৩. ক্লাউডিনারি কনফিগারেশন (dotenv এর পরে)
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// ডেটাবেজ কানেকশন
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'ims_db'
});

db.connect((err) => {
  if (err) { 
    console.error('Database connection failed: ' + err.stack); 
    return; 
  }
  console.log('Connected to MySQL Database.');
});

// ==========================================================================
// 🔑 স্পেস টেল (Space Tel) এসএমএস হেল্পার ফাংশন
// ==========================================================================
const SPACE_TEL_API_KEY = "01676758574.e657563d-2bfc-409a-8789-354aa676a3d4";
const SPACE_TEL_SENDER_ID = "8809643331101"; // আপনার প্যানেল থেকে প্রাপ্ত নন-মাস্কিং আইডি

async function sendBulkSMS(numbersArray, textBody) {
  try {
    // মোবাইল নম্বরের ফরম্যাট ঠিক করা (যেমন: 8801XXXXXXXXX)
    const formattedNumbers = numbersArray.map(num => {
      let cleaned = num.trim().replace(/[^0-9]/g, '');
      if (cleaned.startsWith('0')) cleaned = '88' + cleaned;
      if (cleaned.startsWith('1')) cleaned = '880' + cleaned;
      return cleaned;
    }).join(',');

    // বাংলা অক্ষর থাকলে unicode, না থাকলে text সিলেক্ট করার লজিক
    const isBangla = /[\u0980-\u09FF]/.test(textBody);
    const smsType = isBangla ? 'unicode' : 'text';

    const payload = {
      apiKey: SPACE_TEL_API_KEY,
      contactNumbers: formattedNumbers,
      senderId: SPACE_TEL_SENDER_ID,
      textBody: textBody,
      type: smsType
    };

    const response = await axios.post('https://ccs.teamitqan.com/api/SendSMS/shoot', payload);
    return response.data; // সফল হলে এপিআই রেসপন্স রিটার্ন করবে
  } catch (error) {
    console.error("SpaceTel API Error:", error.message);
    throw error;
  }
}

// ==========================================================================
// 🛠️ [নতুন ফিচার] নতুন ব্যাচ ম্যানেজমেন্ট এপিআই রুটস (BATCH MANAGEMENT)
// ==========================================================================

// ১. সব ব্যাচের তালিকা গেট করার API
app.get('/api/batches', (req, res) => {
  const sql = "SELECT * FROM batches ORDER BY id DESC";
  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "ডাটাবেজ থেকে ব্যাচ আনতে সমস্যা হয়েছে।" });
    }
    res.json(results);
  });
});

// ২. নতুন ব্যাচ তৈরি করার API
app.post('/api/batches', (req, res) => {
  const { batch_name } = req.body;
  if (!batch_name) {
    return res.status(400).json({ error: "ব্যাচের নাম দেওয়া আবশ্যক।" });
  }

  const sql = "INSERT INTO batches (batch_name) VALUES (?)";
  db.query(sql, [batch_name.trim()], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: "এই নামের ব্যাচটি ইতিমধ্যে তৈরি করা আছে!" });
      }
      console.error(err);
      return res.status(500).json({ error: "ব্যাচ সংরক্ষণ করতে সমস্যা হয়েছে।" });
    }
    res.status(201).json({ id: result.insertId, batch_name });
  });
});

// ৩. ব্যাচ ডিলিট করার API
app.delete('/api/batches/:id', (req, res) => {
  const batchId = req.params.id;
  const sql = "DELETE FROM batches WHERE id = ?";
  db.query(sql, [batchId], (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "ব্যাচ ডিলিট করতে সমস্যা হয়েছে।" });
    }
    res.json({ message: "ব্যাচটি সফলভাবে ডিলিট করা হয়েছে।" });
  });
});

// ৪. নির্দিষ্ট ব্যাচের বর্তমান স্টুডেন্ট সংখ্যা কাউন্ট করার API (অটো রোল জেনারেটর)
app.get('/api/students/count', (req, res) => {
  const batchName = req.query.batch;
  if (!batchName) return res.status(400).json({ error: "Batch name missing" });

  const sql = "SELECT COUNT(*) AS count FROM students WHERE batch_name = ?";
  db.query(sql, [batchName], (err, results) => {
    if (err) {
      console.error(err);
      return res.status(500).json({ error: "রোল জেনারেট করা সম্ভব হয়নি।" });
    }
    res.json({ count: results[0].count });
  });
});


// ==========================================================================
// ১. ড্যাশবোর্ড সামারি (নতুন ৪টি কোর্স কার্ড সহ)
// ==========================================================================
app.get('/api/dashboard/summary', (req, res) => {
  const qTotalVisitors = "SELECT COUNT(*) as count FROM visitors";
  const qInterested = "SELECT COUNT(*) as count FROM visitors WHERE status = 'Interested'";
  const qConverted = "SELECT COUNT(*) as count FROM visitors WHERE status = 'Admitted'";
  const qActiveStudents = "SELECT COUNT(*) as count FROM students";
  
  const qOfflinePaid = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Offline' AND course_type = 'Paid'";
  const qOfflineFree = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Offline' AND course_type = 'Free'";
  const qOnlinePaid = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Online' AND course_type = 'Paid'";
  const qOnlineFree = "SELECT COUNT(*) as count FROM students WHERE admission_type = 'Online' AND course_type = 'Free'";

  db.query(qTotalVisitors, (err, r1) => {
    if (err) return res.status(500).json(err);
    db.query(qInterested, (err, r2) => {
      if (err) return res.status(500).json(err);
      db.query(qConverted, (err, r3) => {
        if (err) return res.status(500).json(err);
        db.query(qActiveStudents, (err, r4) => {
          if (err) return res.status(500).json(err);
          db.query(qOfflinePaid, (err, r5) => {
            if (err) return res.status(500).json(err);
            db.query(qOfflineFree, (err, r6) => {
              if (err) return res.status(500).json(err);
              db.query(qOnlinePaid, (err, r7) => {
                if (err) return res.status(500).json(err);
                db.query(qOnlineFree, (err, r8) => {
                  if (err) return res.status(500).json(err);
                  res.json({
                    total_visitors: r1[0] ? r1[0].count : 0,
                    interested: r2[0] ? r2[0].count : 0,
                    converted: r3[0] ? r3[0].count : 0,
                    active_students: r4[0] ? r4[0].count : 0,
                    offline_paid: r5[0] ? r5[0].count : 0,
                    offline_free: r6[0] ? r6[0].count : 0,
                    online_paid: r7[0] ? r7[0].count : 0,
                    online_free: r8[0] ? r8[0].count : 0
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

// ==========================================================================
// ২. ভিজিটর তৈরি (অটোমেটেড স্বাগত এসএমএস পুরোপুরি বন্ধ করা হলো)
// ==========================================================================
app.post('/api/visitors', (req, res) => {
  const { student_name, whatsapp_number, guardian_number, gender, date_of_birth, current_age, previous_institute, current_occupation, ssc_batch } = req.body;
  const q = `INSERT INTO visitors (student_name, whatsapp_number, guardian_number, gender, date_of_birth, current_age, previous_institute, current_occupation, ssc_batch, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Interested')`;
  
  db.query(q, [student_name, whatsapp_number, guardian_number, gender, date_of_birth, current_age, previous_institute, current_occupation, ssc_batch], (err, result) => {
    if (err) return res.status(500).json(err);

    // 🔕 [অটোমেটেড ওয়েলকাম এসএমএস বন্ধ]: আপনার অনুরোধে ভিজিটর রেজিস্ট্রেশনের সময় নিজে থেকে এসএমএস যাওয়ার অংশটুকু পুরোপুরি সরিয়ে দেওয়া হয়েছে।
    // এখন শুধু ভিজিটর ডাটাবেজে যুক্ত হবে, কোনো ওটো-এসএমএস স্পেস টেলে শুট হবে না।

    res.json({ message: 'Visitor added successfully' });
  });
});

app.get('/api/visitors/interested', (req, res) => {
  db.query("SELECT * FROM visitors WHERE status = 'Interested' ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

// ==========================================================================
// ৩. スタুডেন্ট আইডি সিরিয়াল জেনারেটর
// ==========================================================================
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

// ==========================================================================
// ৪. ভিজিটর থেকে স্টুডেন্ট কনভার্সন (ব্যাচ ও ব্যাচ রোল কলাম সহ)
// ==========================================================================
app.post('/api/visitors/convert', (req, res) => {
  const { visitor_id, student_id_number, student_name, whatsapp_number, father_name, course_applied, admission_type, course_type, religion, email, date_of_birth, gender, today_payment, installments, batch_name, batch_roll, current_occupation, ssc_batch } = req.body;
  
  db.beginTransaction((err) => {
    if (err) return res.status(500).json({ error: 'Transaction failed to start' });

    const qStudent = `INSERT INTO students (student_id_number, student_name, whatsapp_number, father_name, course_applied, admission_type, course_type, religion, email, date_of_birth, gender, batch_name, batch_roll, current_occupation, ssc_batch) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    
    db.query(qStudent, [student_id_number, student_name, whatsapp_number, father_name, course_applied, admission_type, course_type, religion, email, date_of_birth, gender, batch_name || null, batch_roll || null, current_occupation || null, ssc_batch || null], (err, result) => {
      if (err) {
        return db.rollback(() => {
          if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: `এই স্টুডেন্ট আইডি (${student_id_number}) অলরেডি ডাটাবেজে আছে!` });
          return res.status(500).json({ error: 'Student insertion failed', details: err.message });
        });
      }

      if (course_type === 'Paid' && today_payment > 0) {
        const qFirstInstallment = `INSERT INTO student_installments (student_id_number, installment_no, amount, due_date, status, paid_date) VALUES (?, 1, ?, CURDATE(), 'Paid', CURDATE())`;
        db.query(qFirstInstallment, [student_id_number, today_payment], (instErr) => {
          if (instErr) return db.rollback(() => res.status(500).json({ error: 'First installment failed' }));
        });
      }

      if (course_type === 'Paid' && installments && installments.length > 0) {
        const qSubsequent = `INSERT INTO student_installments (student_id_number, installment_no, amount, due_date, status) VALUES (?, ?, ?, ?, 'Unpaid')`;
        let completedQueries = 0;
        let rollbackDone = false;

        installments.forEach((inst, index) => {
          if (rollbackDone) return;
          db.query(qSubsequent, [student_id_number, index + 2, inst.amount, inst.date], (loopErr) => {
            if (loopErr && !rollbackDone) {
              rollbackDone = true;
              return db.rollback(() => res.status(500).json({ error: 'Installment schedule failed' }));
            }
            completedQueries++;
            if (completedQueries === installments.length && !rollbackDone) proceedToUpdateVisitor();
          });
        });
      } else {
        proceedToUpdateVisitor();
      }

      function proceedToUpdateVisitor() {
        const qUpdateVisitor = "UPDATE visitors SET status = 'Admitted' WHERE id = ?";
        db.query(qUpdateVisitor, [visitor_id], (visitorErr) => {
          if (visitorErr) return db.rollback(() => res.status(500).json({ error: 'Visitor status update failed' }));
          
          db.commit((commitErr) => {
            if (commitErr) return db.rollback(() => res.status(500).json({ error: 'Commit failed' }));
            return res.json({ message: 'Conversion successful', studentId: student_id_number });
          });
        });
      }
    });
  });
});

// ==========================================================================
// 🎯 📱 ৫. নতুন এসএমএস প্যানেল (SMS Panel) এপিআই রুটস
// ==========================================================================

// [ফিচার ১]: সিঙ্গেল এসএমএস পাঠানো
app.post('/api/sms/send-single', async (req, res) => {
  const { number, message } = req.body;
  if (!number || !message) return res.status(400).json({ error: 'নম্বর এবং মেসেজ দুটিই আবশ্যক!' });

  try {
    await sendBulkSMS([number], message);
    db.query("INSERT INTO sms_logs (whatsapp_number, message_body, sms_type, status) VALUES (?, ?, 'Single', 'Success')", [number, message]);
    res.json({ success: true, message: 'সিঙ্গেল এসএমএস সফলভাবে পাঠানো হয়েছে!' });
  } catch (error) {
    db.query("INSERT INTO sms_logs (whatsapp_number, message_body, sms_type, status) VALUES (?, ?, 'Single', 'Failed')", [number, message]);
    res.status(500).json({ error: 'এসএমএস পাঠাতে ব্যর্থ হয়েছে', details: error.message });
  }
});

// [ফিচার ২]: গ্রুপ ওয়াইজ এসএমএস পাঠানো
app.post('/api/sms/send-group', async (req, res) => {
  const { numbers, message } = req.body; 
  if (!numbers || !numbers.length || !message) return res.status(400).json({ error: 'নম্বরসমূহ এবং মেসেজ আবশ্যক!' });

  try {
    await sendBulkSMS(numbers, message);
    numbers.forEach(num => {
      db.query("INSERT INTO sms_logs (whatsapp_number, message_body, sms_type, status) VALUES (?, ?, 'Group', 'Success')", [num, message]);
    });
    res.json({ success: true, message: `গ্রুপের ${numbers.length} জন মানুষের কাছে এসএমএস পাঠানো হয়েছে!` });
  } catch (error) {
    res.status(500).json({ error: 'গ্রুপ এসএমএস পাঠাতে ব্যর্থ হয়েছে', details: error.message });
  }
});

// [ফিচার ৩]: ব্যাচ ওয়াইজ এসএমএস পাঠানো
app.post('/api/sms/send-batch', (req, res) => {
  const { batch_name, message } = req.body; 
  if (!batch_name || !message) return res.status(400).json({ error: 'ব্যাচ এবং মেসেজ সিলেক্ট করুন!' });

  db.query("SELECT whatsapp_number FROM students WHERE batch_name = ?", [batch_name], async (err, results) => {
    if (err) return res.status(500).json(err);
    if (results.length === 0) return res.status(404).json({ error: 'এই ব্যাচে কোনো স্টুডেন্ট খুঁজে পাওয়া যায়নি!' });

    const numbers = results.map(row => row.whatsapp_number);
    try {
      await sendBulkSMS(numbers, message);
      numbers.forEach(num => {
        db.query("INSERT INTO sms_logs (whatsapp_number, message_body, sms_type, status) VALUES (?, ?, 'Batch', 'Success')", [num, message]);
      });
      res.json({ success: true, message: `ব্যাচের ${numbers.length} জন স্টুডেন্টের কাছে নোটিশ পাঠানো হয়েছে!` });
    } catch (error) {
      res.status(500).json({ error: 'ব্যাচ এসএমএস পাঠাতে ব্যর্থ হয়েছে', details: error.message });
    }
  });
});

// [ফিচার ৪]: রেজিস্ট্রেশন টেমপ্লেট সেটিংস দেখা ও আপডেট করা
app.get('/api/sms/settings/registration', (req, res) => {
  db.query("SELECT setting_value FROM sms_settings WHERE setting_key = 'visitor_registration_sms'", (err, result) => {
    if (err) return res.status(500).json(err);
    res.json({ template: result[0] ? result[0].setting_value : '' });
  });
});

app.put('/api/sms/settings/registration', (req, res) => {
  const { template } = req.body;
  db.query("UPDATE sms_settings SET setting_value = ? WHERE setting_key = 'visitor_registration_sms'", [template], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'রেজিস্ট্রেশন এসএমএস টেমপ্লেট সফলভাবে আপডেট হয়েছে!' });
  });
});

// [ফিচার ৫]: ম্যানুয়াল এডমিশন মেসেজ পাঠানোর জন্য স্টুডেন্ট লিস্ট আনা
app.get('/api/sms/students-list', (req, res) => {
  db.query("SELECT student_id_number, student_name, whatsapp_number, course_applied FROM students ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/api/sms/send-manual-student', async (req, res) => {
  const { student_id_number, whatsapp_number, message } = req.body;
  try {
    await sendBulkSMS([whatsapp_number], message);
    db.query("INSERT INTO sms_logs (student_id_number, whatsapp_number, message_body, sms_type, status) VALUES (?, ?, ?, 'Admission_Manual', 'Success')", [student_id_number, whatsapp_number, message]);
    res.json({ success: true, message: 'স্টুডেন্টকে ম্যানুয়াল মেসেজ সফলভাবে পাঠানো হয়েছে!' });
  } catch (error) {
    res.status(500).json({ error: 'মেসেজ পাঠাতে ব্যর্থ হয়েছে', details: error.message });
  }
});

// ==========================================================================
// 💰 একাউন্টস, কোর্স ও বাকি এপিআই রুটস (অপরিবর্তিত ও ডেটাবেজ ফ্রেন্ডলি)
// ==========================================================================
app.get('/api/accounts/summary', (req, res) => {
  const q = `
    SELECT s.student_id_number, s.student_name, s.whatsapp_number, s.course_applied, s.course_type,
      COALESCE(SUM(CASE WHEN si.status = 'Paid' THEN si.amount ELSE 0 END), 0) as total_paid,
      COALESCE(SUM(CASE WHEN si.status = 'Unpaid' THEN si.amount ELSE 0 END), 0) as total_due,
      (COALESCE(SUM(CASE WHEN si.status = 'Paid' THEN si.amount ELSE 0 END), 0) + COALESCE(SUM(CASE WHEN si.status = 'Unpaid' THEN si.amount ELSE 0 END), 0)) as total_course_fee
    FROM students s LEFT JOIN student_installments si ON s.student_id_number = si.student_id_number
    GROUP BY s.student_id_number ORDER BY s.id DESC`;
  db.query(q, (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.get('/api/accounts/student/:id_number', (req, res) => {
  db.query("SELECT * FROM student_installments WHERE student_id_number = ? ORDER BY installment_no ASC", [req.params.id_number], (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.put('/api/accounts/pay-installment/:id', (req, res) => {
  db.query("UPDATE student_installments SET status = 'Paid', paid_date = CURDATE() WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Installment payment recorded successfully' });
  });
});

app.get('/api/students', (req, res) => {
  db.query("SELECT * FROM students ORDER BY id DESC", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.put('/api/students/:id', (req, res) => {
  const { student_name, father_name, whatsapp_number, email, admission_type, course_type, current_occupation, ssc_batch, batch_name, batch_roll } = req.body;
  db.query("UPDATE students SET student_name=?, father_name=?, whatsapp_number=?, email=?, admission_type=?, course_type=?, current_occupation=?, ssc_batch=?, batch_name=?, batch_roll=? WHERE id=?", 
  [student_name, father_name, whatsapp_number, email, admission_type, course_type, current_occupation, ssc_batch, batch_name, batch_roll, req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Student updated successfully' });
  });
});

app.get('/api/courses', (req, res) => {
  db.query("SELECT * FROM courses ORDER BY course_name ASC", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/api/courses', (req, res) => {
  db.query("INSERT INTO courses (course_name) VALUES (?)", [req.body.course_name], (err, result) => {
    if (err) {
      if(err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'এই কোর্সটি অলরেডি যুক্ত করা আছে।' });
      return res.status(500).json(err);
    }
    res.json({ id: result.insertId, course_name: req.body.course_name });
  });
});

app.delete('/api/courses/:id', (req, res) => {
  db.query("DELETE FROM courses WHERE id = ?", [req.params.id], (err) => {
    if (err) return res.status(500).json(err);
    res.json({ message: 'Course deleted successfully' });
  });
});

app.get('/api/sms/due-list', (req, res) => {
  const q = `
    SELECT si.id as installment_id, si.installment_no, si.amount, si.due_date, s.student_id_number, s.student_name, s.whatsapp_number, s.course_applied
    FROM student_installments si JOIN students s ON si.student_id_number = s.student_id_number
    WHERE si.status = 'Unpaid' AND si.due_date <= DATE_ADD(CURDATE(), INTERVAL 3 DAY) ORDER BY si.due_date ASC`;
  db.query(q, (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.post('/api/sms/send-reminder', async (req, res) => {
  const { student_id_number, whatsapp_number, student_name, amount, due_date, installment_no } = req.body;
  const formattedDate = new Date(due_date).toLocaleDateString('bn-BD');
  const messageBody = `প্রিয় ${student_name}, আপনার ${installment_no} নং কিস্তির ৳${parseInt(amount)} পরিশোধের শেষ তারিখ ছিল ${formattedDate}। অনুগ্রহ করে দ্রুত বকেয়াটি পরিশোধ করুন। ধন্যবাদ, IMS ইনস্টিটিউট।`;

  try {
    await sendBulkSMS([whatsapp_number], messageBody);
    db.query("INSERT INTO sms_logs (student_id_number, whatsapp_number, message_body, sms_type, status) VALUES (?, ?, ?, 'Reminder', 'Success')", [student_id_number, whatsapp_number, messageBody]);
    res.json({ success: true, message: 'রিমাইন্ডার সফলভাবে পাঠানো হয়েছে!' });
  } catch (error) {
    db.query("INSERT INTO sms_logs (student_id_number, whatsapp_number, message_body, sms_type, status) VALUES (?, ?, ?, 'Reminder', 'Failed')", [student_id_number, whatsapp_number, messageBody]);
    res.status(500).json({ error: 'রিমাইন্ডার পাঠাতে ব্যর্থ হয়েছে' });
  }
});

app.get('/api/sms/logs', (req, res) => {
  db.query("SELECT sl.*, COALESCE(s.student_name, 'Visitor/General') as student_name FROM sms_logs sl LEFT JOIN students s ON sl.student_id_number = s.student_id_number ORDER BY sl.id DESC LIMIT 50", (err, results) => {
    if (err) return res.status(500).json(err);
    res.json(results);
  });
});

app.listen(5000, () => console.log('Server is running on port 5000 with SpaceTel SMS Integration.'));

