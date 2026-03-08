import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import { FiActivity, FiArrowLeft, FiCheck, FiCheckCircle } from 'react-icons/fi';
import ActivityModal from '../../components/therapy/ActivityModal';

const SUGGESTED_INTERESTS = [
    { label: 'Trains', icon: '🚆' },
    { label: 'Cartoons', icon: '🎬' },
    { label: 'Music', icon: '🎵' },
    { label: 'Dance', icon: '💃' },
    { label: 'Art', icon: '🎨' },
    { label: 'Sports', icon: '⚽' },
    { label: 'Puzzles', icon: '🧩' },
    { label: 'Nature', icon: '🍃' },
    { label: 'Reading', icon: '📖' },
    { label: 'Crafting', icon: '✂️' },
    { label: 'Stories', icon: '📚' },
    { label: 'Peace', icon: '🕊️' },
    { label: 'Play-Based', icon: '🎮' },
    { label: 'Movement', icon: '🏃' },
    { label: 'Vehicles', icon: '🚗' },
    { label: 'Dinosaurs', icon: '🦖' },
    { label: 'Animals', icon: '🐶' },
    { label: 'Drawing', icon: '🖌️' }
];

const INTEREST_TILE_STYLES = [
    'from-rose-300 to-pink-300 border-rose-500/60',
    'from-amber-200 to-orange-300 border-orange-500/60',
    'from-lime-200 to-emerald-300 border-emerald-500/60',
    'from-violet-200 to-purple-300 border-violet-500/60',
    'from-fuchsia-200 to-rose-300 border-fuchsia-500/60',
    'from-yellow-200 to-amber-300 border-amber-500/60'
];

const FINANCIAL_OPTIONS = [
    { value: 'low', label: 'financially poor', fieldClass: 'bg-[#fff1f3] border-[#f8c4cc] text-[#a2123b]' },
    { value: 'medium', label: 'financialy stable', fieldClass: 'bg-[#fff8e8] border-[#f3d59a] text-[#8a5a00]' },
    { value: 'high', label: 'financially rich', fieldClass: 'bg-[#ecfdf3] border-[#b8ecd0] text-[#0f6b45]' }
];

const SOCIAL_OPTIONS = [
    { value: 'alone', label: 'alone', fieldClass: 'bg-[#f2f4ff] border-[#cfd5ff] text-[#3f4f9f]' },
    { value: 'with-parent', label: 'with parents', fieldClass: 'bg-[#e8f9f6] border-[#a9e6db] text-[#0f766e]' },
    { value: 'community', label: 'community', fieldClass: 'bg-[#f3edff] border-[#d7c6ff] text-[#6d28d9]' }
];

const FIELD_BASE_CLASS =
    'mt-2 w-full rounded-xl border border-slate-500/40 bg-[#1b2640]/85 px-4 py-3 text-slate-100 font-medium text-sm outline-none focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20 placeholder:text-slate-500 transition-all';

const STATUS_FIELD_BASE_CLASS =
    'mt-2 w-full rounded-xl border px-4 py-3 text-sm font-bold outline-none transition-all bg-[#eef4ff] text-[#1f3a64] border-[#c1d6fb] focus:border-[#78a8f8] focus:ring-2 focus:ring-[#78a8f8]/25';

const STATUS_OPTION_STYLE = { backgroundColor: '#eef4ff', color: '#1f3a64' };

function normalizeInterest(value) {
    return String(value || '').trim().toLowerCase();
}

function parseInterests(raw) {
    return String(raw || '')
        .split(',')
        .map((item) => normalizeInterest(item))
        .filter(Boolean);
}

function normalizeSocialStatus(value) {
    const key = String(value || '').trim().toLowerCase();
    if (key === 'group') return 'community';
    if (key === 'with-parent' || key === 'alone' || key === 'community') return key;
    return 'alone';
}

const RecommendationInputs = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);
    const [applyError, setApplyError] = useState('');
    const [recommendations, setRecommendations] = useState([]);
    const [selectedActivity, setSelectedActivity] = useState(null);
    const [form, setForm] = useState({
        interests: '',
        financialStatus: 'medium',
        socialStatus: 'alone'
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                const res = await axios.get(`/api/parent/children/${id}`);
                const child = res.data?.child;
                const defaults = {
                    interests: (child?.interests || []).join(', '),
                    financialStatus: child?.financialStatus || 'medium',
                    socialStatus: normalizeSocialStatus(child?.socialStatus || 'alone')
                };

                const storedRaw = localStorage.getItem(`recommendationInputs:${id}`);
                if (storedRaw) {
                    try {
                        const parsed = JSON.parse(storedRaw);
                        setForm({
                            interests: parsed?.interests ?? defaults.interests,
                            financialStatus: parsed?.financialStatus || defaults.financialStatus,
                            socialStatus: normalizeSocialStatus(parsed?.socialStatus || defaults.socialStatus)
                        });
                    } catch {
                        setForm(defaults);
                    }
                } else {
                    setForm(defaults);
                }
            } catch (error) {
                console.error('Failed to load recommendation inputs:', error);
            } finally {
                try {
                    const cachedRaw = localStorage.getItem(`recommendationResults:${id}`);
                    if (cachedRaw) {
                        const parsed = JSON.parse(cachedRaw);
                        const cachedItems = Array.isArray(parsed?.items) ? parsed.items : [];
                        setRecommendations(cachedItems);
                    }
                } catch {
                    // ignore cache parse issues
                }
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const handleApply = async () => {
        setSaving(true);
        setSaved(false);
        setApplyError('');
        const uniqueInterests = [...new Set(parseInterests(form.interests))];
        const payload = {
            interests: uniqueInterests.join(', '),
            financialStatus: form.financialStatus,
            socialStatus: form.socialStatus
        };

        try {
            localStorage.setItem(`recommendationInputs:${id}`, JSON.stringify(payload));

            const response = await axios.get(`/api/activities/recommend/${id}`, {
                params: {
                    interests: payload.interests,
                    financialStatus: payload.financialStatus,
                    socialStatus: payload.socialStatus,
                    limit: 6
                }
            });

            const items = Array.isArray(response.data) ? response.data : (response.data?.activities || []);
            localStorage.setItem(
                `recommendationResults:${id}`,
                JSON.stringify({
                    items,
                    generatedAt: new Date().toISOString()
                })
            );
            setRecommendations(items);

            setSaved(true);
        } catch (error) {
            console.error('Failed to apply recommendation inputs:', error);
            setApplyError('Could not generate recommendations. Please check server/Ollama and try again.');
        } finally {
            setSaving(false);
        }
    };

    const toggleSuggestedInterest = (label) => {
        const target = normalizeInterest(label);
        const current = parseInterests(form.interests);
        const has = current.includes(target);

        const next = has
            ? current.filter((item) => item !== target)
            : [...current, target];

        setForm((prev) => ({ ...prev, interests: next.join(', ') }));
    };

    const selectedSet = new Set(parseInterests(form.interests));
    const selectedFinancialOption = FINANCIAL_OPTIONS.find((option) => option.value === form.financialStatus) || FINANCIAL_OPTIONS[1];
    const selectedSocialOption = SOCIAL_OPTIONS.find((option) => option.value === form.socialStatus) || SOCIAL_OPTIONS[0];
    const getCategoryPillClass = (category) => {
        const key = String(category || '').toLowerCase();
        if (key === 'social') return 'bg-[#eaf3ff] text-[#0f3e76] border-[#b8d6ff]';
        if (key === 'behavioral') return 'bg-[#f5ad1f] text-[#5f4400] border-[#e39e16]';
        if (key === 'emotional') return 'bg-[#8fd13d] text-[#204315] border-[#78bc2c]';
        return 'bg-[#8cb0ef] text-[#1f3a64] border-[#7f9fe0]';
    };

    if (loading) {
        return (
            <div className="flex app-viewport bg-app">
                <Sidebar />
                <div className="flex-1 flex items-center justify-center">
                    <div className="w-10 h-10 border-2 border-teal-500/30 border-t-teal-500 rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex app-viewport bg-app">
            <Sidebar />
            <div className="flex-1 overflow-auto">
                <div className="max-w-7xl mx-auto p-8 page-enter">
                    <Link
                        to={`/parent/therapy/${id}`}
                        className="text-[#1b4f7a] hover:text-[#133a5d] flex items-center gap-2 text-sm font-extrabold uppercase tracking-widest mb-6 transition-colors w-fit"
                    >
                        <FiArrowLeft size={15} /> Back to Therapy
                    </Link>

                    <div className="rounded-2xl border border-[#8db6e0]/70 bg-gradient-to-r from-[#6694e6] via-[#5da8df] to-[#57cdbf] p-6 xl:p-7">
                        <p className="mb-4 text-[20px] font-bold uppercase tracking-widest text-[#1b1c74] flex items-center gap-2">
                            <FiActivity size={12} /> Recommendation Inputs
                        </p>

                        <div className="space-y-4">
                            <div>
                                <label className="text-[12px] font-bold uppercase tracking-widest text-slate-500">Interests (comma separated)</label>
                                <input
                                    type="text"
                                    value={form.interests}
                                    onChange={(e) => setForm((prev) => ({ ...prev, interests: e.target.value }))}
                                    className={`${FIELD_BASE_CLASS} text-black placeholder:text-gray-300`}
                                    placeholder="e.g., visual, reading, sensory, movement"
                                />
                            </div>

                            <div>
                                <div className="mb-2 flex items-center justify-between">
                                    <label className="text-[12px] font-bold uppercase tracking-widest text-slate-500">Quick Select Interests</label>
                                    <span className="text-[12px] font-bold text-black-300 uppercase tracking-widest">
                                        {selectedSet.size} selected
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                                    {SUGGESTED_INTERESTS.map((item, index) => {
                                        const isSelected = selectedSet.has(normalizeInterest(item.label));
                                        const bgStyle = INTEREST_TILE_STYLES[index % INTEREST_TILE_STYLES.length];

                                        return (
                                            <button
                                                key={item.label}
                                                type="button"
                                                onClick={() => toggleSuggestedInterest(item.label)}
                                                className={`relative rounded-xl border bg-gradient-to-r px-3 py-3 text-left transition-all duration-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_10px_24px_-14px_rgba(30,64,175,0.55)] hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_16px_30px_-14px_rgba(14,116,144,0.72)] ${bgStyle} ${isSelected ? '!border-black ring-2 !ring-black shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_0_0_1px_rgba(0,0,0,0.28),0_18px_36px_-14px_rgba(0,0,0,0.35)]' : 'hover:scale-[1.02] hover:brightness-110'}`}
                                            >
                                                {isSelected && (
                                                    <span className="absolute right-2 top-2 text-black">
                                                        <FiCheck size={13} />
                                                    </span>
                                                )}
                                                <p className="text-2xl leading-none">{item.icon}</p>
                                                <p className="mt-1 text-[11px] font-bold text-slate-900">{item.label}</p>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="text-[12px] font-bold uppercase tracking-widest text-slate-500">Financial Status</label>
                                    <select
                                        value={form.financialStatus}
                                        onChange={(e) => setForm((prev) => ({ ...prev, financialStatus: e.target.value }))}
                                        className={`${STATUS_FIELD_BASE_CLASS} ${selectedFinancialOption.fieldClass}`}
                                    >
                                        {FINANCIAL_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value} className="bg-[#70a0fa] text-[#1f3a64]" style={STATUS_OPTION_STYLE}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="text-[12px] font-bold uppercase tracking-widest text-slate-500">Social Status</label>
                                    <select
                                        value={form.socialStatus}
                                        onChange={(e) => setForm((prev) => ({ ...prev, socialStatus: normalizeSocialStatus(e.target.value) }))}
                                        className={`${STATUS_FIELD_BASE_CLASS} ${selectedSocialOption.fieldClass}`}
                                    >
                                        {SOCIAL_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value} className="bg-[#74a0f3] text-[#1f3a64]" style={STATUS_OPTION_STYLE}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className="mt-5 flex justify-end">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={handleApply}
                                    disabled={saving}
                                    className="rounded-xl bg-teal-500/20 border border-teal-500/30 px-5 py-2.5 text-[10px] font-black uppercase tracking-widest text-black-300 disabled:opacity-60 flex items-center gap-2"
                                >
                                    {saved ? <FiCheckCircle size={14} /> : null}
                                    {saving ? 'Generating...' : saved ? 'Applied' : 'Apply Inputs'}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate(`/parent/therapy/${id}`, { state: { recommendationsUpdatedAt: Date.now() } })}
                                    className="rounded-xl border border-white/[0.12] bg-white/[0.04] px-5 py-2.5 text-[10px] font-black uppercase tracking-widest text-slate-300"
                                >
                                    Open Therapy
                                </button>
                            </div>
                        </div>
                        {applyError && (
                            <p className="mt-3 text-[11px] font-semibold text-rose-300">{applyError}</p>
                        )}
                    </div>

                    <div className="mt-6 rounded-2xl border border-white/[0.08] bg-[#9cf3ff] p-6 xl:p-7">
                        <div className="mb-4 flex items-center justify-between gap-3">
                            <h3 className="text-xl font-black tracking-wide text-slate-100">Recommended Activities</h3>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-black-300">
                                {recommendations.length} items
                            </p>
                        </div>

                        {saving ? (
                            <div className="rounded-xl border border-dashed border-white/[0.12] bg-white/[0.01] px-4 py-8 text-center text-xs font-bold uppercase tracking-widest text-slate-400">
                                Generating recommendations...
                            </div>
                        ) : recommendations.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-white/[0.12] bg-white/[0.01] px-4 py-8 text-center text-xs font-bold uppercase tracking-widest text-slate-500">
                                Apply inputs to generate activities
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {recommendations.map((activity, index) => (
                                    <button
                                        key={activity._id}
                                        type="button"
                                        onClick={() => setSelectedActivity(activity)}
                                        className="animate-fade-in-up rounded-2xl border border-[#8ea9dd] bg-gradient-to-br from-[#6789eb] via-[#5f9fdf] to-[#49cebb] p-4 text-left font-semibold shadow-[0_14px_34px_-18px_rgba(53,94,168,0.46)] transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02] hover:border-[#9fc6ff] hover:from-[#86b4ff] hover:via-[#79bceb] hover:to-[#6bdfd0] hover:shadow-[0_24px_56px_-22px_rgba(74,138,235,0.72)]"
                                        style={{ animationDelay: `${index * 80}ms`, animationFillMode: 'both' }}
                                    >
                                        <div className="mb-2 flex items-center justify-between gap-2">
                                            <span className="text-2xl leading-none">{activity.icon || '🧩'}</span>
                                            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest ${getCategoryPillClass(activity.category)}`}>
                                                {activity.category || 'activity'}
                                            </span>
                                        </div>
                                        <h4 className="text-lg font-black text-[#1f3f6e] leading-tight">{activity.title}</h4>
                                        <p className="mt-2 text-xs font-semibold text-[#20486f] leading-relaxed line-clamp-3">
                                            {activity.description}
                                        </p>
                                        {activity.whyRecommended && (
                                            <p className="mt-3 rounded-lg border-2 border-white/60 bg-white/28 px-2 py-2 text-[11px] font-semibold text-[#20486f] line-clamp-3">
                                                <span className="font-bold">Why:</span> {activity.whyRecommended}
                                            </p>
                                        )}
                                        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] font-bold text-[#20486f]">
                                            <span className="rounded-lg border-2 border-white/60 bg-white/28 px-2 py-1">Cost: {activity.costLevel || 'free'}</span>
                                            <span className="rounded-lg border-2 border-white/60 bg-white/28 px-2 py-1">Duration: {activity.duration || 'N/A'}</span>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <ActivityModal activity={selectedActivity} onClose={() => setSelectedActivity(null)} />
        </div>
    );
};

export default RecommendationInputs;

