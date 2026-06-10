import React, { useState, useEffect } from 'react';
import axios from 'axios';

function BatchPanel() {
  const [batches, setBatches] = useState([]);
  const [newBatchName, setNewBatchName] = useState('');

  const fetchBatches = async () => {
    try { const res = await axios.get('http://localhost:5000/api/batches'); setBatches(res.data); } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchBatches(); }, []);

  const handleCreateBatch = async (e) => {
    e.preventDefault();
    if (!newBatchName.trim()) return;
    try {
      await axios.post('http://localhost:5000/api/batches', { batch_name: newBatchName });
      setNewBatchName('');
      fetchBatches();
      alert('নতুন ব্যাচ সফলভাবে তৈরি হয়েছে!');
    } catch (err) { alert('ব্যাচ তৈরিতে সমস্যা হয়েছে।'); }
  };

  const handleDeleteBatch = async (id) => {
    if (!window.confirm('আপনি কি নিশ্চিতভাবে এই ব্যাচটি ডিলিট করতে চান?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/batches/${id}`);
      fetchBatches();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="row">
      <div className="col-md-5 mb-4">
        <div className="card p-4 shadow-sm border-0 rounded-3">
          <h5 className="fw-bold text-dark mb-3">➕ Create New Batch</h5>
          <form onSubmit={handleCreateBatch}>
            <div className="mb-3">
              <label className="form-label small fw-bold text-muted">Batch Name / Code</label>
              <input type="text" className="form-control" required placeholder="e.g., WDP-2601 or Batch-01" value={newBatchName} onChange={e => setNewBatchName(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary w-100 fw-bold shadow-sm">Save Batch</button>
          </form>
        </div>
      </div>
      <div className="col-md-7">
        <div className="card p-4 shadow-sm border-0 rounded-3">
          <h5 className="fw-bold text-dark mb-3">📋 Managed Active Batches</h5>
          <div className="table-responsive">
            <table className="table table-hover align-middle border-0">
              <thead className="table-light">
                <tr><th>Batch Name</th><th className="text-end">Action</th></tr>
              </thead>
              <tbody>
                {batches.length === 0 ? (
                  <tr><td colSpan="2" className="text-center text-muted py-3">কোনো ব্যাচ পাওয়া যায়নি</td></tr>
                ) : (
                  batches.map(b => (
                    <tr key={b.id}>
                      <td className="fw-semibold text-secondary">{b.batch_name}</td>
                      <td className="text-end"><button className="btn btn-sm btn-outline-danger px-3 rounded-pill" onClick={() => handleDeleteBatch(b.id)}>Delete</button></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BatchPanel;