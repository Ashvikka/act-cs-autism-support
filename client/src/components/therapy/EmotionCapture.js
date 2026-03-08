import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { FiAlertCircle, FiBarChart2, FiCamera, FiCameraOff, FiCheckCircle, FiLoader, FiUpload } from 'react-icons/fi';

const emotionToCanonical = {
    joy: 'joy',
    happy: 'joy',
    sad: 'sadness',
    sadness: 'sadness',
    surprise: 'surprise',
    surprised: 'surprise',
    excited: 'surprise',
    fear: 'fear',
    fearful: 'fear',
    anxious: 'fear',
    anger: 'anger',
    angry: 'anger',
    frustrated: 'anger',
    disgust: 'anger',
    disgusted: 'anger',
    natural: 'natural',
    neutral: 'natural',
    calm: 'natural',
    uncertain: 'uncertain'
};

const emotionBarColors = {
    joy: 'bg-amber-500',
    sadness: 'bg-sky-500',
    surprise: 'bg-orange-400',
    fear: 'bg-red-400',
    anger: 'bg-rose-500',
    natural: 'bg-slate-500',
    uncertain: 'bg-slate-400'
};

function normalizeEmotionKey(value) {
    return String(value || '').trim().toLowerCase();
}

function toCanonicalEmotion(value) {
    const key = normalizeEmotionKey(value);
    return emotionToCanonical[key] || key || 'uncertain';
}

function toPercentage(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return 0;
    const pct = n <= 1 ? n * 100 : n;
    return Math.max(0, Math.min(100, pct));
}

function formatEmotionLabel(value) {
    const canonical = toCanonicalEmotion(value);
    return canonical === 'natural' ? 'natural' : canonical;
}

function buildBreakdown(prediction, detectedEmotion) {
    const sourceScores = prediction?.allPredictions || prediction?.rawPredictions || {};
    const normalized = {};

    Object.entries(sourceScores).forEach(([label, rawValue]) => {
        const canonical = toCanonicalEmotion(label);
        const score = Number(rawValue);
        if (!Number.isFinite(score)) return;
        normalized[canonical] = (normalized[canonical] || 0) + score;
    });

    const preferred = toCanonicalEmotion(detectedEmotion || prediction?.original || prediction?.emotion);
    if (preferred && preferred !== 'uncertain') {
        const scores = Object.values(normalized)
            .map((value) => Number(value))
            .filter((value) => Number.isFinite(value));
        const maxScore = scores.length ? Math.max(...scores) : 0;
        const currentScore = Number(normalized[preferred]);
        const safeCurrent = Number.isFinite(currentScore) ? currentScore : 0;
        if (safeCurrent <= maxScore && maxScore > 0) {
            normalized[preferred] = maxScore + 0.000001;
        }
    }

    return Object.entries(normalized)
        .filter(([label]) => label !== 'uncertain')
        .map(([label, score]) => ({ label, score: toPercentage(score) }))
        .sort((a, b) => b.score - a.score);
}

function buildPredictionPayload(responseData, latestEntry) {
    return {
        emotion: responseData?.prediction?.emotion || latestEntry?.emotion || 'uncertain',
        original: responseData?.prediction?.original || latestEntry?.originalLabel || latestEntry?.emotion || 'uncertain',
        confidence: responseData?.prediction?.confidence ?? latestEntry?.confidence ?? 0,
        allPredictions: responseData?.prediction?.allPredictions || latestEntry?.emotions || {},
        rawPredictions: responseData?.prediction?.rawPredictions || latestEntry?.rawEmotions || null
    };
}

const AnalysisPanel = ({ title, subtitle, prediction, isProcessing, statusMessage }) => {
    const detectedEmotion = prediction ? formatEmotionLabel(prediction.original || prediction.emotion) : '';
    const breakdown = buildBreakdown(prediction, detectedEmotion);
    const confidencePct = toPercentage(prediction?.confidence);

    return (
        <div className="h-full rounded-2xl border border-[#c9d6ff] bg-white p-3 md:p-4">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-[#1f3f5f]">
                    <span className="h-2 w-2 rounded-full bg-indigo-400" />
                    {title}
                </div>
                <span className="text-[10px] font-semibold text-[#4a6078]">{subtitle}</span>
            </div>

            {prediction ? (
                <>
                    <div className="rounded-xl bg-gradient-to-r from-sky-400 to-indigo-500 p-3 text-white">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-white/80">Detected Emotion</p>
                        <div className="mt-2 inline-flex rounded-full bg-amber-200 px-4 py-1 text-xl font-black lowercase text-amber-700">
                            {detectedEmotion}
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-white/40">
                            <div className="h-2 rounded-full bg-white" style={{ width: `${confidencePct.toFixed(2)}%` }} />
                        </div>
                        <p className="mt-1 text-right text-xs font-bold">{confidencePct.toFixed(2)}% Confidence</p>
                    </div>

                    <div className="mt-4">
                        <p className="mb-2 flex items-center gap-2 text-xs font-bold text-[#1f3f5f]">
                            <FiBarChart2 size={14} className="text-indigo-400" />
                            Detailed Emotion Breakdown
                        </p>
                        <div className="space-y-2">
                            {breakdown.map((item) => (
                                <div key={item.label} className="grid grid-cols-[64px_1fr_44px] items-center gap-2">
                                    <span className="text-[10px] font-bold uppercase text-[#2a4a67]">{item.label}</span>
                                    <div className="h-2 rounded-full bg-slate-100">
                                        <div
                                            className={`h-2 rounded-full ${emotionBarColors[item.label] || 'bg-slate-400'}`}
                                            style={{ width: `${item.score.toFixed(1)}%` }}
                                        />
                                    </div>
                                    <span className="text-[10px] font-bold text-[#2a4a67]">{item.score.toFixed(1)}%</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        disabled
                        className="mt-4 w-full rounded-lg bg-gradient-to-r from-indigo-500 to-sky-400 py-2 text-[11px] font-bold text-white opacity-90"
                    >
                        Applied to Profile
                    </button>

                    {isProcessing && <p className="mt-3 text-xs font-semibold text-blue-600">{statusMessage || 'Updating analysis...'}</p>}
                </>
            ) : (
                <div className="flex h-[316px] items-center justify-center rounded-xl border border-dashed border-[#d9e2ff] bg-slate-50/70 px-4 text-center">
                    {isProcessing ? (
                        <div className="space-y-2 text-slate-700">
                            <FiLoader size={20} className="mx-auto animate-spin text-blue-500" />
                            <p className="text-xs font-bold">{statusMessage || 'Running analysis...'}</p>
                        </div>
                    ) : (
                        <p className="text-xs font-semibold text-slate-700">No analysis yet for this method.</p>
                    )}
                </div>
            )}
        </div>
    );
};

const EmotionCapture = ({ childId, onCapture }) => {
    const [status, setStatus] = useState('idle'); // idle, ready, processing, success, error
    const [statusMessage, setStatusMessage] = useState('');
    const [stream, setStream] = useState(null);
    const [isLiveDetecting, setIsLiveDetecting] = useState(false);
    const [capturedImage, setCapturedImage] = useState('');
    const [uploadedImage, setUploadedImage] = useState(null);
    const [uploadedPreview, setUploadedPreview] = useState('');
    const [isUploadAnalyzing, setIsUploadAnalyzing] = useState(false);
    const [cameraPrediction, setCameraPrediction] = useState(null);
    const [uploadPrediction, setUploadPrediction] = useState(null);
    const [statusSource, setStatusSource] = useState('');
    const [lastCaptureAt, setLastCaptureAt] = useState(null);
    const [lastUploadAt, setLastUploadAt] = useState(null);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const uploadInputRef = useRef(null);
    const liveTimerRef = useRef(null);
    const isAnalyzingRef = useRef(false);

    const stopLiveDetection = () => {
        if (liveTimerRef.current) {
            clearInterval(liveTimerRef.current);
            liveTimerRef.current = null;
        }
        setIsLiveDetecting(false);
    };

    const stopCamera = () => {
        stopLiveDetection();
        if (stream) {
            stream.getTracks().forEach((track) => track.stop());
            setStream(null);
            if (videoRef.current) videoRef.current.srcObject = null;
        }
        setStatus('idle');
    };

    useEffect(() => {
        return () => {
            if (liveTimerRef.current) clearInterval(liveTimerRef.current);
            if (stream) stream.getTracks().forEach((track) => track.stop());
        };
    }, [stream]);

    useEffect(() => {
        return () => {
            if (uploadedPreview) URL.revokeObjectURL(uploadedPreview);
        };
    }, [uploadedPreview]);

    const startCamera = async () => {
        if (stream) return;
        try {
            const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
            if (videoRef.current) videoRef.current.srcObject = mediaStream;
            setStream(mediaStream);
            setStatus('ready');
            setStatusMessage('');
            setStatusSource('camera');
        } catch (error) {
            setStatus('error');
            setStatusMessage('Camera access denied or unavailable.');
            setStatusSource('camera');
        }
    };

    const captureFrameBlob = async () => {
        if (!videoRef.current || !canvasRef.current) return null;
        const video = videoRef.current;
        if (!video.videoWidth || !video.videoHeight) return null;

        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const imageData = canvas.toDataURL('image/jpeg');
        setCapturedImage(imageData);
        const blob = await (await fetch(imageData)).blob();
        return blob;
    };

    const analyzeCurrentFrame = async ({ notifyParent = true } = {}) => {
        if (isAnalyzingRef.current) return;
        if (!stream) {
            setStatus('error');
            setStatusMessage('Start the camera first.');
            setStatusSource('camera');
            return;
        }

        isAnalyzingRef.current = true;
        setStatus('processing');
        setStatusMessage('Analyzing emotion from captured frame...');
        setStatusSource('camera');

        try {
            const blob = await captureFrameBlob();
            if (!blob) throw new Error('Could not capture a valid frame from camera.');

            const formData = new FormData();
            formData.append('image', blob, 'capture.jpg');
            formData.append('source', 'camera');

            const response = await axios.post(`/api/emotion/recognize/${childId}`, formData);
            const history = response.data?.child?.emotionHistory || [];
            const latestEntry = history[history.length - 1];
            setCameraPrediction(buildPredictionPayload(response.data, latestEntry));
            setLastCaptureAt(new Date());
            setStatus('success');
            setStatusMessage('Analysis complete.');
            setStatusSource('camera');

            if (notifyParent && latestEntry && onCapture) onCapture(latestEntry);
        } catch (error) {
            setStatus('error');
            setStatusMessage(error?.response?.data?.message || error.message || 'Analysis failed. Please try again.');
            setStatusSource('camera');
        } finally {
            isAnalyzingRef.current = false;
        }
    };

    const handleCaptureAndAnalyze = async () => {
        await analyzeCurrentFrame({ notifyParent: true });
    };

    const handleUploadImageChange = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (uploadedPreview) URL.revokeObjectURL(uploadedPreview);
        setUploadedImage(file);
        setUploadedPreview(URL.createObjectURL(file));
        await analyzeUploadedImage(file);
    };

    const clearUploadedImage = () => {
        if (uploadedPreview) URL.revokeObjectURL(uploadedPreview);
        setUploadedImage(null);
        setUploadedPreview('');
        setIsUploadAnalyzing(false);
        if (uploadInputRef.current) uploadInputRef.current.value = '';
    };

    const analyzeUploadedImage = async (imageFile = uploadedImage) => {
        if (isAnalyzingRef.current) return;
        if (!imageFile) {
            setStatus('error');
            setStatusMessage('Choose an image first.');
            setStatusSource('upload');
            return;
        }

        isAnalyzingRef.current = true;
        setIsUploadAnalyzing(true);
        setStatus('processing');
        setStatusMessage('Analyzing uploaded image...');
        setStatusSource('upload');

        try {
            const formData = new FormData();
            formData.append('image', imageFile, imageFile.name || 'uploaded-image.jpg');
            formData.append('source', 'upload');

            const response = await axios.post(`/api/emotion/recognize/${childId}`, formData);
            const history = response.data?.child?.emotionHistory || [];
            const latestEntry = history[history.length - 1];

            setUploadPrediction(buildPredictionPayload(response.data, latestEntry));
            setLastUploadAt(new Date());
            setStatus('success');
            setStatusMessage('Image upload analysis complete.');
            setStatusSource('upload');

            if (latestEntry && onCapture) onCapture(latestEntry);
        } catch (error) {
            setStatus('error');
            setStatusMessage(error?.response?.data?.message || error.message || 'Analysis failed. Please try again.');
            setStatusSource('upload');
        } finally {
            isAnalyzingRef.current = false;
            setIsUploadAnalyzing(false);
        }
    };

    const startLiveDetection = async () => {
        if (!stream) {
            await startCamera();
        }

        if (liveTimerRef.current) return;
        setIsLiveDetecting(true);
        setStatus('processing');
        setStatusMessage('Live detection running every 3 seconds.');
        setStatusSource('camera');

        await analyzeCurrentFrame({ notifyParent: false });
        liveTimerRef.current = setInterval(() => {
            analyzeCurrentFrame({ notifyParent: false });
        }, 3000);
    };

    const cameraStatusText = stream ? (isLiveDetecting ? 'Live Detection On' : 'Camera On') : 'Camera Off';
    const isCameraProcessing = status === 'processing' && statusSource === 'camera';
    const isUploadProcessing = status === 'processing' && statusSource === 'upload';
    const isCameraError = status === 'error' && statusSource === 'camera';
    const isUploadError = status === 'error' && statusSource === 'upload';

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <div className="h-full rounded-2xl border border-[#b0daf4]/65 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] p-3 shadow-[0_6px_16px_rgba(92,171,228,0.16)] md:p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#4b8fe8]/22 bg-[#4b8fe8]/15 text-[#3478be]">
                                <FiCamera size={15} />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-[#123c5d]">Live Camera Detection</h3>
                                <p className="text-xs text-[#2c5a7c]">Capture real-time emotion snapshots with your camera</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold text-[#2c5a7c]">
                            <span className={`h-2 w-2 rounded-full ${stream ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                            {cameraStatusText}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                        <div className="rounded-xl border border-dashed border-[#b8c8ff] bg-white p-2">
                            <div className="relative flex h-[210px] items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                                <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
                                <canvas ref={canvasRef} className="hidden" />
                                {!stream && (
                                    <div className="text-center text-slate-700">
                                        <FiCameraOff size={22} className="mx-auto mb-2" />
                                        <p className="text-xs font-semibold">Start the camera to preview</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#d9e2ff] bg-white p-2">
                            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#234565]">
                                <FiCheckCircle className="text-emerald-500" size={14} />
                                Captured Image
                            </div>
                            <div className="flex h-[210px] items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                                {capturedImage ? (
                                    <img src={capturedImage} alt="Captured frame" className="h-full w-full object-cover" />
                                ) : (
                                    <p className="text-xs font-semibold text-slate-700">No capture yet</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={startCamera}
                            disabled={!!stream}
                            className="rounded-lg bg-blue-500 px-4 py-2 text-[11px] font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Start Camera
                        </button>
                        <button
                            type="button"
                            onClick={stopCamera}
                            disabled={!stream}
                            className="rounded-lg bg-slate-200 px-4 py-2 text-[11px] font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Stop Camera
                        </button>
                        <button
                            type="button"
                            onClick={handleCaptureAndAnalyze}
                            disabled={!stream || status === 'processing'}
                            className="rounded-lg bg-slate-200 px-4 py-2 text-[11px] font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Capture & Analyze
                        </button>
                        <button
                            type="button"
                            onClick={isLiveDetecting ? stopLiveDetection : startLiveDetection}
                            disabled={!stream || status === 'processing'}
                            className={`rounded-lg px-4 py-2 text-[11px] font-bold disabled:cursor-not-allowed disabled:opacity-50 ${isLiveDetecting ? 'bg-rose-100 text-rose-600' : 'bg-slate-200 text-slate-700'}`}
                        >
                            {isLiveDetecting ? 'Stop Live Detection' : 'Start Live Detection'}
                        </button>
                    </div>

                    <div className="mt-2 space-y-1 text-[11px] text-slate-700">
                        <p>Live detection captures a frame every 3 seconds.</p>
                        <p className="font-semibold text-slate-800">
                            Last capture: {lastCaptureAt ? lastCaptureAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'N/A'}
                        </p>
                        {isCameraProcessing && <p className="font-semibold text-blue-600">{statusMessage}</p>}
                    </div>

                    {isCameraError && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-600">
                            <FiAlertCircle size={14} />
                            {statusMessage}
                        </div>
                    )}
                </div>

                <AnalysisPanel
                    title="Analysis Complete"
                    subtitle="Camera emotion insights"
                    prediction={cameraPrediction}
                    isProcessing={isCameraProcessing}
                    statusMessage={statusMessage}
                />
            </div>

            <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <div className="h-full rounded-2xl border border-[#b0daf4]/65 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] p-3 shadow-[0_6px_16px_rgba(92,171,228,0.16)] md:p-4">
                    <div className="mb-3 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#4b8fe8]/22 bg-[#4b8fe8]/15 text-[#3478be]">
                                <FiUpload size={15} />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-[#123c5d]">Image Upload Detection</h3>
                                <p className="text-xs text-[#2c5a7c]">Upload a photo to analyze emotion from a still image</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold text-[#2c5a7c]">
                            <span className={`h-2 w-2 rounded-full ${uploadedImage ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                            {uploadedImage ? 'Image Selected' : 'No Image'}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                        <div className="rounded-xl border border-dashed border-[#b8c8ff] bg-white p-3">
                            <p className="text-xs font-semibold text-[#234565]">Upload Image</p>
                            <p className="mt-1 text-[11px] text-[#486279]">Supported formats: JPG, PNG, WEBP</p>
                            <div className="mt-3 flex h-[200px] items-center justify-center rounded-lg bg-slate-100 px-4 text-center">
                                {isUploadAnalyzing ? (
                                    <div className="space-y-2 text-slate-700">
                                        <FiLoader size={20} className="mx-auto animate-spin text-blue-500" />
                                        <p className="text-xs font-bold">Detecting emotion...</p>
                                    </div>
                                ) : uploadedImage ? (
                                    <div className="space-y-1">
                                        <p className="text-xs font-bold text-[#234565]">{uploadedImage.name}</p>
                                        <p className="text-[11px] text-slate-700">{(uploadedImage.size / (1024 * 1024)).toFixed(2)} MB</p>
                                    </div>
                                ) : (
                                    <p className="text-xs font-semibold text-slate-700">Choose an image to preview and analyze</p>
                                )}
                            </div>
                        </div>

                        <div className="rounded-xl border border-[#d9e2ff] bg-white p-2">
                            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#234565]">
                                <FiCheckCircle className="text-emerald-500" size={14} />
                                Uploaded Preview
                            </div>
                            <div className="flex h-[220px] items-center justify-center overflow-hidden rounded-lg bg-slate-100 p-2">
                                {uploadedPreview ? (
                                    <img
                                        src={uploadedPreview}
                                        alt="Uploaded preview"
                                        className="h-full w-full rounded-md bg-white object-contain"
                                    />
                                ) : (
                                    <p className="text-xs font-semibold text-slate-700">No image selected</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <label
                            htmlFor="emotion-image-upload"
                            className="cursor-pointer rounded-lg bg-blue-500 px-4 py-2 text-[11px] font-bold text-white"
                        >
                            Choose Image
                        </label>
                        <input
                            id="emotion-image-upload"
                            ref={uploadInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleUploadImageChange}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={analyzeUploadedImage}
                            disabled={!uploadedImage || status === 'processing'}
                            className="rounded-lg bg-slate-200 px-4 py-2 text-[11px] font-bold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Analyze Again
                        </button>
                        <button
                            type="button"
                            onClick={clearUploadedImage}
                            disabled={!uploadedImage || status === 'processing'}
                            className="rounded-lg bg-slate-200 px-4 py-2 text-[11px] font-bold text-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Clear
                        </button>
                    </div>

                    <div className="mt-2 space-y-1 text-[11px] text-slate-700">
                        <p>Upload a clear face image for better emotion accuracy.</p>
                        <p className="font-semibold text-slate-800">
                            Last upload: {lastUploadAt ? lastUploadAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'N/A'}
                        </p>
                        {isUploadProcessing && <p className="font-semibold text-blue-600">{statusMessage}</p>}
                    </div>

                    {isUploadError && (
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-600">
                            <FiAlertCircle size={14} />
                            {statusMessage}
                        </div>
                    )}
                </div>

                <AnalysisPanel
                    title="Analysis Complete"
                    subtitle="Uploaded image emotion insights"
                    prediction={uploadPrediction}
                    isProcessing={isUploadProcessing}
                    statusMessage={statusMessage}
                />
            </div>
        </div>
    );
};

export default EmotionCapture;
