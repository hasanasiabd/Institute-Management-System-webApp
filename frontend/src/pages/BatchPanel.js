import React, { useState, useEffect } from 'react';
import axios from 'axios';

function BatchPanel() {
  const [batches, setBatches] = useState([]);
  const [newBatchName, setNewBatchName] = useState('');

  const fetchBatches = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/batches');
      setBatches(res.data);
    } catch (err) {
      console.error("Error fetching batches:", err);
    }
  };

  useEffect(() => {
    fetchBatches();
  }, []);

  const handleAddBatch = async (e) => {
    e.preventDefault();
    if (!newBatchName.trim()) return;
    try {
      await axios.post('http://localhost:5000/api/batches', { batch_name: newBatchName });
      setNewBatchName('');
      fetchBatches();
      alert('নতুন ব্যাচ সফলভাবে তৈরি হয়েছে!');
    } catch (err) {
      alert(err.response?.data?.error || 'ব্যাচ যোগ করতে সমস্যা হয়েছে।');
    }
  };

  const handleDeleteBatch = async (id) => {
    if (!window.confirm('আপনি কি নিশ্চিতভাবে এই ব্যাচটি ডিলিট করতে চান?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/batches/${id}`);
      fetchBatches();
      alert('ব্যাচটি সফলভাবে মুছে ফেলা হয়েছে।');
    } catch (err) {
      alert('ব্যাচ ডিলিট করতে সমস্যা হয়েছে।');
    }
  };

  return (
    <div className="card p-4 shadow-sm border-0">
      <h3 className="mb-4 text-dark border-bottom pb-2 fw-bold">🛠️ Batch Management Panel</h3>
      <div className="row">
        {/* বাম পাশ: ব্যাচ যোগ করার ফর্ম */}
        <div className="col-md-5 mb-4">
          <div className="card p-3 bg-white border shadow-sm rounded">
            <h5 className="fw-bold text-primary mb-3">＋ Add New Batch</h5>
            <form onSubmit={handleAddBatch}>
              <div className="mb-3">
                <label className="form-label small fw-bold">Batch Name / Code</label>
                <input 
                  type="text" 
                  className="form-control" 
                  required 
                  placeholder="e.g., MERN-2601 or WDD-05" 
                  value={newBatchName} 
                  onChange={(e) => setNewBatchName(e.target.value)} 
                />
              </div>
              <button type="submit" className="btn btn-primary w-100 fw-bold">Save Batch</button>
            </form>
          </div>
        </div>

        {/* ডান পাশ: ব্যাচ লিস্ট */}
        <div className="col-md-7">
          <div className="card p-3 bg-white border shadow-sm rounded">
            <h5 className="fw-bold text-success mb-3">📋 Managed Active Batches</h5>
            <div className="table-responsive" style={{ maxHeight: '350px', overflowY: 'auto' }}>
              <table className="table table-striped table-hover align-middle border text-center">
                <thead className="table-dark">
                  <tr>
                    <th>SL</th>
                    <th>Batch Name</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {batches.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="text-muted py-3">কোনো ব্যাচ পাওয়া যায়নি।</td>
                    </tr>
                  ) : (
                    batches.map((b, index) => (
                      <tr key={b.id}>
                        <td>{index + 1}</td>
                        <td className="fw-bold text-secondary">{b.batch_name}</td>
                        <td>
                          <button 
                            className="btn btn-sm btn-outline-danger" 
                            onClick={() => handleDeleteBatch(b.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BatchPanel;