import React from 'react';
import { FiCheckCircle, FiActivity, FiZap } from 'react-icons/fi';

const emotionAliasMap = {
    calm: 'calm',
    neutral: 'calm',
    natural: 'calm',
    happy: 'happy',
    joy: 'happy',
    sad: 'sad',
    sadness: 'sad',
    angry: 'angry',
    anger: 'angry',
    frustrated: 'angry',
    fearful: 'fearful',
    fear: 'fearful',
    anxious: 'fearful',
    surprised: 'surprised',
    surprise: 'surprised',
    excited: 'surprised',
    disgusted: 'disgusted',
    disgust: 'disgusted',
    uncertain: 'uncertain'
};

function normalizeEmissions(emissions) {
    const normalized = {};
    if (!emissions || typeof emissions !== 'object') return normalized;

    Object.entries(emissions).forEach(([rawKey, rawValue]) => {
        const key = String(rawKey || '').toLowerCase();
        const canonical = emotionAliasMap[key] || key;
        const value = Number(rawValue);
        if (!Number.isFinite(value)) return;
        normalized[canonical] = (normalized[canonical] || 0) + value;
    });

    return normalized;
}

const ProgressHistory = ({ emissions, confidence }) => {
    // Primary emotions out of the 6 detected via webcam ML
    const primaryEmotions = [
        { key: 'calm', label: 'Calm', color: 'bg-teal-400', shadow: 'shadow-teal-400/50' },
        { key: 'happy', label: 'Happy', color: 'bg-emerald-500', shadow: 'shadow-emerald-500/50' },
        { key: 'sad', label: 'Sad', color: 'bg-indigo-500', shadow: 'shadow-indigo-500/50' },
        { key: 'angry', label: 'Angry', color: 'bg-rose-500', shadow: 'shadow-rose-500/50' },
        { key: 'fearful', label: 'Fearful', color: 'bg-violet-500', shadow: 'shadow-violet-500/50' },
        { key: 'surprised', label: 'Surprised', color: 'bg-amber-500', shadow: 'shadow-amber-500/50' },
        { key: 'disgusted', label: 'Disgusted', color: 'bg-lime-500', shadow: 'shadow-lime-500/50' },
        { key: 'uncertain', label: 'Uncertain', color: 'bg-slate-500', shadow: 'shadow-slate-500/50' }
    ];

    if (!emissions) return null;
    const normalizedEmissions = normalizeEmissions(emissions);

    // Filter to only show emotions that have a value > 1% to reduce clutter
    const visibleEmotions = primaryEmotions
        .filter(e => normalizedEmissions[e.key] !== undefined && normalizedEmissions[e.key] > 0.01)
        .sort((a, b) => normalizedEmissions[b.key] - normalizedEmissions[a.key]);

    return (
        <div className="space-y-4 pt-1">
            <div className="flex items-center justify-between mb-3">
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-[0.2em] flex items-center gap-1.5"><FiActivity className="text-violet-400" /> Biometric Detail</p>
                {confidence !== undefined && confidence !== null ? (
                    <p className="text-[9px] font-bold text-teal-400 uppercase tracking-widest flex items-center gap-1"><FiCheckCircle /> {(confidence * 100).toFixed(0)}% Confidence</p>
                ) : (
                    <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase text-amber-500 bg-amber-500/10 border border-amber-500/20">Manual Entity</span>
                )}
            </div>

            <div className="space-y-3">
                {visibleEmotions.map((emotion) => {
                    const value = normalizedEmissions[emotion.key];
                    const percent = Math.round(value * 100);
                    return (
                        <div key={emotion.key} className="relative group">
                            <div className="flex justify-between items-end mb-1">
                                <span className="text-[9px] font-bold uppercase tracking-widest text-[#365c79] group-hover:text-[#1d4468] transition-colors w-20 truncate">
                                    {emotion.label}
                                </span>
                                <span className="text-[10px] font-black text-[#1d4468]">
                                    {percent}%
                                </span>
                            </div>
                            <div className="h-1.5 w-full bg-[#d8e8f8] rounded-full overflow-hidden flex shadow-inner">
                                <div
                                    className={`h-full ${emotion.color} rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(255,255,255,0.1)] relative`}
                                    style={{ width: `${percent}%` }}
                                >
                                    <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-white/30 to-transparent rounded-r-full pointer-events-none" />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            {confidence !== undefined && confidence !== null && (
                <div className="mt-4 pt-4 border-t border-[#d8e8f8]">
                    <p className="text-[9px] font-bold text-[#4b6f8a] uppercase tracking-widest mb-1.5 flex items-center gap-1.5"><FiZap className="text-amber-500" /> System Confidence</p>
                    <div className="h-0.5 w-full bg-[#d8e8f8] rounded-full overflow-hidden">
                        <div
                            className="h-full bg-gradient-to-r from-teal-500 to-cyan-400 transition-all duration-1000 ease-out"
                            style={{ width: `${confidence * 100}%` }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProgressHistory;
