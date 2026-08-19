'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '../../components/ProtectedRoute';
import api from '../../lib/api';
import { useAuthStore } from '../../store/useAuthStore';
import { sanitizeText } from '../../lib/sanitize';

interface ParsedResume {
  name?: string;
  skills?: string[];
  experience?: any[];
  education?: any[];
}

export default function ResumePage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [parsedData, setParsedData] = useState<ParsedResume | null>(null);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if user already has a resume on load
  useEffect(() => {
    const fetchResume = async () => {
      if (!user?.id) return;
      try {
        const res = await api.get(`/resume/${user.id}`);
        // FIX: Safely check both possible backend structures
        const fetchedData = res.data?.resume?.parsedData || res.data?.parsedData;
        if (fetchedData) {
          setParsedData(fetchedData);
        }
      } catch (err: any) {
        if (err.response?.status !== 404) {
          console.error('Error fetching resume:', err);
        }
      } finally {
        setLoadingInitial(false);
      }
    };
    fetchResume();
  }, [user?.id]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && droppedFile.type === 'application/pdf') {
      setFile(droppedFile);
      setError('');
    } else {
      setError('Please upload a valid PDF file.');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      setFile(selectedFile);
      setError('');
    } else if (selectedFile) {
      setError('Please upload a valid PDF file.');
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/resume/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      
      // CRITICAL FIX: Extracting data from the correct backend nested object
      setParsedData(res.data.resume.parsedData);
      setFile(null); 
    } catch (err: any) {
      console.error('Upload failed:', err);
      setError(err.response?.data?.error || 'Failed to upload and parse resume. Try again.');
    } finally {
      setUploading(false);
    }
  };

  if (loadingInitial) {
    return (
      <ProtectedRoute>
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background text-textMain pb-16 relative overflow-hidden">
        {/* Subtle background glow from old design */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/10 blur-[120px] rounded-full pointer-events-none" />

        <header className="h-16 border-b border-white/10 bg-surface flex items-center justify-between px-6 sticky top-0 z-20">
          <h1 className="font-bold text-lg tracking-tight">Your Profile & Resume</h1>
          <button
            onClick={() => router.push('/dashboard')}
            className="text-sm font-medium text-textMuted hover:text-white transition-colors"
          >
            Back to Dashboard
          </button>
        </header>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 mt-8 relative z-10">
          
          {/* Upload Section */}
          <div className="bg-surface border border-white/10 rounded-2xl p-6 sm:p-10 mb-8 shadow-sm">
            <h2 className="text-xl font-bold mb-2">Upload Resume</h2>
            <p className="text-sm text-textMuted mb-6">
              Upload your latest PDF resume. Our AI will analyze your skills to tailor your upcoming interview questions.
            </p>

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center transition-all ${
                isDragging 
                  ? 'border-primary bg-primary/5 scale-[1.01]' 
                  : file 
                    ? 'border-success/50 bg-success/5'
                    : 'border-white/20 bg-background hover:bg-white/[0.02]'
              }`}
            >
              {file ? (
                <>
                  <div className="w-16 h-16 bg-success/20 rounded-full flex items-center justify-center mb-4 text-success">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{file.name}</h3>
                  <p className="text-sm text-textMuted mb-6">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setFile(null)}
                      className="text-sm px-4 py-2 border border-white/10 rounded-lg hover:bg-white/5 transition-colors"
                      disabled={uploading}
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleUpload}
                      disabled={uploading}
                      className="bg-primary hover:bg-primaryHover text-white text-sm font-semibold px-6 py-2 rounded-lg transition-colors shadow-lg shadow-primary/25 flex items-center gap-2 disabled:opacity-50"
                    >
                      {uploading ? (
                        <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Analyzing...</>
                      ) : (
                        'Extract Data'
                      )}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-16 h-16 bg-white/5 rounded-full flex items-center justify-center mb-4 text-textMuted group-hover:text-primary transition-colors">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Drag & drop your PDF</h3>
                  <p className="text-sm text-textMuted mb-6">PDF files only (Max 5MB)</p>
                  <input 
                    type="file" 
                    accept="application/pdf" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-surfaceHover hover:bg-white/10 text-textMain px-6 py-2.5 rounded-lg border border-white/10 transition-colors font-medium text-sm"
                  >
                    Browse Files
                  </button>
                </>
              )}
            </div>
            
            {error && (
              <div className="bg-error/10 border border-error/50 text-error p-4 rounded-xl mt-6 text-sm flex items-center gap-3">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </div>
            )}
          </div>

          {/* Parsed Data Preview (Visible only after successful upload) */}
          {parsedData && (
            <div className="bg-surface border border-white/10 rounded-2xl p-6 sm:p-10 shadow-xl animate-fade-in-up">
              <div className="flex items-center justify-between mb-8 pb-6 border-b border-white/5">
                <div>
                  <h2 className="text-2xl font-bold flex items-center gap-2 mb-1">
                    <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                    AI Extracted Profile
                  </h2>
                  <p className="text-success text-sm font-medium flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-success animate-pulse"></span>
                    Resume parsed successfully
                  </p>
                </div>
              </div>

              {parsedData.name && (
                <div className="mb-8">
                  <p className="text-xs text-textMuted uppercase tracking-wider font-semibold mb-1">Candidate Name</p>
                  <p className="text-lg font-medium">{sanitizeText(parsedData.name)}</p>
                </div>
              )}

              {parsedData.skills && parsedData.skills.length > 0 && (
                <div className="mb-6">
                  <p className="text-xs text-textMuted uppercase tracking-wider font-semibold mb-3">Top Skills Detected</p>
                  <div className="flex flex-wrap gap-2">
                    {parsedData.skills.map((skill, idx) => (
                      <span key={idx} className="bg-primary/10 border border-primary/20 text-primary text-sm px-3 py-1.5 rounded-full font-medium">
                        {sanitizeText(skill)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-10 flex justify-end">
                <button 
                  onClick={() => router.push('/interview/setup')}
                  className="bg-primary hover:bg-primaryHover text-white font-bold px-8 py-3 rounded-xl transition-all shadow-lg shadow-primary/25 flex items-center gap-2 hover:-translate-y-0.5"
                >
                  Configure Interview 
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </ProtectedRoute>
  );
}