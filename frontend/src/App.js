import React, { useState, useEffect } from 'react';
import axios from 'axios';
import SmsPanel from './components/SmsPanel'; // আপনার পাথ অনুযায়ী আপডেট করা হয়েছে
import BatchPanel from './pages/BatchPanel'; // নতুন ব্যাচ প্যানেল ইমপোর্ট

function App() {
  const [view, setView] = useState('dashboard'); 
  const [subView, setSubView] = useState({ admission_type: '', course_type: '' });
  
  const [summary, setSummary] = useState({ total_visitors: 0, interested: 0, converted: 0, active_students: 0, offline_paid: 0, offline_free: 0, online_paid: 0, online_free: 0 });
  const [message, setMessage] = useState('');
  
  const [visitorSearchQuery, setVisitorSearchQuery] = useState('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [accountsSearchQuery, setAccountsSearchQuery] = useState('');
  const [smsSearchQuery, setSmsSearchQuery] = useState(''); 

  const [courses, setCourses] = useState([]);
  const [newCourseName, setNewCourseName] = useState('');

  const [visitorForm, setVisitorForm] = useState({
    student_name: '', whatsapp_number: '', guardian_number: '', gender: 'Male',
    date_of_birth: '', current_age: '', previous_institute: '', current_occupation: '', ssc_batch: ''
  });

  const [interestedVisitors, setInterestedVisitors] = useState([]);
  const [students, setStudents] = useState([]);
  const [accountsSummary, setAccountsSummary] = useState([]); 
  const [dueSmsList, setDueSmsList] = useState([]); 
  const [smsLogs, setSmsLogs] = useState([]); 
  const [batches, setBatches] = useState([]); // ব্যাচ স্টেট

  const [selectedVisitor, setSelectedVisitor] = useState(null); 
  const [selectedStudentDetails, setSelectedStudentDetails] = useState(null);
  const [selectedAccountStudent, setSelectedAccountStudent] = useState(null); 
  const [studentInstallments, setStudentInstallments] = useState([]); 

  const [isEditing, setIsEditing] = useState(false);
  const [editStudentData, setEditStudentData] = useState(null);
  const [categorySpecificStudents, setCategorySpecificStudents] = useState([]);

  // বার্থডে ট্র্যাকিং স্টেটসমূহ
  const [todayBirthdayStudents, setTodayBirthdayStudents] = useState([]);
  const [todayBirthdayVisitors, setTodayBirthdayVisitors] = useState([]);
  const [upcomingBirthdayStudents, setUpcomingBirthdayStudents] = useState([]);
  const [upcomingBirthdayVisitors, setUpcomingBirthdayVisitors] = useState([]);

  const [conversionData, setConversionData] = useState({
    student_id_number: '', father_name: '', course_applied: '', admission_type: 'Offline', 
    course_type: 'Paid', religion: 'Islam', email: '', course_price: '', today_payment: '',
    batch_name: '', batch_roll: '' // ব্যাচ নাম এবং অটো রোল এর নতুন প্রপার্টি
  });

  const [installments, setInstallments] = useState([]);

  const handleDateChange = (e) => {
    const dob = e.target.value;
    if (!dob) return;
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) { age--; }
    setVisitorForm({ ...visitorForm, date_of_birth: dob, current_age: age >= 0 ? age : 0 });
  };

  // ড্যাশবোর্ড বার্থডে ডেটা লোড করার ফাংশন
  const fetchBirthdays = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/dashboard/birthdays');
      setTodayBirthdayStudents(res.data.todayStudents || []);
      setTodayBirthdayVisitors(res.data.todayVisitors || []);
      setUpcomingBirthdayStudents(res.data.upcomingStudents || []);
      setUpcomingBirthdayVisitors(res.data.upcomingVisitors || []);
    } catch (err) {
      console.error("Birthday Fetch Error:", err);
    }
  };

  const fetchBatches = async () => {
    try { const res = await axios.get('http://localhost:5000/api/batches'); setBatches(res.data); } catch (err) { console.error(err); }
  };
  const fetchSummary = async () => {
    try { const res = await axios.get('http://localhost:5000/api/dashboard/summary'); setSummary(res.data); } catch (err) { console.error("Summary Fetch Error:", err); }
  };
  const fetchInterestedVisitors = async () => {
    try { const res = await axios.get('http://localhost:5000/api/visitors/interested'); setInterestedVisitors(res.data); } catch (err) { console.error(err); }
  };
  const fetchStudents = async () => {
    try { const res = await axios.get('http://localhost:5000/api/students'); setStudents(res.data); } catch (err) { console.error("Students Fetch Error:", err); }
  };
  const fetchAccountsSummary = async () => {
    try { const res = await axios.get('http://localhost:5000/api/accounts/summary'); setAccountsSummary(res.data); } catch (err) { console.error(err); }
  };
  const fetchDueSmsList = async () => {
    try { const res = await axios.get('http://localhost:5000/api/sms/due-list'); setDueSmsList(res.data); } catch (err) { console.error(err); }
  };
  const fetchSmsLogs = async () => {
    try { const res = await axios.get('http://localhost:5000/api/sms/logs'); setSmsLogs(res.data); } catch (err) { console.error(err); }
  };
  const fetchCourses = async () => {
    try { 
      const res = await axios.get('http://localhost:5000/api/courses'); 
      setCourses(res.data); 
      if(res.data.length > 0) { setConversionData(prev => ({ ...prev, course_applied: res.data[0].course_name })); }
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchCourses(); fetchBatches(); }, []);

  useEffect(() => {
    if (view === 'dashboard') { fetchSummary(); fetchCourses(); fetchBirthdays(); }
    if (view === 'convertStudent') { fetchInterestedVisitors(); fetchBatches(); setSelectedVisitor(null); setVisitorSearchQuery(''); fetchCourses(); }
    if (view === 'studentManagement') { fetchStudents(); setStudentSearchQuery(''); }
    if (view === 'accountsPage') { fetchAccountsSummary(); setAccountsSearchQuery(''); }
    if (view === 'smsReminderPage') { fetchDueSmsList(); fetchSmsLogs(); setSmsSearchQuery(''); }
    if (view === 'manageCourses') { fetchCourses(); }
    if (view === 'batchPanel') { fetchBatches(); }
    
    if (view === 'courseCategoryView') {
      axios.get('http://localhost:5000/api/students')
        .then(res => {
          const filtered = res.data.filter(s => s.admission_type === subView.admission_type && s.course_type === subView.course_type);
          setCategorySpecificStudents(filtered);
          setStudentSearchQuery('');
        })
        .catch(err => console.error("Category Fetch Error:", err));
    }
  }, [view, subView]);

  // ব্যাচ সিলেকশন চেঞ্জ হলে অটোমেটিক রোল জেনারেট করার ফাংশন
  const handleBatchChange = async (batchName) => {
    if (!batchName) {
      setConversionData(prev => ({ ...prev, batch_name: '', batch_roll: '' }));
      return;
    }
    try {
      const res = await axios.get(`http://localhost:5000/api/students/count?batch=${batchName}`);
      const currentCount = res.data.count || 0;
      const nextRoll = String(currentCount + 1).padStart(2, '0');
      setConversionData(prev => ({ ...prev, batch_name: batchName, batch_roll: nextRoll }));
    } catch (err) {
      console.error("Error generating batch roll:", err);
    }
  };

  const handleAdmissionClick = async (visitor) => {
    try {
      const res = await axios.get('http://localhost:5000/api/students/next-id');
      setSelectedVisitor(visitor);
      setConversionData({
        student_id_number: "ID-" + res.data.nextId,
        father_name: '', course_applied: courses.length > 0 ? courses[0].course_name : '', 
        admission_type: 'Offline', course_type: 'Paid', religion: 'Islam', email: '', course_price: '', today_payment: '',
        batch_name: '', batch_roll: ''
      });
      setInstallments([]);
    } catch (err) { console.error(err); }
  };

  const addInstallmentField = () => { setInstallments([...installments, { amount: '', date: '' }]); };
  const handleInstallmentChange = (index, field, value) => {
    const updated = [...installments]; updated[index][field] = value; setInstallments(updated);
  };
  const removeInstallmentField = (index) => { setInstallments(installments.filter((_, i) => i !== index)); };

  const handleAddCourse = async (e) => {
    e.preventDefault(); if(!newCourseName.trim()) return;
    try { await axios.post('http://localhost:5000/api/courses', { course_name: newCourseName }); setNewCourseName(''); fetchCourses(); alert('কোর্স সফলভাবে যোগ হয়েছে!'); } catch (err) { alert('কোর্স যোগ করতে সমস্যা হয়েছে।'); }
  };

  const handleDeleteCourse = async (id) => {
    if(!window.confirm('আপনি কি নিশ্চিতভাবে এই কোর্সটি মুছতে চান?')) return;
    try { await axios.delete(`http://localhost:5000/api/courses/${id}`); fetchCourses(); } catch (err) { console.error(err); }
  };

  const handleVisitorSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/visitors', visitorForm);
      setMessage('ভিজিটরের তথ্য সফলভাবে সংরক্ষণ করা হয়েছে! (কোনো অটোমেটিক মেসেজ পাঠানো হয়নি)');
      setVisitorForm({ student_name: '', whatsapp_number: '', guardian_number: '', gender: 'Male', date_of_birth: '', current_age: '', previous_institute: '', current_occupation: '', ssc_batch: '' });
    } catch (err) { setMessage('তথ্য সংরক্ষণে সমস্যা হয়েছে।'); }
  };

  const handleConversionSubmit = async (e) => {
    e.preventDefault();
    try {
      const finalAdmissionData = {
        visitor_id: selectedVisitor.id, student_name: selectedVisitor.student_name, whatsapp_number: selectedVisitor.whatsapp_number,
        date_of_birth: selectedVisitor.date_of_birth.split('T')[0], gender: selectedVisitor.gender, previous_institute: selectedVisitor.previous_institute,
        current_occupation: selectedVisitor.current_occupation, ssc_batch: selectedVisitor.ssc_batch, ...conversionData,
        course_price: conversionData.course_type === 'Paid' ? conversionData.course_price : 0,
        today_payment: conversionData.course_type === 'Paid' ? conversionData.today_payment : 0,
        installments: conversionData.course_type === 'Paid' ? installments : []
      };
      await axios.post('http://localhost:5000/api/visitors/convert', finalAdmissionData);
      alert('স্টুডেন্ট সফলভাবে ভর্তি করা হয়েছে!');
      setView('studentManagement');
    } catch (err) { alert('ভর্তি প্রক্রিয়া সম্পূর্ণ করতে সমস্যা হয়েছে।'); }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`http://localhost:5000/api/students/${editStudentData.id}`, editStudentData);
      alert('শিক্ষार्थियों তথ্য সফলভাবে সংশোধন করা হয়েছে!');
      setIsEditing(false); setEditStudentData(null); fetchStudents();
    } catch (err) { alert('তথ্য সংশোধনে সমস্যা হয়েছে।'); }
  };

  const handleCollectPaymentClick = async (student) => {
    setSelectedAccountStudent(student);
    try {
      const res = await axios.get(`http://localhost:5000/api/accounts/student/${student.student_id_number}`);
      setStudentInstallments(res.data);
    } catch (err) { console.error(err); }
  };

  const handlePayInstallment = async (installmentId) => {
    if(!window.confirm('আপনি কি এই কিস্তির টাকা রিসিভ করতে চান?')) return;
    try {
      await axios.put(`http://localhost:5000/api/accounts/pay-installment/${installmentId}`);
      alert('পেমেন্ট সফলভাবে রিসিভ করা হয়েছে!');
      const res = await axios.get(`http://localhost:5000/api/accounts/student/${selectedAccountStudent.student_id_number}`);
      setStudentInstallments(res.data);
      fetchAccountsSummary();
    } catch (err) { alert('পেমেন্ট এন্ট্রি করতে সমস্যা হয়েছে।'); }
  };

  const handleSendSmsReminder = async (targetData) => {
    try {
      const res = await axios.post('http://localhost:5000/api/sms/send-reminder', targetData);
      alert(res.data.message + "\n\nমেসেজ প্রিভিউ:\n" + res.data.preview);
      fetchDueSmsList();
      fetchSmsLogs();
    } catch (err) { alert('এসএমএস রিমাইন্ডার পাঠাতে সমস্যা হয়েছে।'); }
  };

  const getFilteredStudents = (dataList) => {
    return dataList.filter(student => {
      const query = studentSearchQuery.toLowerCase();
      return (
        student.student_name.toLowerCase().includes(query) ||
        student.student_id_number.toString().toLowerCase().includes(query) ||
        student.whatsapp_number.includes(query) ||
        (student.course_applied && student.course_applied.toLowerCase().includes(query)) ||
        (student.batch_name && student.batch_name.toLowerCase().includes(query))
      );
    });
  };

  return (
    <div className="container-fluid">
      <div className="row">
        {/* সাইডবার প্যানেল */}
        <div className="col-md-2 bg-dark text-white min-vh-100 p-3">
          <h5 className="text-center mb-3 fw-bold text-warning mt-3">PMBD IMS Dashboard</h5>
          <hr className="mt-4 mb-0" /> <hr className="mt-1" />
          <ul className="nav nav-pills flex-column mb-auto">
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'dashboard' ? 'active' : 'text-white'}`} onClick={() => setView('dashboard')}>Dashboard</button></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'visitorForm' ? 'active' : 'text-white'}`} onClick={() => setView('visitorForm')}>Visitor Form</button></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'convertStudent' ? 'active' : 'text-white'}`} onClick={() => setView('convertStudent')}>Convert to Student</button></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'studentManagement' ? 'active bg-primary' : 'text-white'}`} onClick={() => setView('studentManagement')}>Student Management</button></li>
            

            {/* Categories */}
            <li className="nav-item mt-2">
              <span className="text-white small px-3 fw-bold">↳ Offline Course</span>
              <ul className="btn-toggle-nav list-unstyled fw-normal pb-1 small ps-3">
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Offline' && subView.course_type === 'Paid' ? 'text-primary fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Offline', course_type: 'Paid' }); }}>Paid Course</button></li>
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Offline' && subView.course_type === 'Free' ? 'text-warning fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Offline', course_type: 'Free' }); }}>Free Course</button></li>
              </ul>
            </li>
            <li className="nav-item">
              <span className="text-white small px-3 fw-bold">↳ Online Course</span>
              <ul className="btn-toggle-nav list-unstyled fw-normal pb-1 small ps-3">
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Online' && subView.course_type === 'Paid' ? 'text-primary fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Online', course_type: 'Paid' }); }}>Paid Course</button></li>
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Online' && subView.course_type === 'Free' ? 'text-warning fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Online', course_type: 'Free' }); }}>Free Course</button></li>
              </ul>
            </li>
            <li className="nav-item mt-3"><hr /></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'accountsPage' ? 'active bg-success text-white' : 'text-info'}`} onClick={() => setView('accountsPage')}>Accounts</button></li>
            
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'smsReminderPage' ? 'active bg-success text-white' : 'text-info'}`} onClick={() => setView('smsReminderPage')}>SMS Reminder</button></li>

            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'smsPanel' ? 'active bg-success text-white' : 'text-info'}`} onClick={() => setView('smsPanel')}>SMS Panel</button></li>
            
            <li className="nav-item mt-3"><hr /></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'manageCourses' ? 'active bg-info text-dark' : 'text-white-50'}`} onClick={() => setView('manageCourses')}>⚙ Courses Panel</button></li>
            
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'batchPanel' ? 'active bg-info text-dark' : 'text-white-50'}`} onClick={() => setView('batchPanel')}>🛠️ Batch Panel</button></li>
          </ul>
        </div>

        {/* মেইন কনটেন্ট এরিয়া */}
        <div className="col-md-10 p-4 bg-secondary">
          
          {view === 'dashboard' && (
            <div>
              <h2 className="mb-4 fw-bold">Institute Overview</h2> <hr className="mb-4" />
              <div className="row mb-4">
                <div className="col-md-3"><div className="card bg-primary text-white p-3 shadow-sm"><h5>Total visitors</h5><h3>{summary.total_visitors} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-warning text-dark p-3 shadow-sm"><h5>Interested visitors</h5><h3>{summary.interested} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-success text-white p-3 shadow-sm"><h5>Enrolled students</h5><h3>{summary.converted} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-info text-white p-3 shadow-sm"><h5>Active students</h5><h3>{summary.active_students} Persons</h3></div></div>
              </div>
              
              <h4 className="mb-3 text-dark border-bottom pb-2 mt-5 fw-bold">📊 Course wise student statistics</h4>
              <div className="row mb-5">
                <div className="col-md-3"><div className="card bg-white p-3 shadow-sm" style={{borderLeft: '5px solid #0d6efd'}}><h6>Offline Paid</h6><h3 className="text-primary">{summary.offline_paid} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-white p-3 shadow-sm" style={{borderLeft: '5px solid #198754'}}><h6>Offline Free</h6><h3 className="text-success">{summary.offline_free} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-white p-3 shadow-sm" style={{borderLeft: '5px solid #ffc107'}}><h6>Online Paid</h6><h3 className="text-warning">{summary.online_paid} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-white p-3 shadow-sm" style={{borderLeft: '5px solid #0dcaf0'}}><h6>Online Free</h6><h3 className="text-info">{summary.online_free} Persons</h3></div></div>
              </div>

              {/* 🎂 Birthday Tracker Control Panel (ড্যাশবোর্ডের ৪টি নতুন সেকশন) */}
              <h4 className="mb-3 text-dark border-bottom pb-2 fw-bold">🎂 Birthday Tracker Control Panel</h4>
              <div className="row g-3">
                <div className="col-md-3">
                  <div className="card h-100 shadow-sm border-0 border-top border-primary border-4 rounded-3 bg-white">
                    <div className="card-body p-3">
                      <h6 className="fw-bold text-primary">🎉 Today's student birthday</h6>
                      <ul className="list-group list-group-flush mt-2 small">
                        {todayBirthdayStudents.length === 0 ? <li className="list-group-item text-muted px-0 small py-1">আজ কারো জন্মদিন নেই</li> :
                          todayBirthdayStudents.map((s, i) => <li key={i} className="list-group-item d-flex justify-content-between px-0 py-2"><span>{s.student_name}</span><span className="badge bg-primary rounded-pill">{s.batch_name || 'N/A'}</span></li>)
                        }
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card h-100 shadow-sm border-0 border-top border-warning border-4 rounded-3 bg-white">
                    <div className="card-body p-3">
                      <h6 className="fw-bold text-warning text-dark">👤 Today's visitor birthday</h6>
                      <ul className="list-group list-group-flush mt-2 small">
                        {todayBirthdayVisitors.length === 0 ? <li className="list-group-item text-muted px-0 small py-1">আজ কারো জন্মদিন নেই</li> :
                          todayBirthdayVisitors.map((v, i) => <li key={i} className="list-group-item d-flex justify-content-between px-0 py-2"><span>{v.student_name}</span><span className="text-muted small">Visitor</span></li>)
                        }
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card h-100 shadow-sm border-0 border-top border-success border-4 rounded-3 bg-white">
                    <div className="card-body p-3">
                      <h6 className="fw-bold text-success">📅 Upcoming 7 days student birthdays</h6>
                      <ul className="list-group list-group-flush mt-2 small">
                        {upcomingBirthdayStudents.length === 0 ? <li className="list-group-item text-muted px-0 small py-1">কোনো তথ্য নেই</li> :
                          upcomingBirthdayStudents.map((s, i) => <li key={i} className="list-group-item d-flex justify-content-between px-0 py-2"><span>{s.student_name}</span><span className="text-success fw-bold small">{new Date(s.date_of_birth).toLocaleDateString('bn-BD', {month: 'short', day: 'numeric'})}</span></li>)
                        }
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="col-md-3">
                  <div className="card h-100 shadow-sm border-0 border-top border-info border-4 rounded-3 bg-white">
                    <div className="card-body p-3">
                      <h6 className="fw-bold text-info">📅 Upcoming 7 days visitor birthdays</h6>
                      <ul className="list-group list-group-flush mt-2 small">
                        {upcomingBirthdayVisitors.length === 0 ? <li className="list-group-item text-muted px-0 small py-1">কোনো তথ্য নেই</li> :
                          upcomingBirthdayVisitors.map((v, i) => <li key={i} className="list-group-item d-flex justify-content-between px-0 py-2"><span>{v.student_name}</span><span className="text-info fw-bold small">{new Date(v.date_of_birth).toLocaleDateString('bn-BD', {month: 'short', day: 'numeric'})}</span></li>)
                        }
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'visitorForm' && (
            <div className="card p-4 shadow-sm mx-auto mt-5" style={{ maxWidth: '850px' }}>
              <h2 className="mb-4 text-center fw-bold">New visitor entry form</h2>
              {message && <div className="alert alert-info">{message}</div>}
              <form onSubmit={handleVisitorSubmit}>
                <div className="row">
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Student's Name</label><input type="text" className="form-control" required value={visitorForm.student_name} onChange={(e) => setVisitorForm({...visitorForm, student_name: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Mobile (WhatsApp)</label><input type="text" className="form-control" required value={visitorForm.whatsapp_number} onChange={(e) => setVisitorForm({...visitorForm, whatsapp_number: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Mobile (Guardian)</label><input type="text" className="form-control" required value={visitorForm.guardian_number} onChange={(e) => setVisitorForm({...visitorForm, guardian_number: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Gender</label><select className="form-select" value={visitorForm.gender} onChange={(e) => setVisitorForm({...visitorForm, gender: e.target.value})}><option value="Male">Male</option><option value="Female">Female</option></select></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Date of Birth</label><input type="date" className="form-control" required value={visitorForm.date_of_birth} onChange={handleDateChange} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Current Age</label><input type="number" className="form-control bg-light" readOnly value={visitorForm.current_age} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Previous Institute</label><input type="text" className="form-control" value={visitorForm.previous_institute} onChange={(e) => setVisitorForm({...visitorForm, previous_institute: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">Current Occupation</label><input type="text" className="form-control" value={visitorForm.current_occupation} onChange={(e) => setVisitorForm({...visitorForm, current_occupation: e.target.value})} /></div>
                  <div className="col-md-12 mb-3"><label className="form-label fw-bold">SSC Batch</label><input type="number" className="form-control" value={visitorForm.ssc_batch} onChange={(e) => setVisitorForm({...visitorForm, ssc_batch: e.target.value})} /></div>
                </div>
                <button type="submit" className="btn btn-primary w-100 fw-bold py-2">Save</button>
              </form>
            </div>
          )}

          {view === 'convertStudent' && (
            <div>
              
              {!selectedVisitor ? (
                <div className="card p-3 shadow-sm"> <h2 className="mb-4">🤵 Visitor to Student Conversion</h2>
                  <input type="text" className="form-control mb-3 border-primary" placeholder="Search..." value={visitorSearchQuery} onChange={(e) => setVisitorSearchQuery(e.target.value)} />
                  <table className="table table-striped table-hover">
                    <thead className="table-secondary"><tr><th>Name</th><th>WhatsApp</th><th>Action</th></tr></thead>
                    <tbody>
                      {interestedVisitors.filter(v => v.student_name.toLowerCase().includes(visitorSearchQuery.toLowerCase()) || v.whatsapp_number.includes(visitorSearchQuery)).map(visitor => (
                        <tr key={visitor.id}>
                          <td>{visitor.student_name}</td><td>{visitor.whatsapp_number}</td>
                          <td><button className="btn btn-sm btn-success" onClick={() => handleAdmissionClick(visitor)}>Admit</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="card p-4 shadow-sm mx-auto" style={{ maxWidth: '800px' }}>
                  <h4 className="mb-3 text-success fw-bold">Admission Confirmation Form</h4>
                  <form onSubmit={handleConversionSubmit}>
                    <div className="row">
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Student ID</label><input type="text" className="form-control text-danger fw-bold bg-white" readOnly value={conversionData.student_id_number} /></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Father's Name</label><input type="text" className="form-control" required value={conversionData.father_name} onChange={(e) => setConversionData({...conversionData, father_name: e.target.value})} /></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Course</label><select className="form-select" value={conversionData.course_applied} onChange={(e) => setConversionData({...conversionData, course_applied: e.target.value})}>{courses.map(c => <option key={c.id} value={c.course_name}>{c.course_name}</option>)}</select></div>
                      
                      {/* ব্যাচ নির্বাচন অপশন এবং অটো রোল জেনারেটর */}
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-bold">ব্যাচ নির্বাচন করুন</label>
                        <select className="form-select" required value={conversionData.batch_name} onChange={(e) => handleBatchChange(e.target.value)}>
                          <option value="">-- ব্যাচ নির্বাচন করুন --</option>
                          {batches.map(b => <option key={b.id} value={b.batch_name}>{b.batch_name}</option>)}
                        </select>
                      </div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-bold">ব্যাচ রোল নাম্বার (অটো জেনারেটেড)</label>
                        <input type="text" className="form-control bg-light text-primary fw-bold" readOnly placeholder="ব্যাচ সিলেক্ট করলে অটো আসবে" value={conversionData.batch_roll} />
                      </div>

                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Admission Method</label><select className="form-select" value={conversionData.admission_type} onChange={(e) => setConversionData({...conversionData, admission_type: e.target.value})}><option value="Online">Online</option><option value="Offline">Offline</option></select></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Category</label><select className="form-select" value={conversionData.course_type} onChange={(e) => setConversionData({...conversionData, course_type: e.target.value, course_price: '', today_payment: ''})}><option value="Paid">Paid Course</option><option value="Free">Free Course</option></select></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Religion</label><select className="form-select" value={conversionData.religion} onChange={(e) => setConversionData({...conversionData, religion: e.target.value})}><option value="Islam">Islam</option><option value="Hinduism">Hinduism</option></select></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">Email</label><input type="email" className="form-control" value={conversionData.email} onChange={(e) => setConversionData({...conversionData, email: e.target.value})} /></div>
                    </div>

                    {conversionData.course_type === 'Paid' && (
                      <div className="mt-3 p-3 bg-white border rounded shadow-sm">
                        <h5 className="text-primary fw-bold mb-3">💰 পেমেন্ট ও কিস্তি প্ল্যান</h5>
                        <div className="row">
                          <div className="col-md-6 mb-3"><label className="form-label fw-bold">মোট কোর্স ফি</label><input type="number" className="form-control" value={conversionData.course_price} onChange={(e) => setConversionData({...conversionData, course_price: e.target.value})} /></div>
                          <div className="col-md-6 mb-3"><label className="form-label fw-bold">আজকের নগদ জমা</label><input type="number" className="form-control" value={conversionData.today_payment} onChange={(e) => setConversionData({...conversionData, today_payment: e.target.value})} /></div>
                        </div>
                        <div className="d-flex justify-content-between mb-2">
                          <span className="small text-muted">কিস্তি প্ল্যান তৈরি করুন:</span>
                          <button type="button" className="btn btn-sm btn-outline-primary" onClick={addInstallmentField}>＋ কিস্তি যোগ করুন</button>
                        </div>
                        {installments.map((installment, index) => (
                          <div key={index} className="row g-2 mb-2 align-items-center bg-light p-1 rounded">
                            <div className="col-md-3"><strong>কিস্তি {index + 2}:</strong></div>
                            <div className="col-md-4"><input type="number" className="form-control form-control-sm" placeholder="টাকা" value={installment.amount} onChange={(e) => handleInstallmentChange(index, 'amount', e.target.value)} /></div>
                            <div className="col-md-4"><input type="date" className="form-control form-control-sm" value={installment.date} onChange={(e) => handleInstallmentChange(index, 'date', e.target.value)} /></div>
                            <div className="col-auto"><button type="button" className="btn btn-sm btn-danger" onClick={() => removeInstallmentField(index)}>✕</button></div>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="d-flex gap-2 mt-4">
                      <button type="submit" className="btn btn-success flex-grow-1 fw-bold">ভর্তি নিশ্চিত করুন</button>
                      <button type="button" className="btn btn-secondary" onClick={() => setSelectedVisitor(null)}>ফিরে যান</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {view === 'studentManagement' && (
            <div className="card p-3 shadow-sm">
              <h3 className="mb-4 text-dark border-bottom pb-2 fw-bold">📂 Student database</h3>
              <input type="text" className="form-control mb-3 border-primary" placeholder="Search filter (Name, ID, Mobile, Course, Batch)..." value={studentSearchQuery} onChange={(e) => setStudentSearchQuery(e.target.value)} />
              <table className="table table-bordered table-striped align-middle">
                <thead className="table-dark"><tr><th>ID</th><th>Name</th><th>WhatsApp</th><th>Course</th><th>Batch</th><th>Category</th><th>Action</th></tr></thead>
                <tbody>
                  {getFilteredStudents(students).map(student => (
                    <tr key={student.id}>
                      <td><strong>{student.student_id_number}</strong></td><td>{student.student_name}</td><td>{student.whatsapp_number}</td><td>{student.course_applied}</td><td>{student.batch_name || 'N/A'}</td><td>{student.course_type}</td>
                      <td>
                        <div className="d-flex gap-1">
                          <button className="btn btn-sm btn-info fw-bold" onClick={() => setSelectedStudentDetails(student)}>Details</button>
                          <button className="btn btn-sm btn-warning fw-bold" onClick={() => { setEditStudentData(student); setIsEditing(true); }}>Edit</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'accountsPage' && (
            <div className="card p-3 shadow-sm">
              <h3 className="mb-4 text-success border-bottom pb-2 fw-bold">💰 Accounts Panel</h3>
              <input type="text" className="form-control mb-3 border-success" placeholder="Search by ID or Name..." value={accountsSearchQuery} onChange={(e) => setAccountsSearchQuery(e.target.value)} />
              <table className="table table-bordered table-striped align-middle">
                <thead className="table-success"><tr><th>ID</th><th>Name</th><th>Course Fee</th><th>Total Paid</th><th>Due</th><th>Action</th></tr></thead>
                <tbody>
                  {accountsSummary.filter(acc => acc.student_name.toLowerCase().includes(accountsSearchQuery.toLowerCase()) || acc.student_id_number.toLowerCase().includes(accountsSearchQuery)).map(acc => (
                    <tr key={acc.student_id_number}>
                      <td><strong>{acc.student_id_number}</strong></td><td>{acc.student_name}</td><td>৳ {parseInt(acc.total_course_fee)}</td><td><span className="text-success fw-bold">৳ {parseInt(acc.total_paid)}</span></td><td><span className="text-danger fw-bold">৳ {parseInt(acc.total_due)}</span></td>
                      <td>{acc.course_type === 'Paid' ? <button className="btn btn-sm btn-success fw-bold" onClick={() => handleCollectPaymentClick(acc)}>Collect Payment</button> : <span className="badge bg-light text-success border">Free Course</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'smsReminderPage' && (
            <div className="row">
              <div className="col-md-7">
                <div className="card p-3 shadow-sm">
                  <h4 className="mb-3 text-danger fw-bold">⚠️ List of due and upcoming installments</h4>
                  <input type="text" className="form-control form-control-sm mb-3" placeholder="Search (Name/ID)..." value={smsSearchQuery} onChange={(e) => setSmsSearchQuery(e.target.value)} />
                  <div className="table-responsive" style={{maxHeight: '400px', overflowY: 'auto'}}>
                    <table className="table table-sm table-bordered text-center small">
                      <thead className="table-danger"><tr><th>Student</th><th>Installment</th><th>Amount</th><th>Date</th><th>Action</th></tr></thead>
                      <tbody>
                        {dueSmsList.filter(item => item.student_name.toLowerCase().includes(smsSearchQuery.toLowerCase()) || item.student_id_number.toLowerCase().includes(smsSearchQuery)).map((item, index) => (
                          <tr key={index}>
                            <td className="text-start"><strong>{item.student_name}</strong><br/><span className="text-muted small">{item.student_id_number}</span></td>
                            <td>{item.installment_no} নং</td><td className="text-danger fw-bold">৳{parseInt(item.amount)}</td><td>{new Date(item.due_date).toLocaleDateString('bn-BD')}</td>
                            <td><button className="btn btn-xs btn-danger fw-bold py-1 px-2" onClick={() => handleSendSmsReminder(item)}>💬 Send SMS</button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              <div className="col-md-5">
                <div className="card p-3 shadow-sm">
                  <h4 className="mb-3 text-secondary fw-bold">📜 SMS History (Logs)</h4>
                  <div className="list-group" style={{maxHeight: '450px', overflowY: 'auto'}}>
                    {smsLogs.map(log => (
                      <div key={log.id} className="list-group-item p-2 small">
                        <div className="d-flex justify-content-between"><strong>{log.student_name}</strong><small className="text-muted">{new Date(log.sent_at).toLocaleTimeString('bn-BD')}</small></div>
                        <p className="mb-1 text-muted bg-light p-1 rounded" style={{fontSize:'11px'}}>{log.message_body}</p>
                        <span className="badge bg-success float-end">{log.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'courseCategoryView' && (
            <div className="card p-3 shadow-sm">
              <h3 className="mb-4 text-primary fw-bold">📁 {subView.admission_type} - {subView.course_type} Students</h3>
              <table className="table table-bordered table-striped">
                <thead className="table-warning"><tr><th>ID</th><th>Name</th><th>WhatsApp</th><th>Course</th></tr></thead>
                <tbody>
                  {categorySpecificStudents.map(student => (
                    <tr key={student.id}><td>{student.student_id_number}</td><td>{student.student_name}</td><td>{student.whatsapp_number}</td><td>{student.course_applied}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {view === 'manageCourses' && (
            <div className="row">
              <div className="col-md-5">
                <div className="card p-3 shadow-sm">
                  <h5>➕ Add New Course</h5>
                  <form onSubmit={handleAddCourse}>
                    <input type="text" className="form-control mb-2" required placeholder="Course name..." value={newCourseName} onChange={(e) => setNewCourseName(e.target.value)} />
                    <button type="submit" className="btn btn-success w-100">Save</button>
                  </form>
                </div>
              </div>
              <div className="col-md-7">
                <div className="card p-3 shadow-sm">
                  <h5>📋 Active Courses</h5>
                  <ul className="list-group">{courses.map(c => <li key={c.id} className="list-group-item d-flex justify-content-between">{c.course_name}<button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteCourse(c.id)}>Delete</button></li>)}</ul>
                </div>
              </div>
            </div>
          )}

          {/* কন্ডিশনাল এসএমএস এবং ব্যাচ প্যানেল ভিউ */}
          {view === 'smsPanel' && <SmsPanel />}
          {view === 'batchPanel' && <BatchPanel />}

          {/* প্রোফাইল মোডাল */}
          {selectedStudentDetails && (
            <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1050 }}>
              <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                  <div className="modal-header bg-dark text-white"><h5>📋 Complete Profile Data</h5><button type="button" className="btn-close btn-close-white" onClick={() => setSelectedStudentDetails(null)}></button></div>
                  <div className="modal-body p-4">
                    <div className="row">
                      <div className="col-md-6">
                        <p><strong>ID:</strong> {selectedStudentDetails.student_id_number}</p>
                        <p><strong>Name:</strong> {selectedStudentDetails.student_name}</p>
                        <p><strong>Father:</strong> {selectedStudentDetails.father_name || 'N/A'}</p>
                        <p><strong>Batch:</strong> {selectedStudentDetails.batch_name || 'N/A'}</p>
                      </div>
                      <div className="col-md-6">
                        <p><strong>Course:</strong> {selectedStudentDetails.course_applied}</p>
                        <p><strong>Mobile:</strong> {selectedStudentDetails.whatsapp_number}</p>
                        <p><strong>Occupation:</strong> {selectedStudentDetails.current_occupation || 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* এডিট মোডাল */}
          {isEditing && editStudentData && (
            <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1051 }}>
              <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                  <div className="modal-header bg-warning"><h5>📝 তথ্য সংশোধন (ID: {editStudentData.student_id_number})</h5><button type="button" className="btn-close" onClick={() => setIsEditing(false)}></button></div>
                  <form onSubmit={handleEditSubmit}>
                    <div className="modal-body p-4">
                      <div className="row">
                        <div className="col-md-6 mb-2"><label className="form-label">নাম</label><input type="text" className="form-control" required value={editStudentData.student_name} onChange={(e) => setEditStudentData({...editStudentData, student_name: e.target.value})} /></div>
                        <div className="col-md-6 mb-2"><label className="form-label">পিতার নাম</label><input type="text" className="form-control" required value={editStudentData.father_name || ''} onChange={(e) => setEditStudentData({...editStudentData, father_name: e.target.value})} /></div>
                        <div className="col-md-6 mb-2"><label className="form-label">হোয়াটসঅ্যাপ</label><input type="text" className="form-control" required value={editStudentData.whatsapp_number} onChange={(e) => setEditStudentData({...editStudentData, whatsapp_number: e.target.value})} /></div>
                        <div className="col-md-6 mb-2"><label className="form-label">ইমেইল</label><input type="email" className="form-control" value={editStudentData.email || ''} onChange={(e) => setEditStudentData({...editStudentData, email: e.target.value})} /></div>
                      </div>
                    </div>
                    <div className="modal-footer"><button type="submit" className="btn btn-success">আপডেট</button><button type="button" className="btn btn-secondary" onClick={() => setIsEditing(false)}>বাতিল</button></div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* পেমেন্ট মোডাল */}
          {selectedAccountStudent && (
            <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1052 }}>
              <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content">
                  <div className="modal-header bg-success text-white"><h5>💵 কিস্তির পেমেন্ট আদায় করুন</h5><button type="button" className="btn-close btn-close-white" onClick={() => setSelectedAccountStudent(null)}></button></div>
                  <div className="modal-body p-4">
                    <table className="table table-bordered text-center small">
                      <thead className="table-light"><tr><th>কিস্তি নং</th><th>টাকা</th><th>তারিখ</th><th>স্ট্যাটাস</th><th>অ্যাকশন</th></tr></thead>
                      <tbody>
                        {studentInstallments.map((inst) => (
                          <tr key={inst.id}>
                            <td>কিস্তি {inst.installment_no}</td><td>৳ {parseInt(inst.amount)}</td><td>{new Date(inst.due_date).toLocaleDateString('bn-BD')}</td>
                            <td><span className={`badge ${inst.status === 'Paid' ? 'bg-success' : 'bg-danger'}`}>{inst.status}</span></td>
                            <td>{inst.status === 'Unpaid' ? <button className="btn btn-xs btn-outline-success py-1" onClick={() => handlePayInstallment(inst.id)}>টাকা রিসিভ</button> : <span className="small text-muted">Paid</span>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;