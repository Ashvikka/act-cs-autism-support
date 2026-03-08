import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import { format } from 'date-fns';
import { FiPieChart } from 'react-icons/fi';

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

function normalizeEmotionLabel(label) {
    const key = String(label || '').toLowerCase();
    return emotionAliasMap[key] || key || 'uncertain';
}

const EmotionAnalytics = ({ data, trendStartAt = null, onResetTrend }) => {
    if (!data || data.length === 0) return null;

    const emotionCounts = data.reduce((acc, entry) => {
        const emotionName = normalizeEmotionLabel(entry.emotion);
        acc[emotionName] = (acc[emotionName] || 0) + 1;
        return acc;
    }, {});

    const pieData = Object.keys(emotionCounts).map(key => ({
        name: key,
        value: emotionCounts[key]
    }));

    const lineData = data
        .filter(entry => entry.confidence !== undefined && entry.confidence !== null)
        .filter((entry) => {
            if (!trendStartAt) return true;
            if (!entry.timestamp) return false;
            return new Date(entry.timestamp) >= new Date(trendStartAt);
        })
        .map(entry => ({
            time: entry.timestamp ? format(new Date(entry.timestamp), 'MMM d, h:mm a') : 'N/A',
            confidence: Math.round(entry.confidence * 100)
        }))
        .reverse();

    const COLORS = {
        happy: '#1F9D78',
        sad: '#3D63C8',
        angry: '#C53030',
        fearful: '#2F6FAF',
        surprised: '#1D4ED8',
        disgusted: '#0F766E',
        calm: '#2563EB',
        uncertain: '#64748B',
        neutral: '#475569'
    };

    return (
        <div className="space-y-6">
            <div className="mb-6 flex items-center justify-between gap-3">
                <h3 className="text-3xl font-black text-[#0f2850] flex items-center gap-2">
                    <FiPieChart className="text-teal-600" /> Biometric Analysis
                </h3>
                {onResetTrend && (
                    <button
                        type="button"
                        onClick={onResetTrend}
                        className="rounded-lg border border-[#a8c3ff] bg-white/70 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-widest text-slate-800 hover:bg-white"
                    >
                        Clear Trend
                    </button>
                )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-[0.8fr_1.2fr] gap-8 items-center rounded-3xl border border-[#9fcbea]/65 bg-gradient-to-br from-[rgba(212,232,255,0.42)] via-[rgba(176,214,247,0.34)] to-[rgba(141,223,234,0.30)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.32)]">
                {/* Pie Chart */}
                <div className="h-64 flex flex-col pt-4">
                    <p className="text-[12px] font-black text-[#1d4468] uppercase tracking-widest text-center mb-2">State Distribution</p>
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={pieData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                                stroke="none"
                            >
                                {pieData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#64748b'} className="filter drop-shadow-[0_0_8px_rgba(107,156,246,0.25)]" />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ backgroundColor: '#ffffff', borderColor: 'rgba(107,156,246,0.24)', borderRadius: '12px' }}
                                itemStyle={{ color: '#0f172a', fontSize: '12px', fontWeight: 800, textTransform: 'capitalize' }}
                                labelStyle={{ display: 'none' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Line Chart */}
                <div className="h-64 flex flex-col pt-4">
                    <p className="text-[12px] font-black text-[#1d4468] uppercase tracking-widest text-center mb-2">System Confidence Trend</p>
                    {lineData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={lineData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(107,156,246,0.14)" />
                                <XAxis dataKey="time" tick={{ fill: '#1f2937', fontSize: 11, fontWeight: 800 }} axisLine={false} tickLine={false} />
                                <YAxis domain={[0, 100]} tick={{ fill: '#1f2937', fontSize: 11, fontWeight: 800 }} axisLine={false} tickLine={false} />
                                <Tooltip
                                    cursor={{ stroke: 'rgba(107,156,246,0.2)' }}
                                    contentStyle={{ backgroundColor: '#ffffff', borderColor: 'rgba(107,156,246,0.24)', borderRadius: '12px' }}
                                    itemStyle={{ color: '#0f172a', fontWeight: 800, fontSize: '12px' }}
                                    labelStyle={{ color: '#1e293b', fontSize: '10px', fontWeight: 700 }}
                                />
                                <Line type="monotone" dataKey="confidence" stroke="#1E3A8A" strokeWidth={3} dot={{ r: 4, fill: '#1E3A8A', strokeWidth: 2, stroke: '#ffffff' }} activeDot={{ r: 6, shadow: '0 0 10px rgba(30,58,138,0.45)' }} />
                            </LineChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#9fcbea]/60 bg-[rgba(132,176,251,0.18)] text-[10px] font-black uppercase tracking-widest m-4 text-center px-3 text-[#1d4468]">
                            {trendStartAt ? 'Trend cleared. Capture new points to start again.' : 'Not enough automated data points'}
                        </div>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-2">
                {pieData.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-lg border border-[#9fcbea]/60 bg-[rgba(132,176,251,0.20)] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1d4468]">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[d.name] || '#64748b' }}></span>
                        {d.name} <span className="ml-1 font-black text-[#0f2850]">({d.value})</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default EmotionAnalytics;
