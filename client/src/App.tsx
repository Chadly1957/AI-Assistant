import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import VideoGenerator from './components/VideoGenerator';
import FaceTraining from './components/FaceTraining';
import JobHistory from './components/JobHistory';
import './App.css';

type Tab = 'generate' | 'face-training' | 'history';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('generate');

  return (
    <div className="app">
      <Toaster position="top-right" />
      <header className="app-header">
        <div className="header-inner">
          <h1 className="logo">
            <span className="logo-icon">🎬</span>
            AI Video Generator
          </h1>
          <p className="tagline">Transform photos &amp; prompts into cinematic videos</p>
        </div>
      </header>

      <nav className="tab-nav">
        <button className={activeTab === 'generate' ? 'active' : ''} onClick={() => setActiveTab('generate')}>
          Generate Video
        </button>
        <button className={activeTab === 'face-training' ? 'active' : ''} onClick={() => setActiveTab('face-training')}>
          Face Training
        </button>
        <button className={activeTab === 'history' ? 'active' : ''} onClick={() => setActiveTab('history')}>
          Job History
        </button>
      </nav>

      <main className="app-main">
        {activeTab === 'generate' && <VideoGenerator />}
        {activeTab === 'face-training' && <FaceTraining />}
        {activeTab === 'history' && <JobHistory />}
      </main>

      <footer className="app-footer">
        <p>AI Video Generator — Powered by Replicate &amp; Stable Video Diffusion</p>
      </footer>
    </div>
  );
}

export default App;
