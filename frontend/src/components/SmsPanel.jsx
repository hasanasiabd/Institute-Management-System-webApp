import React, { useState, useEffect } from 'react';
import axios from 'axios';

function SmsPanel() {
  const [activeTab, setActiveTab] = useState('single');
  
  // States for data fetching
  const [batches, setBatches] = useState([]);
  const [visitors, setVisitors] = useState([]);
  const [students, setStudents] = useState([]);
  
  // Single & Group SMS States
  const [singleNum, setSingleNum] = useState('');
  const [singleMsg, setSingleMsg] = useState('');
  const [groupNums, setGroupNums] = useState('');
  const [groupMsg, setGroupMsg] = useState('');

  // Batch SMS States
  const [selectedBatch, setSelectedBatch] = useState('');
  const [batchMsg, setBatchMsg] = useState(`Dear students, Your special online live class will be held tomorrow at 9.00 PM...
Please join the class. 
Thank you!`);

  // Visitor Bulk SMS States (Auto-Registration Modified)
  const [visitorMsg, setVisitorMsg] = useState('প্রিয় {name}, আমাদের আগামী ফ্রি সেমিনারে যোগ দিতে আমন্ত্রণ জানাচ্ছি।');

  // Student Manual SMS States
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [manualMsg, setManualMsg] = useState('');
  const [showAllStudents, setShowAllStudents] = useState(false);

  // Birthday Wish SMS States
  const [birthdayStudentMsg, setBirthdayStudentMsg] = useState('শুভ জন্মদিন {name}! আপনার {batch} ব্যাচের পক্ষ থেকে অনেক শুভেচ্ছা।');
  const [birthdayVisitorMsg, setBirthdayVisitorMsg] = useState('শুভ জন্মদিন {name}! আমাদের প্রতিষ্ঠানের পক্ষ থেকে আপনার জন্য রইলো অনেক শুভকামনা।');

  // ইনিশিয়াল ডেটা ফেচিং
  useEffect(() => {
    axios.get('http://localhost:5000/api/batches').then(res => setBatches(res.data)).catch(err => console.error(err));
    axios.get('http://localhost:5000/api/visitors').then(res => setVisitors(res.data)).catch(err => console.error(err));
    axios.get('http://localhost:5000/api/students').then(res => setStudents(res.data)).catch(err => console.error(err));
  }, []);

  // 🎯 ব্যাকএন্ডের রাউট ও প্যারামিটার অনুযায়ী হ্যান্ডলার আপডেট করা হলো
  const sendSms = async (data) => {
    try {
      let url = '';
      let payload = {};

      // ১. সিঙ্গেল এসএমএস (ব্যাকএন্ডের চাহিদা অনুযায়ী number ও message দেওয়া হলো)
      if (data.type === 'single') {
        if (!data.to.trim() || !data.msg.trim()) { alert('নাম্বার এবং মেসেজ দুটোই লিখুন!'); return; }
        url = 'http://localhost:5000/api/sms/send-single';
        payload = {
          number: data.to,
          message: data.msg
        };
      } 
      // ২. গ্রুপ এসএমএস (কমা বা নিউলাইন থেকে ভেঙে অ্যারে জেনারেট করা)
      else if (data.type === 'group') {
        if (!data.to.trim() || !data.msg.trim()) { alert('নাম্বারসমূহ এবং মেসেজ দুটোই লিখুন!'); return; }
        url = 'http://localhost:5000/api/sms/send-group';
        const numbersArray = data.to.split(/[\n,]+/).map(num => num.trim()).filter(Boolean);
        payload = {
          numbers: numbersArray,
          message: data.msg
        };
      } 
      // ৩. ব্যাচ ওয়াইজ নোটিশ এসএমএস
      else if (data.type === 'batch') {
        if (!data.batch) { alert('অনুগ্রহ করে একটি ব্যাচ নির্বাচন করুন!'); return; }
        if (!data.msg.trim()) { alert('মেসেজ বডি খালি রাখা যাবে না!'); return; }
        url = 'http://localhost:5000/api/sms/send-batch';
        payload = {
          batch_name: data.batch,
          message: data.msg
        };
      } 
      // ৪. সব ভিজিটরদের একসাথে বাল্ক ক্যাম্পেইন
      else if (data.type === 'visitor_bulk') {
        if (!data.msg.trim()) { alert('মেসেজ টেমপ্লেট খালি রাখা যাবে না!'); return; }
        url = 'http://localhost:5000/api/sms/send-bulk-visitors';
        payload = {
          message: data.msg
        };
      }
      // ৫. বার্থডে উইশ কনফিগারেশন - স্টুডেন্ট টেমপ্লেট
      else if (data.type === 'birthday_student_config') {
        url = 'http://localhost:5000/api/sms/settings/birthday-student';
        payload = { template: data.msg };
        const response = await axios.put(url, payload);
        alert(response.data.message || 'স্টুডেন্ট বার্থডে টেমপ্লেট সেভ হয়েছে!');
        return;
      }
      // ৬. বার্থডে উইশ কনফিগারেশন - ভিজিটর টেমপ্লেট
      else if (data.type === 'birthday_visitor_config') {
        url = 'http://localhost:5000/api/sms/settings/birthday-visitor';
        payload = { template: data.msg };
        const response = await axios.put(url, payload);
        alert(response.data.message || 'ভিজিটর বার্থডে টেমপ্লেট সেভ হয়েছে!');
        return;
      }

      if (!url) return;

      // ব্যাকএন্ড এপিআই-তে রিকোয়েস্ট পাঠানো
      const res = await axios.post(url, payload);
      
      if (res.data.success) {
        alert(res.data.message || 'SMS প্রক্রিয়া সফল হয়েছে!');
        // সফলভাবে এসএমএস চলে গেলে ইনপুট ফিল্ডগুলো রিসেট করা হলো
        if (data.type === 'single') { setSingleNum(''); setSingleMsg(''); }
        if (data.type === 'group') { setGroupNums(''); setGroupMsg(''); }
      } else {
        alert(res.data.error || 'SMS পাঠাতে সমস্যা হয়েছে।');
      }

    } catch (err) {
      console.error(err);
      alert(err.response?.data?.error || 'সার্ভারে কানেক্ট করতে সমস্যা হচ্ছে অথবা ডাটাবেজ এরর!');
    }
  };

  // Student Advanced Filtering
  const filteredStudents = students.filter(s => {
    const q = studentSearch.toLowerCase();
    return (
      s.student_name?.toLowerCase().includes(q) ||
      s.whatsapp_number?.includes(q) ||
      s.student_id_number?.toString().toLowerCase().includes(q) ||
      s.batch_name?.toLowerCase().includes(q) ||
      s.course_applied?.toLowerCase().includes(q)
    );
  });

  const displayedStudents = showAllStudents ? filteredStudents : filteredStudents.slice(0, 5);

  return (
    <div className="card shadow-sm border-0 rounded-3 mt-5">
      <div className="card-header bg-white border-bottom py-3">
        <h4 className="mb-1 fw-bold text-dark">📱 SMS Control Panel</h4>
        <small className="text-muted">SpaceTel Bulk API Integration Active</small>
      </div>
      
      {/* Navigation Tabs */}
      <div className="card-body p-0">
        <ul className="nav nav-tabs nav-fill bg-light border-bottom">
          {['single', 'group', 'batch', 'visitorBulk', 'manual', 'birthday'].map((tab) => (
            <li className="nav-item" key={tab}>
              <button 
                className={`nav-link border-0 py-3 fw-semibold ${activeTab === tab ? 'bg-white text-primary border-bottom border-primary border-3' : 'text-secondary'}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === 'single' && 'সিঙ্গেল SMS'}
                {tab === 'group' && 'গ্রুপ SMS'}
                {tab === 'batch' && 'ব্যাচ SMS'}
                {tab === 'visitorBulk' && 'ভিজিটর বাল্ক SMS'}
                {tab === 'manual' && 'স্টুডেন্ট ম্যানুয়াল SMS'}
                {tab === 'birthday' && '🎂 Birthday Wish'}
              </button>
            </li>
          ))}
        </ul>

        <div className="p-4">
          {/* 1. Single SMS */}
          {activeTab === 'single' && (
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-bold">মোবাইল নাম্বার</label>
                <input type="text" className="form-control form-control-lg" placeholder="Ex: 018XXXXXXXX" value={singleNum} onChange={e => setSingleNum(e.target.value)} />
              </div>
              <div className="col-md-12 mb-3">
                <label className="form-label fw-bold">মেসেজ বডি (বাংলা/ইংরেজি)</label>
                <textarea className="form-control" rows="4" placeholder="এখানে আপনার মেসেজ লিখুন..." value={singleMsg} onChange={e => setSingleMsg(e.target.value)}></textarea>
              </div>
              <div className="col-12"><button className="btn btn-primary px-4 fw-bold shadow-sm" onClick={() => sendSms({ type: 'single', to: singleNum, msg: singleMsg })}>SMS পাঠান</button></div>
            </div>
          )}

          {/* 2. Group SMS */}
          {activeTab === 'group' && (
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-bold">মোবাইল নাম্বারসমূহ (কমা অথবা নতুন লাইনে লিখুন)</label>
                <textarea className="form-control" rows="3" placeholder="017XXXXXXXX&#10;018XXXXXXXX&#10;019XXXXXXXX" value={groupNums} onChange={e => setGroupNums(e.target.value)}></textarea>
              </div>
              <div className="col-md-12 mb-3">
                <label className="form-label fw-bold">মেসেজ বডি</label>
                <textarea className="form-control" rows="4" placeholder="এখানে আপনার সাধারণ মেসেজ লিখুন..." value={groupMsg} onChange={e => setGroupMsg(e.target.value)}></textarea>
              </div>
              <div className="col-12"><button className="btn btn-success px-4 fw-bold shadow-sm" onClick={() => sendSms({ type: 'group', to: groupNums, msg: groupMsg })}>গ্রুপ SMS পাঠান</button></div>
            </div>
          )}

          {/* 3. Batch SMS */}
          {activeTab === 'batch' && (
            <div className="row">
              <div className="col-md-6 mb-3">
                <label className="form-label fw-bold">ব্যাচ নির্বাচন করুন</label>
                <select className="form-select form-select-lg" value={selectedBatch} onChange={e => setSelectedBatch(e.target.value)}>
                  <option value="">-- ব্যাচ নির্বাচন করুন --</option>
                  {batches.map(b => <option key={b.id} value={b.batch_name}>{b.batch_name}</option>)}
                </select>
              </div>
              <div className="col-md-12 mb-3">
                <label className="form-label fw-bold">ক্লাস নোটিশ / মেসেজ বডি</label>
                <textarea className="form-control" rows="4" value={batchMsg} onChange={e => setBatchMsg(e.target.value)}></textarea>
              </div>
              <div className="col-12"><button className="btn btn-info text-white px-4 fw-bold shadow-sm" onClick={() => sendSms({ type: 'batch', batch: selectedBatch, msg: batchMsg })}>পুরো ব্যাচে মেসেজ পাঠান</button></div>
            </div>
          )}

          {/* 4. Visitor Bulk SMS Panel */}
          {activeTab === 'visitorBulk' && (
            <div className="row">
              <div className="col-12 mb-3">
                <div className="alert alert-warning border-0 shadow-sm rounded-3">
                  <strong>ℹ️ ভিজিটর বাল্ক ক্যাম্পেইন:</strong> ডাটাবেজে সংরক্ষিত মোট <strong>{visitors.length} জন</strong> ভিজিটরকে একসাথে কাস্টম মেসেজ পাঠাতে পারবেন। নামের স্থানে <code>{`{name}`}</code> প্রপার্টি ব্যবহার করলে স্বয়ংক্রিয়ভাবে তার নাম রিপ্লেস হয়ে যাবে।
                </div>
              </div>
              <div className="col-md-12 mb-3">
                <label className="form-label fw-bold">বাল্ক মেসেজ টেমপ্লেট</label>
                <textarea className="form-control" rows="4" value={visitorMsg} onChange={e => setVisitorMsg(e.target.value)}></textarea>
              </div>
              <div className="col-12"><button className="btn btn-dark px-4 fw-bold shadow-sm" onClick={() => sendSms({ type: 'visitor_bulk', msg: visitorMsg })}>সব ভিজিটরকে একসাথে মেসেজ পাঠান</button></div>
            </div>
          )}

          {/* 5. Student Manual SMS */}
          {activeTab === 'manual' && (
            <div className="row">
              <div className="col-md-12 mb-3">
                <label className="form-label fw-bold">১. স্টুডেন্ট সিলেক্ট করুন (অ্যাডভান্সড সার্চ ফিল্টার)</label>
                <input type="text" className="form-control mb-3" placeholder="নাম, আইডি, মোবাইল, ব্যাচ বা কোর্স দিয়ে খুঁজুন..." value={studentSearch} onChange={e => setStudentSearch(e.target.value)} />
                
                <div className="list-group shadow-sm mb-2 rounded-3">
                  {displayedStudents.map(student => (
                    <button 
                      key={student.id} 
                      type="button" 
                      className={`list-group-item list-group-item-action text-start p-3 ${selectedStudent?.id === student.id ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedStudent(student);
                        setManualMsg(`প্রিয় ${student.student_name},\n`);
                      }}
                    >
                      <div className="d-flex w-100 justify-content-between">
                        <h6 className="mb-1 fw-bold">{student.student_name}</h6>
                        <small className={selectedStudent?.id === student.id ? 'text-white' : 'text-primary'}>ID: {student.student_id_number}</small>
                      </div>
                      <small className="d-block text-truncate">📱 {student.whatsapp_number} | 📝 {student.course_applied} | 📁 Batch: {student.batch_name || 'Not Assigned'}</small>
                    </button>
                  ))}
                </div>

                {filteredStudents.length > 5 && (
                  <div className="text-center mt-2">
                    <button type="button" className="btn btn-sm btn-outline-secondary px-3" onClick={() => setShowAllStudents(!showAllStudents)}>
                      {showAllStudents ? 'Less Option' : `More Option (See all ${filteredStudents.length} Students)`}
                    </button>
                  </div>
                )}
              </div>

              {selectedStudent && (
                <div className="col-md-12 mb-3 mt-3">
                  <label className="form-label fw-bold text-success">২. মেসেজ কম্পোজ করুন (প্রাপক: {selectedStudent.student_name})</label>
                  <textarea className="form-control" rows="4" value={manualMsg} onChange={e => setManualMsg(e.target.value)}></textarea>
                  {/* ম্যানুয়াল এসএমএসও মূলত সিঙ্গেল মোবাইল এপিআই রাউটেই হিট করবে */}
                  <button className="btn btn-success mt-3 px-4 fw-bold shadow-sm" onClick={() => sendSms({ type: 'single', to: selectedStudent.whatsapp_number, msg: manualMsg })}>স্টুডেন্টকে মেসেজ পাঠান</button>
                </div>
              )}
            </div>
          )}

          {/* 6. Birthday Wish Panel */}
          {activeTab === 'birthday' && (
            <div className="row">
              <div className="col-md-6 mb-4">
                <div className="card h-100 border rounded-3 p-3 bg-light">
                  <h5 className="fw-bold text-primary mb-3">🎓 স্টুডেন্ট বার্থডে উইশ</h5>
                  <p className="small text-muted">অটো-প্রপার্টিজ: <code>{`{name}`}</code> এবং <code>{`{batch}`}</code></p>
                  <textarea className="form-control mb-3" rows="4" value={birthdayStudentMsg} onChange={e => setBirthdayStudentMsg(e.target.value)}></textarea>
                  <button className="btn btn-primary btn-sm fw-bold shadow-sm" onClick={() => sendSms({ type: 'birthday_student_config', msg: birthdayStudentMsg })}>স্টুডেন্ট টেমপ্লেট সেভ করুন</button>
                </div>
              </div>
              <div className="col-md-6 mb-4">
                <div className="card h-100 border rounded-3 p-3 bg-light">
                  <h5 className="fw-bold text-warning mb-3">👤 ভিজিটর বার্থডে উইশ</h5>
                  <p className="small text-muted">অটো-প্রপার্টিজ: <code>{`{name}`}</code></p>
                  <textarea className="form-control mb-3" rows="4" value={birthdayVisitorMsg} onChange={e => setBirthdayVisitorMsg(e.target.value)}></textarea>
                  <button className="btn btn-warning btn-sm fw-bold text-dark shadow-sm" onClick={() => sendSms({ type: 'birthday_visitor_config', msg: birthdayVisitorMsg })}>ভিজিটর টেমপ্লেট সেভ করুন</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SmsPanel;