import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, BookOpen, Download, FastForward } from 'lucide-react';

export default function GenerationProgress({ formData, onReset }) {
    const [logs, setLogs] = useState([]);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState('Initializing AI Engines...');
    const [isComplete, setIsComplete] = useState(false);
    const [generatedTitle, setGeneratedTitle] = useState('');
    const [finalBookContent, setFinalBookContent] = useState('');
    const logRef = useRef(null);

    useEffect(() => {
        if (logRef.current) {
            logRef.current.scrollTop = logRef.current.scrollHeight;
        }
    }, [logs]);

    useEffect(() => {
        const pushStream = async () => {
            try {
                const API_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'https://paradisewriteai-backend.onrender.com';
                const response = await fetch(`${API_BASE_URL}/api/generate/start`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(formData)
                });

                if (!response.body) return;

                const reader = response.body.getReader();
                const decoder = new TextDecoder("utf-8");

                let isDone = false;
                let buffer = '';

                while (!isDone) {
                    const { value, done } = await reader.read();
                    isDone = done;
                    if (value) {
                        buffer += decoder.decode(value, { stream: true });
                        const parts = buffer.split('\n\n');
                        buffer = parts.pop(); // keep the last incomplete chunk in the buffer

                        for (let part of parts) {
                            if (part.startsWith('data: ')) {
                                const jsonStr = part.replace('data: ', '');
                                if (jsonStr.trim()) {
                                    try {
                                        const data = JSON.parse(jsonStr);
                                        if (data.type === 'status') {
                                            setStatus(data.data.message);
                                            setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: data.data.message, type: 'generating' }]);
                                        } else if (data.type === 'title') {
                                            setGeneratedTitle(data.data.title);
                                            setFinalBookContent(`# ${data.data.title}\n\n`);
                                            setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: `Title generated: "${data.data.title}"`, type: 'success' }]);
                                        } else if (data.type === 'outline') {
                                            setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: `Outline finalized with ${data.data.outline.length} sections.`, type: 'success' }]);
                                        } else if (data.type === 'progress') {
                                            setProgress(prev => Math.min(prev + (100 / (formData.chapters * 2)), 99));
                                            setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: `Drafting update: ${data.data.chapterName} - ${data.data.progress}%`, type: 'info' }]);
                                        } else if (data.type === 'complete') {
                                            setStatus('Generation Complete! Ready to Publish.');
                                            setProgress(100);
                                            setIsComplete(true);
                                            if (data.data.fullBook) {
                                                setFinalBookContent(data.data.fullBook);
                                            }
                                            setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: 'Book successfully generated and polished!', type: 'success' }]);
                                        }
                                    } catch (e) {
                                        console.error("Error parsing JSON chunk:", e, "Raw String:", jsonStr.substring(0, 100) + '...');
                                    }
                                }
                            }
                        }
                    }
                }
            } catch (err) {
                console.error(err);
                setLogs(prev => [...prev, { time: new Date().toLocaleTimeString(), msg: 'Failed to connect to AI engine. Defaulting to Mock mode if offline.', type: 'error' }]);
            }
        };

        pushStream();
    }, [formData]);

    return (
        <div className="glass-panel output-area">
            <div className="progress-header">
                <div>
                    <h2 style={{ fontSize: '24px', marginBottom: '8px' }}>{generatedTitle || 'Generating Your Book...'}</h2>
                    <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {!isComplete && <div className="pulse" style={{ width: '8px', height: '8px', background: 'var(--accent-primary)', borderRadius: '50%' }}></div>}
                        {status}
                    </div>
                </div>
            </div>

            <div className="progress-bar-container" style={{ marginTop: '20px' }}>
                <div className="progress-bar-fill" style={{ width: `${progress}%` }}></div>
            </div>

            <div className="log-container" ref={logRef}>
                {logs.map((log, index) => (
                    <div key={index} className={`log-entry ${log.type}`}>
                        <span className="timestamp">[{log.time}]</span>
                        {log.msg}
                    </div>
                ))}
            </div>

            {isComplete && (
                <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'center' }}>
                    <button className="btn-primary" style={{ background: 'rgba(255,255,255,0.1)' }} onClick={() => onReset({ title: generatedTitle, fullBook: finalBookContent })}>
                        View Polished Book Context
                    </button>
                    <button className="btn-primary" style={{ background: 'rgba(255,255,255,0.1)', marginLeft: '12px' }} onClick={() => onReset()}>
                        Start New Book
                    </button>
                </div>
            )}
        </div>
    );
}
