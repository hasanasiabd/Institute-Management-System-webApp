import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// বুটস্ট্র্যাপ সিএসএস (Bootstrap CSS) ইমপোর্ট করা হলো, যাতে পুরো অ্যাপে বুটস্ট্র্যাপের ডিজাইন কাজ করে
import 'bootstrap/dist/css/bootstrap.min.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);