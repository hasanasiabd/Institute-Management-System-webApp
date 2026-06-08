import React, { useState, useEffect } from 'react';
import axios from 'axios';

function App() {
  const [view, setView] = useState('dashboard'); 
  const [subView, setSubView] = useState({ admission_type: '', course_type: '' });
  
  const [summary, setSummary] = useState({ total_visitors: 0, interested: 0, converted: 0, active_students: 0, offline_paid: 0, offline_free: 0, online_paid: 0, online_free: 0 });
  const [message, setMessage] = useState('');
  
  const [visitorSearchQuery, setVisitorSearchQuery] = useState('');
  const [studentSearchQuery, setStudentSearchQuery] = useState('');

  const [courses, setCourses] = useState([]);
  const [newCourseName, setNewCourseName] = useState('');

  // 1. ভিজিটর ফর্ম স্টেট (সবগুলো রিকোয়ার্ড ফিল্ডসহ আপডেট করা হয়েছে)
  const [visitorForm, setVisitorForm] = useState({
    student_name: '', whatsapp_number: '', guardian_number: '', gender: 'Male',
    date_of_birth: '', current_age: '', previous_institute: '', current_occupation: '', ssc_batch: ''
  });

  const [interestedVisitors, setInterestedVisitors] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedVisitor, setSelectedVisitor] = useState(null); 
  const [selectedStudentDetails, setSelectedStudentDetails] = useState(null);

  // 2. স্টুডেন্ট কনভার্সন ফর্ম স্টেট (ইমেইল ও পেমেন্ট ফিল্ডসহ)
  const [conversionData, setConversionData] = useState({
    student_id_number: '', father_name: '', course_applied: '', admission_type: 'Offline', 
    course_type: 'Paid', religion: 'Islam', email: '', course_price: '', today_payment: ''
  });

  // 3. ইন্সটলমেন্ট স্টেট ম্যানেজমেন্ট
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

  const fetchSummary = async () => {
    try { const res = await axios.get('http://localhost:5000/api/dashboard/summary'); setSummary(res.data); } catch (err) { console.error(err); }
  };

  const fetchInterestedVisitors = async () => {
    try { const res = await axios.get('http://localhost:5000/api/visitors/interested'); setInterestedVisitors(res.data); } catch (err) { console.error(err); }
  };

  const fetchStudents = async () => {
    try { const res = await axios.get('http://localhost:5000/api/students'); setStudents(res.data); } catch (err) { console.error(err); }
  };

  const fetchCourses = async () => {
    try { 
      const res = await axios.get('http://localhost:5000/api/courses'); 
      setCourses(res.data); 
      if(res.data.length > 0) {
        setConversionData(prev => ({ ...prev, course_applied: res.data[0].course_name }));
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  useEffect(() => {
    if (view === 'dashboard') { fetchSummary(); fetchCourses(); }
    if (view === 'convertStudent') { fetchInterestedVisitors(); setSelectedVisitor(null); setVisitorSearchQuery(''); fetchCourses(); }
    if (view === 'studentManagement' || view === 'courseCategoryView') { fetchStudents(); setStudentSearchQuery(''); }
    if (view === 'manageCourses') { fetchCourses(); }
  }, [view, subView]);

  const handleAdmissionClick = async (visitor) => {
    try {
      const res = await axios.get('http://localhost:5000/api/students/next-id');
      setSelectedVisitor(visitor);
      setConversionData({
        student_id_number: "ID-" + res.data.nextId,
        father_name: '', 
        course_applied: courses.length > 0 ? courses[0].course_name : '', 
        admission_type: 'Offline', course_type: 'Paid', religion: 'Islam', email: '',
        course_price: '', today_payment: ''
      });
      setInstallments([]);
    } catch (err) { console.error(err); }
  };

  // ইন্সটলমেন্ট রো হ্যান্ডলিং ফাংশনসমূহ
  const addInstallmentField = () => { setInstallments([...installments, { amount: '', date: '' }]); };
  const handleInstallmentChange = (index, field, value) => {
    const updated = [...installments]; updated[index][field] = value; setInstallments(updated);
  };
  const removeInstallmentField = (index) => { setInstallments(installments.filter((_, i) => i !== index)); };

  const handleAddCourse = async (e) => {
    e.preventDefault();
    if(!newCourseName.trim()) return;
    try {
      await axios.post('http://localhost:5000/api/courses', { course_name: newCourseName });
      setNewCourseName('');
      fetchCourses();
      alert('নতুন কোর্সটি সফলভাবে ড্যাশবোর্ডে যোগ হয়েছে!');
    } catch (err) { alert('কোর্স যোগ করতে সমস্যা হয়েছে।'); }
  };

  const handleDeleteCourse = async (id) => {
    if(!window.confirm('আপনি কি নিশ্চিতভাবে এই কোর্সটি তালিকা থেকে মুছতে চান?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/courses/${id}`);
      fetchCourses();
    } catch (err) { console.error(err); }
  };

  const handleVisitorSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/visitors', visitorForm);
      setMessage('ভিজিটরের তথ্য সফলভাবে সংরক্ষণ করা হয়েছে!');
      setVisitorForm({ student_name: '', whatsapp_number: '', guardian_number: '', gender: 'Male', date_of_birth: '', current_age: '', previous_institute: '', current_occupation: '', ssc_batch: '' });
    } catch (err) { setMessage('তথ্য সংরক্ষণে সমস্যা হয়েছে।'); }
  };

  const handleConversionSubmit = async (e) => {
    e.preventDefault();
    try {
      const finalAdmissionData = {
        visitor_id: selectedVisitor.id,
        student_name: selectedVisitor.student_name,
        whatsapp_number: selectedVisitor.whatsapp_number,
        date_of_birth: selectedVisitor.date_of_birth.split('T')[0],
        gender: selectedVisitor.gender,
        previous_institute: selectedVisitor.previous_institute,
        current_occupation: selectedVisitor.current_occupation,
        ssc_batch: selectedVisitor.ssc_batch,
        ...conversionData,
        installments: conversionData.course_type === 'Paid' ? installments : []
      };
      await axios.post('http://localhost:5000/api/visitors/convert', finalAdmissionData);
      alert('স্টুডেন্ট সফলভাবে ভর্তি করা হয়েছে!');
      setView('studentManagement');
    } catch (err) { alert('ভর্তি প্রক্রিয়া সম্পূর্ণ করতে সমস্যা হয়েছে।'); }
  };

  const getFilteredStudents = (dataList) => {
    return dataList.filter(student => {
      const query = studentSearchQuery.toLowerCase();
      const formattedId = student.student_id_number ? student.student_id_number.toString().toLowerCase() : '';
      return (
        student.student_name.toLowerCase().includes(query) ||
        formattedId.includes(query) ||
        student.whatsapp_number.includes(query) ||
        (student.course_applied && student.course_applied.toLowerCase().includes(query))
      );
    });
  };

  const categorySpecificStudents = students.filter(student => {
    return student.admission_type === subView.admission_type && student.course_type === subView.course_type;
  });

  return (
    <div className="container-fluid">
      <div className="row">
        {/* সাইডবার প্যানেল */}
        <div className="col-md-2 bg-dark text-white min-vh-100 p-3">
          <h5 className="text-center mb-3 fw-bold">IMS ড্যাশবোর্ড</h5>
          <hr />
          <ul className="nav nav-pills flex-column mb-auto">
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start ${view === 'dashboard' ? 'active' : 'text-white'}`} onClick={() => setView('dashboard')}>Dashboard</button></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start ${view === 'visitorForm' ? 'active' : 'text-white'}`} onClick={() => setView('visitorForm')}>Visitor Form</button></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start ${view === 'convertStudent' ? 'active' : 'text-white'}`} onClick={() => setView('convertStudent')}>Convert to Student</button></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start fw-bold ${view === 'studentManagement' ? 'active bg-primary' : 'text-white'}`} onClick={() => setView('studentManagement')}>Student Management</button></li>

            {/* Offline Courses */}
            <li className="nav-item mt-2">
              <span className="text-white small px-3">↳ Offline Course</span>
              <ul className="btn-toggle-nav list-unstyled fw-normal pb-1 small ps-3">
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Offline' && subView.course_type === 'Paid' ? 'text-warning fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Offline', course_type: 'Paid' }); }}>Paid Course</button></li>
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Offline' && subView.course_type === 'Free' ? 'text-warning fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Offline', course_type: 'Free' }); }}>Free Course</button></li>
              </ul>
            </li>

            {/* Online Courses */}
            <li className="nav-item">
              <span className="text-white small px-3">↳ Online Course</span>
              <ul className="btn-toggle-nav list-unstyled fw-normal pb-1 small ps-3">
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Online' && subView.course_type === 'Paid' ? 'text-warning fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Online', course_type: 'Paid' }); }}>Paid Course</button></li>
                <li><button className={`nav-link btn-sm w-100 text-start py-1 ${view === 'courseCategoryView' && subView.admission_type === 'Online' && subView.course_type === 'Free' ? 'text-warning fw-bold' : 'text-white-50'}`} onClick={() => { setView('courseCategoryView'); setSubView({ admission_type: 'Online', course_type: 'Free' }); }}>Free Course</button></li>
              </ul>
            </li>
            
            <li className="nav-item mt-3"><hr /></li>
            <li className="nav-item mb-1"><button className={`nav-link w-100 text-start btn-sm ${view === 'manageCourses' ? 'active bg-info text-dark' : 'text-info'}`} onClick={() => setView('manageCourses')}>⚙ Manage Courses</button></li>
          </ul>
        </div>

        {/* মেইন কনটেন্ট এরিয়া */}
        <div className="col-md-10 p-4 bg-light">
          
          {/* Dashboard View */}
          {view === 'dashboard' && (
            <div>
              <h2 className="mb-4">Institute Overview</h2>
              <div className="row mb-4">
                <div className="col-md-3"><div className="card bg-primary text-white p-3 shadow-sm"><h5>Total Visitors</h5><h3>{summary.total_visitors} </h3></div></div>
                <div className="col-md-3"><div className="card bg-warning text-dark p-3 shadow-sm"><h5>Interested Visitors</h5><h3>{summary.interested} </h3></div></div>
                <div className="col-md-3"><div className="card bg-success text-white p-3 shadow-sm"><h5>Enrolled Students</h5><h3>{summary.converted} </h3></div></div>
                <div className="col-md-3"><div className="card bg-info text-white p-3 shadow-sm"><h5>Active Students</h5><h3>{summary.active_students} </h3></div></div>
              </div>

              <h4 className="mb-3 text-secondary border-bottom pb-2 mt-5">📊 Course-based student statistics</h4>
              <div className="row">
                <div className="col-md-3"><div className="card bg-white border-left border-primary p-3 shadow-sm" style={{borderLeft: '5px solid #0d6efd'}}><h6>Offline Paid Course</h6><h3 className="text-primary">{summary.offline_paid} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-white border-left border-success p-3 shadow-sm" style={{borderLeft: '5px solid #198754'}}><h6>Offline Free Course</h6><h3 className="text-success">{summary.offline_free} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-white border-left border-warning p-3 shadow-sm" style={{borderLeft: '5px solid #ffc107'}}><h6>Online Paid Course</h6><h3 className="text-warning">{summary.online_paid} Persons</h3></div></div>
                <div className="col-md-3"><div className="card bg-white border-left border-info p-3 shadow-sm" style={{borderLeft: '5px solid #0dcaf0'}}><h6>Online Free Course</h6><h3 className="text-info">{summary.online_free} Persons</h3></div></div>
              </div>
            </div>
          )}

          {/* 1. ভিজিটর এন্ট্রি ফর্ম (সবগুলো ফিল্ড পুনরুদ্ধার করা হয়েছে) */}
          {view === 'visitorForm' && (
            <div className="card p-4 shadow-sm mx-auto" style={{ maxWidth: '850px' }}>
              <h2 className="mb-4 text-center fw-bold">নতুন ভিজিটর এন্ট্রি ফর্ম</h2>
              {message && <div className="alert alert-info">{message}</div>}
              <form onSubmit={handleVisitorSubmit}>
                <div className="row">
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">স্টুডেন্টের নাম</label><input type="text" className="form-control" required value={visitorForm.student_name} onChange={(e) => setVisitorForm({...visitorForm, student_name: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">মোবাইল নম্বর (WhatsApp নিজের)</label><input type="text" className="form-control" required value={visitorForm.whatsapp_number} onChange={(e) => setVisitorForm({...visitorForm, whatsapp_number: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">মোবাইল নম্বর (অভিভাবক)</label><input type="text" className="form-control" required value={visitorForm.guardian_number} onChange={(e) => setVisitorForm({...visitorForm, guardian_number: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">লিঙ্গ (Gender)</label><select className="form-select" value={visitorForm.gender} onChange={(e) => setVisitorForm({...visitorForm, gender: e.target.value})}><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">জন্ম তারিখ</label><input type="date" className="form-control" required value={visitorForm.date_of_birth} onChange={handleDateChange} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">বর্তমান বয়স (অটো)</label><input type="number" className="form-control bg-light" readOnly required value={visitorForm.current_age} /></div>
                  
                  {/* ফিক্সড মিসিং ফিল্ডসমূহ */}
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">পূর্বের শিক্ষা প্রতিষ্ঠান</label><input type="text" className="form-control" placeholder="যেমন: ঢাকা কলেজ" required value={visitorForm.previous_institute} onChange={(e) => setVisitorForm({...visitorForm, previous_institute: e.target.value})} /></div>
                  <div className="col-md-6 mb-3"><label className="form-label fw-bold">বর্তমান পেশা</label><input type="text" className="form-control" placeholder="যেমন: ছাত্র / চাকুরীজীবী" required value={visitorForm.current_occupation} onChange={(e) => setVisitorForm({...visitorForm, current_occupation: e.target.value})} /></div>
                  <div className="col-md-12 mb-3"><label className="form-label fw-bold">এসএসসি ব্যাচ (SSC Batch)</label><input type="number" className="form-control" placeholder="যেমন: 2024" required value={visitorForm.ssc_batch} onChange={(e) => setVisitorForm({...visitorForm, ssc_batch: e.target.value})} /></div>
                </div>
                <button type="submit" className="btn btn-primary w-100 mt-2 fw-bold py-2">ভিজিটরের তথ্য সংরক্ষণ করুন</button>
              </form>
            </div>
          )}

          {/* Convert to Student Section */}
          {view === 'convertStudent' && (
            <div>
              <h2 className="mb-4">Visitor to Student Conversion</h2>
              {!selectedVisitor ? (
                <div className="card p-3 shadow-sm">
                  <div className="mb-3 mx-1">
                    <label className="form-label font-weight-bold text-secondary">🔍 ভিজিটর খুঁজুন:</label>
                    <input type="text" className="form-control border-primary" placeholder="ভিজিটরের নাম অথবা মোবাইল নম্বর লিখে সার্চ করুন..." value={visitorSearchQuery} onChange={(e) => setVisitorSearchQuery(e.target.value)} />
                  </div>
                  <table className="table table-striped table-hover mt-2">
                    <thead className="table-secondary"><tr><th>নাম</th><th>হোয়াটসঅ্যাপ নম্বর</th><th>লিঙ্গ</th><th>অ্যাকশন</th></tr></thead>
                    <tbody>
                      {interestedVisitors.filter(v => v.student_name.toLowerCase().includes(visitorSearchQuery.toLowerCase()) || v.whatsapp_number.includes(visitorSearchQuery)).map(visitor => (
                        <tr key={visitor.id}>
                          <td>{visitor.student_name}</td><td>{visitor.whatsapp_number}</td><td>{visitor.gender}</td>
                          <td><button className="btn btn-sm btn-success" onClick={() => handleAdmissionClick(visitor)}>ভর্তি করুন</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="card p-4 shadow-sm mx-auto" style={{ maxWidth: '800px' }}>
                  <h4 className="mb-3 text-success fw-bold">ভর্তি কনফার্মেশন ফর্ম</h4>
                  <div className="alert alert-secondary py-2"><strong>ভিজিটর:</strong> {selectedVisitor.student_name} | WhatsApp: {selectedVisitor.whatsapp_number}</div>
                  <form onSubmit={handleConversionSubmit}>
                    <div className="row">
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">স্টুডেন্ট আইডি (সিরিয়াল)</label><input type="text" className="form-control text-danger font-weight-bold bg-white" readOnly required value={conversionData.student_id_number} /></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">পিতার নাম</label><input type="text" className="form-control" required value={conversionData.father_name} onChange={(e) => setConversionData({...conversionData, father_name: e.target.value})} /></div>
                      <div className="col-md-6 mb-3">
                        <label className="form-label fw-bold">কোর্স সিলেক্ট করুন</label>
                        <select className="form-select" value={conversionData.course_applied} onChange={(e) => setConversionData({...conversionData, course_applied: e.target.value})}>
                          {courses.map(c => <option key={c.id} value={c.course_name}>{c.course_name}</option>)}
                        </select>
                      </div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">ভর্তি মাধ্যম</label><select className="form-select" value={conversionData.admission_type} onChange={(e) => setConversionData({...conversionData, admission_type: e.target.value})}><option value="Online">Online</option><option value="Offline">Offline</option></select></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">কোর্স ক্যাটাগরি</label><select className="form-select" value={conversionData.course_type} onChange={(e) => setConversionData({...conversionData, course_type: e.target.value, course_price: '', today_payment: ''})}><option value="Paid">Paid Course</option><option value="Free">Free Course</option></select></div>
                      <div className="col-md-6 mb-3"><label className="form-label fw-bold">ধর্ম</label><select className="form-select" value={conversionData.religion} onChange={(e) => setConversionData({...conversionData, religion: e.target.value})}><option value="Islam">Islam</option><option value="Hinduism">Hinduism</option><option value="Christianity">Christianity</option><option value="Buddhism">Buddhism</option><option value="Other">Other</option></select></div>
                      
                      {/* ফিক্সড মিসিং ইমেইল ফিল্ড */}
                      <div className="col-md-12 mb-3"><label className="form-label fw-bold">ইমেইল অ্যাড্রেস (যদি থাকে)</label><input type="email" className="form-control" placeholder="example@mail.com" value={conversionData.email} onChange={(e) => setConversionData({...conversionData, email: e.target.value})} /></div>
                    </div>

                    {/* 3. পেইড কোর্স সিলেক্ট করা হলে কিস্তি বা ইন্সটলমেন্ট যোগ করার ডাইনামিক ইন্টারফেস */}
                    {conversionData.course_type === 'Paid' && (
                      <div className="mt-3 p-3 bg-white border rounded shadow-sm">
                        <h5 className="text-primary fw-bold mb-3">💰 Payment and Installment Plans</h5>
                        <div className="row">
                          <div className="col-md-6 mb-3"><label className="form-label fw-bold">মোট কোর্স ফি</label><input type="number" className="form-control border-primary" placeholder="৳ মোট টাকা" value={conversionData.course_price} onChange={(e) => setConversionData({...conversionData, course_price: e.target.value})} /></div>
                          <div className="col-md-6 mb-3"><label className="form-label fw-bold">আজকের নগদ পেমেন্ট</label><input type="number" className="form-control border-success" placeholder="৳ আজ জমা" value={conversionData.today_payment} onChange={(e) => setConversionData({...conversionData, today_payment: e.target.value})} /></div>
                        </div>

                        <div className="d-flex justify-content-between align-items-center mt-2 mb-2">
                          <span className="small text-muted">বাকি টাকা পরিশোধের জন্য কিস্তি প্ল্যান তৈরি করুন:</span>
                          <button type="button" className="btn btn-sm btn-outline-primary" onClick={addInstallmentField}>＋ Add Installment</button>
                        </div>

                        {installments.map((installment, index) => (
                          <div key={index} className="row g-2 align-items-center mb-2 p-2 bg-light rounded">
                            <div className="col"><strong>কিস্তি {index + 2}:</strong></div>
                            <div className="col-md-5"><input type="number" className="form-control form-control-sm" placeholder="টাকার পরিমাণ (৳)" value={installment.amount} onChange={(e) => handleInstallmentChange(index, 'amount', e.target.value)} /></div>
                            <div className="col-md-4"><input type="date" className="form-control form-control-sm" value={installment.date} onChange={(e) => handleInstallmentChange(index, 'date', e.target.value)} /></div>
                            <div className="col-auto"><button type="button" className="btn btn-sm btn-danger" onClick={() => removeInstallmentField(index)}>✕</button></div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="d-flex gap-2 mt-4">
                      <button type="submit" className="btn btn-success flex-grow-1 fw-bold py-2">ভর্তি নিশ্চিত করুন</button>
                      <button type="button" className="btn btn-secondary py-2" onClick={() => setSelectedVisitor(null)}>ফিরে যান</button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* Student Management Table */}
          {view === 'studentManagement' && (
            <div className="card p-3 shadow-sm">
              <h3 className="mb-4 text-dark border-bottom pb-2 fw-bold">📂 স্টুডেন্ট ডাটাবেজ (প্রতিষ্ঠানের সর্বমোট স্টুডেন্ট)</h3>
              <div className="mb-4 bg-white p-3 rounded border shadow-sm">
                <label className="form-label font-weight-bold fw-bold">🔍 স্মার্ট সার্চ ফিল্টার (নাম, আইডি, মোবাইল, কোর্স):</label>
                <input type="text" className="form-control border-primary" placeholder="স্টুডেন্টের যেকোনো ডেটা বা কোর্সের নাম লিখে ফিল্টার করুন..." value={studentSearchQuery} onChange={(e) => setStudentSearchQuery(e.target.value)} />
              </div>
              <div className="table-responsive">
                <table className="table table-bordered table-striped align-middle">
                  <thead className="table-dark"><tr><th>আইডি</th><th>নাম</th><th>হোয়াটসঅ্যাপ</th><th>কোর্স</th><th>কোর্স মাধ্যম</th><th>ক্যাটাগরি</th><th>অ্যাকশন</th></tr></thead>
                  <tbody>
                    {getFilteredStudents(students).map(student => (
                      <tr key={student.id}>
                        <td><strong>{student.student_id_number}</strong></td><td>{student.student_name}</td><td>{student.whatsapp_number}</td>
                        <td><span className="badge bg-light text-dark border">{student.course_applied}</span></td>
                        <td><span className="badge bg-secondary">{student.admission_type}</span></td>
                        <td><span className={`badge ${student.course_type === 'Paid' ? 'bg-primary' : 'bg-success'}`}>{student.course_type}</span></td>
                        <td><button className="btn btn-sm btn-info text-dark fw-bold" onClick={() => setSelectedStudentDetails(student)}>Details</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Category Specific View */}
          {view === 'courseCategoryView' && (
            <div className="card p-3 shadow-sm">
              <h3 className="mb-4 text-primary border-bottom pb-2 fw-bold">📁 {subView.admission_type} - {subView.course_type} Students</h3>
              <div className="mb-4 bg-white p-3 rounded border shadow-sm">
                <label className="form-label font-weight-bold fw-bold">🔍 ফিল্টার করুন:</label>
                <input type="text" className="form-control border-warning" placeholder="এই ক্যাটাগরির নির্দিষ্ট স্টুডেন্ট বা কোর্স খুঁজুন..." value={studentSearchQuery} onChange={(e) => setStudentSearchQuery(e.target.value)} />
              </div>
              <div className="table-responsive">
                <table className="table table-bordered table-striped align-middle">
                  <thead className="table-warning"><tr><th>আইডি</th><th>নাম</th><th>হোয়াটসঅ্যাপ</th><th>কোর্স</th><th>কোর্স মাধ্যম</th><th>ক্যাটাগরি</th><th>অ্যাকশন</th></tr></thead>
                  <tbody>
                    {getFilteredStudents(categorySpecificStudents).map(student => (
                      <tr key={student.id}>
                        <td><strong>{student.student_id_number}</strong></td><td>{student.student_name}</td><td>{student.whatsapp_number}</td>
                        <td><span className="badge bg-light text-dark border">{student.course_applied}</span></td>
                        <td><span className="badge bg-dark text-white">{student.admission_type}</span></td>
                        <td><span className="badge bg-primary text-white">{student.course_type}</span></td>
                        <td><button className="btn btn-sm btn-info text-dark fw-bold" onClick={() => setSelectedStudentDetails(student)}>Details</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Manage Courses Panel */}
          {view === 'manageCourses' && (
            <div className="row">
              <div className="col-md-5">
                <div className="card p-4 shadow-sm">
                  <h5>➕ নতুন কোর্স যুক্ত করুন</h5>
                  <hr />
                  <form onSubmit={handleAddCourse}>
                    <div className="mb-3">
                      <label className="form-label">কোর্সের নাম লিখুন</label>
                      <input type="text" className="form-control" required placeholder="যেমন: Basic Office Course" value={newCourseName} onChange={(e) => setNewCourseName(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-success w-100">কোর্স সংরক্ষণ করুন</button>
                  </form>
                </div>
              </div>
              <div className="col-md-7">
                <div className="card p-4 shadow-sm">
                  <h5>📋 বর্তমানে সচল কোর্সসমূহ</h5>
                  <hr />
                  <ul className="list-group">
                    {courses.map((c, i) => (
                      <li key={c.id} className="list-group-item d-flex justify-content-between align-items-center">
                        <div>{i+1}. <strong>{c.course_name}</strong></div>
                        <button className="btn btn-sm btn-outline-danger" onClick={() => handleDeleteCourse(c.id)}>মুছুন</button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* 2. স্টুডেন্ট ডাটাবেজ ফুল প্রোফাইল ডিটেইলস মোডাল (সবগুলো রিকোয়ার্ড ডেটা ম্যাপ করা হয়েছে) */}
          {selectedStudentDetails && (
            <div className="modal show d-block" style={{ backgroundColor: 'rgba(0,0,0,0.6)', position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', zIndex: 1050, overflowY: 'auto' }}>
              <div className="modal-dialog modal-dialog-centered modal-lg">
                <div className="modal-content border-0 shadow">
                  <div className="modal-header bg-dark text-white">
                    <h5 className="modal-title fw-bold">📋 শিক্ষার্থীর সম্পূর্ণ প্রোফাইল ডেটা</h5>
                    <button type="button" className="btn-close btn-close-white" onClick={() => setSelectedStudentDetails(null)}></button>
                  </div>
                  <div className="modal-body p-4">
                    <div className="row g-3">
                      <div className="col-md-6">
                        <p className="border-bottom pb-2"><strong>স্টুডেন্ট আইডি:</strong> <span className="text-danger fw-bold float-end">{selectedStudentDetails.student_id_number}</span></p>
                        <p className="border-bottom pb-2"><strong>শিক্ষার্থীর নাম:</strong> <span className="float-end fw-bold">{selectedStudentDetails.student_name}</span></p>
                        <p className="border-bottom pb-2"><strong>পিতার নাম:</strong> <span className="float-end">{selectedStudentDetails.father_name || 'N/A'}</span></p>
                        <p className="border-bottom pb-2"><strong>মোবাইল (WhatsApp):</strong> <span className="float-end text-primary fw-bold">{selectedStudentDetails.whatsapp_number}</span></p>
                        <p className="border-bottom pb-2"><strong>ইমেইল অ্যাড্রেস:</strong> <span className="float-end text-muted">{selectedStudentDetails.email || 'N/A'}</span></p>
                        <p className="border-bottom pb-2"><strong>ধর্ম (Religion):</strong> <span className="float-end">{selectedStudentDetails.religion}</span></p>
                      </div>
                      <div className="col-md-6">
                        <p className="border-bottom pb-2"><strong>এপ্লাইকৃত কোর্স:</strong> <span className="badge bg-light text-dark border float-end">{selectedStudentDetails.course_applied}</span></p>
                        <p className="border-bottom pb-2"><strong>ভর্তি মাধ্যম (Medium):</strong> <span className="badge bg-secondary float-end">{selectedStudentDetails.admission_type}</span></p>
                        <p className="border-bottom pb-2"><strong>কোর্স ক্যাটাগরি:</strong> <span className="badge bg-primary float-end">{selectedStudentDetails.course_type}</span></p>
                        <p className="border-bottom pb-2"><strong>লিঙ্গ (Gender):</strong> <span className="float-end">{selectedStudentDetails.gender || 'N/A'}</span></p>
                        <p className="border-bottom pb-2"><strong>জন্ম তারিখ:</strong> <span className="float-end">{selectedStudentDetails.date_of_birth ? selectedStudentDetails.date_of_birth.split('T')[0] : 'N/A'}</span></p>
                        <p className="border-bottom pb-2"><strong>এসএসসি ব্যাচ:</strong> <span className="float-end text-success fw-bold">{selectedStudentDetails.ssc_batch || 'N/A'}</span></p>
                      </div>
                      <div className="col-md-12">
                        <p className="border-bottom pb-2"><strong>পূর্বের শিক্ষা প্রতিষ্ঠান:</strong> <span className="float-end">{selectedStudentDetails.previous_institute || 'N/A'}</span></p>
                        <p className="border-bottom pb-2"><strong>বর্তমান পেশা:</strong> <span className="float-end">{selectedStudentDetails.current_occupation || 'N/A'}</span></p>
                      </div>
                    </div>
                  </div>
                  <div className="modal-footer bg-light">
                    <button type="button" className="btn btn-secondary px-4 fw-bold" onClick={() => setSelectedStudentDetails(null)}>বন্ধ করুন</button>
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