import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import EmotionCapture from '../../components/therapy/EmotionCapture';
import EmotionAnalytics from '../../components/therapy/EmotionAnalytics';
import ActivityCard from '../../components/therapy/ActivityCard';
import ProgressHistory from '../../components/therapy/ProgressHistory';
import { FiArrowLeft, FiActivity, FiSmile, FiStar, FiZap } from 'react-icons/fi';

const Therapy = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const [child, setChild] = useState(null);
    const [activities, setActivities] = useState([]);
    const [emotionHistory, setEmotionHistory] = useState([]);
    const [recommendationInputs, setRecommendationInputs] = useState({
        interests: '',
        financialStatus: 'medium',
        socialStatus: 'alone'
    });
    const [recommendationsLoading, setRecommendationsLoading] = useState(false);
    const [trendStartAt, setTrendStartAt] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchTherapyData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);

    useEffect(() => {
        if (!location.state?.recommendationsUpdatedAt) return;
        fetchTherapyData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.state?.recommendationsUpdatedAt]);

    useEffect(() => {
        const storageKey = `confidenceTrendReset:${id}`;
        const savedTrendStart = localStorage.getItem(storageKey);
        if (savedTrendStart) {
            setTrendStartAt(savedTrendStart);
            return;
        }

        const initialStart = new Date().toISOString();
        localStorage.setItem(storageKey, initialStart);
        setTrendStartAt(initialStart);
    }, [id]);

    const resolveLatestEmotionKey = (history = [], fallbackEmotion = 'calm') => {
        const latest = history[0];
        return String(latest?.internalEmotion || latest?.emotion || fallbackEmotion || 'calm').toLowerCase();
    };

    const normalizeSocialStatus = (value) => {
        const key = String(value || '').trim().toLowerCase();
        if (key === 'group') return 'community';
        if (key === 'with-parent' || key === 'alone' || key === 'community') return key;
        return 'alone';
    };

    const getSocialStatusLabel = (value) => {
        const normalized = normalizeSocialStatus(value);
        if (normalized === 'with-parent') return 'with parents';
        return normalized;
    };

    const normalizeActivityKey = (value) => String(value || '').trim().toLowerCase();

    const getCachedRecommendations = () => {
        try {
            const raw = localStorage.getItem(`recommendationResults:${id}`);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed?.items) ? parsed.items : [];
        } catch {
            return [];
        }
    };

    const fetchRecommendedActivities = async ({
        emotion,
        interests,
        financialStatus,
        socialStatus,
        preferFast = true
    }) => {
        setRecommendationsLoading(true);
        try {
            const response = await axios.get(`/api/activities/recommend/${id}`, {
                params: {
                    emotion,
                    interests,
                    financialStatus,
                    socialStatus,
                    strategy: preferFast ? 'fast' : 'balanced',
                    limit: 6
                }
            });
            const actData = response.data || [];
            const nextActivities = Array.isArray(actData) ? actData : actData.activities || [];
            if (nextActivities.length > 0) {
                setActivities(nextActivities);
                localStorage.setItem(
                    `recommendationResults:${id}`,
                    JSON.stringify({ items: nextActivities, generatedAt: new Date().toISOString() })
                );
            } else {
                const cached = getCachedRecommendations();
                setActivities(cached);
            }
            return nextActivities;
        } catch (error) {
            console.error('Error fetching recommendations:', error);
            const cached = getCachedRecommendations();
            setActivities(cached);
            return cached;
        } finally {
            setRecommendationsLoading(false);
        }
    };

    const fetchTherapyData = async () => {
        try {
            const cached = getCachedRecommendations();
            if (cached.length > 0) {
                setActivities(cached);
            }

            const childRes = await axios.get(`/api/parent/children/${id}`, {
                params: { emotionLimit: 120 }
            });
            const childData = childRes.data.child;
            const history = Array.isArray(childData?.emotionHistory)
                ? [...childData.emotionHistory].slice(-120).reverse()
                : [];

            setChild(childData);
            setEmotionHistory(history);

            let storedInputs = null;
            const storedRaw = localStorage.getItem(`recommendationInputs:${id}`);
            if (storedRaw) {
                try {
                    storedInputs = JSON.parse(storedRaw);
                } catch {
                    storedInputs = null;
                }
            }

            const defaultInputs = {
                interests: storedInputs?.interests ?? (childData?.interests || []).join(', '),
                financialStatus: storedInputs?.financialStatus || childData?.financialStatus || 'medium',
                socialStatus: normalizeSocialStatus(storedInputs?.socialStatus || childData?.socialStatus || 'alone')
            };
            setRecommendationInputs(defaultInputs);

            void fetchRecommendedActivities({
                emotion: resolveLatestEmotionKey(history, childData?.currentEmotion),
                interests: defaultInputs.interests,
                financialStatus: defaultInputs.financialStatus,
                socialStatus: defaultInputs.socialStatus,
                preferFast: true
            });
        } catch (error) {
            console.error('Error fetching therapy data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleEmotionCaptured = (newEntry) => {
        setEmotionHistory((prev) => [newEntry, ...prev].slice(0, 50));
        fetchRecommendedActivities({
            emotion: String(newEntry?.internalEmotion || newEntry?.emotion || child?.currentEmotion || 'calm').toLowerCase(),
            interests: recommendationInputs.interests,
            financialStatus: recommendationInputs.financialStatus,
            socialStatus: recommendationInputs.socialStatus
        });
    };

    const markActivityCompletedInState = (activityId, activityTitle) => {
        const safeActivityId = String(activityId || '').trim();
        const normalizedTitle = normalizeActivityKey(activityTitle);

        setActivities((prev) => {
            const next = prev.map((activity) => {
                const currentId = String(activity?._id || '').trim();
                const currentTitle = normalizeActivityKey(activity?.title);
                const matchesId = safeActivityId && currentId === safeActivityId;
                const matchesTitle = !matchesId && normalizedTitle && currentTitle === normalizedTitle;
                if (!matchesId && !matchesTitle) return activity;
                return { ...activity, status: 'completed' };
            });

            localStorage.setItem(
                `recommendationResults:${id}`,
                JSON.stringify({ items: next, generatedAt: new Date().toISOString() })
            );

            return next;
        });
    };

    const handleCompleteActivity = async (activityId, activityTitle) => {
        markActivityCompletedInState(activityId, activityTitle);

        try {
            await axios.post(`/api/activities/complete/${id}`, { activityId, activityTitle });
            await fetchRecommendedActivities({
                emotion: resolveLatestEmotionKey(emotionHistory, child?.currentEmotion),
                interests: recommendationInputs.interests,
                financialStatus: recommendationInputs.financialStatus,
                socialStatus: recommendationInputs.socialStatus
            });
        } catch (error) {
            console.error('Error completing activity:', error);
            await fetchRecommendedActivities({
                emotion: resolveLatestEmotionKey(emotionHistory, child?.currentEmotion),
                interests: recommendationInputs.interests,
                financialStatus: recommendationInputs.financialStatus,
                socialStatus: recommendationInputs.socialStatus
            });
        }
    };

    const handleResetTrend = () => {
        const nowIso = new Date().toISOString();
        localStorage.setItem(`confidenceTrendReset:${id}`, nowIso);
        setTrendStartAt(nowIso);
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

    if (!child) {
        return (
            <div className="flex app-viewport bg-app">
                <Sidebar />
                <div className="flex-1 flex items-center justify-center text-slate-500">Child not found</div>
            </div>
        );
    }

    const emojiMap = {
        happy: '\u{1F604}',
        joy: '\u{1F604}',
        sad: '\u{1F622}',
        sadness: '\u{1F622}',
        angry: '\u{1F620}',
        anger: '\u{1F620}',
        frustrated: '\u{1F62B}',
        fearful: '\u{1F628}',
        fear: '\u{1F628}',
        anxious: '\u{1F630}',
        surprised: '\u{1F632}',
        surprise: '\u{1F632}',
        excited: '\u{1F929}',
        calm: '\u{1F60C}',
        neutral: '\u{1F610}',
        natural: '\u{1F610}',
        uncertain: '\u2754'
    };

    const emotionLabelMap = {
        happy: 'Happy',
        joy: 'Happy',
        sad: 'Sad',
        sadness: 'Sad',
        angry: 'Angry',
        anger: 'Angry',
        frustrated: 'Frustrated',
        fearful: 'Fearful',
        fear: 'Fearful',
        anxious: 'Anxious',
        surprised: 'Surprised',
        surprise: 'Surprised',
        excited: 'Excited',
        calm: 'Calm',
        neutral: 'Calm',
        natural: 'Calm',
        uncertain: 'Uncertain'
    };

    const formatEmotionLabel = (value) => {
        const key = String(value || '').toLowerCase();
        return emotionLabelMap[key] || (value ? String(value) : 'Unknown');
    };

    const latestDetectedEmotion = formatEmotionLabel(
        emotionHistory[0]?.emotion || child.currentEmotion
    );

    const groupedActivities = {
        emotional: activities.filter((activity) => activity.category === 'emotional'),
        social: activities.filter((activity) => activity.category === 'social'),
        behavioral: activities.filter((activity) => activity.category === 'behavioral')
    };
    const completedActivityCount = activities.filter((activity) => activity.status === 'completed').length;

    const recommendationFactors = [
        { label: 'Latest Emotion', value: latestDetectedEmotion },
        { label: 'Interests', value: recommendationInputs.interests || 'Not specified' },
        {
            label: 'Financial Status',
            value:
                recommendationInputs.financialStatus === 'low'
                    ? 'financially poor'
                    : recommendationInputs.financialStatus === 'high'
                        ? 'financially rich'
                        : 'financialy stable'
        },
        { label: 'Social Status', value: getSocialStatusLabel(recommendationInputs.socialStatus) }
    ];

    return (
        <div className="flex app-viewport bg-app">
            <Sidebar />
            <div className="flex-1 overflow-auto">
                <div className="max-w-7xl mx-auto p-8 page-enter">
                    <div className="mb-8">
                        <Link to={`/parent/children/${id}`} className="text-slate-400 hover:text-teal-300 flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-widest mb-6 transition-colors w-fit">
                            <FiArrowLeft size={12} /> Back to Profile
                        </Link>
                        <div className="mb-8">
                            <div>
                                <h1 className="text-4xl font-black text-slate-100 leading-tight tracking-tight">Therapy System</h1>
                                <p className="text-slate-500 font-medium text-sm mt-1">Personalized session for {child.name}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="p-4 rounded-2xl flex items-center gap-4 border border-[#b0daf4]/65 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] shadow-[0_6px_16px_rgba(92,171,228,0.16)]">
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center border border-[#4b8fe8]/22 bg-[#4b8fe8]/15">
                                    <FiSmile className="text-[#3478be]" size={20} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-[#4b6f8a] uppercase tracking-widest mb-0.5">Current State</p>
                                    <p className="font-black text-[#2a4d6e]">{formatEmotionLabel(emotionHistory[0]?.emotion)}</p>
                                </div>
                            </div>
                            <div className="p-4 rounded-2xl flex items-center gap-4 border border-[#b0daf4]/65 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] shadow-[0_6px_16px_rgba(92,171,228,0.16)]">
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center border border-[#f5a623]/22 bg-[#f5a623]/15">
                                    <FiStar className="text-[#c48723]" size={20} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-[#4b6f8a] uppercase tracking-widest mb-0.5">Tasks Done</p>
                                    <p className="font-black text-[#2a4d6e]">{completedActivityCount} Activities</p>
                                </div>
                            </div>
                            <div className="p-4 rounded-2xl flex items-center gap-4 border border-[#b0daf4]/65 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] shadow-[0_6px_16px_rgba(92,171,228,0.16)]">
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center border border-[#8dce47]/24 bg-[#8dce47]/15">
                                    <FiZap className="text-[#6dad35]" size={20} />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-[#4b6f8a] uppercase tracking-widest mb-0.5">Recommendation</p>
                                    <p className="font-black text-[#2a4d6e]">Active Learning</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-8">
                        <EmotionCapture childId={id} onCapture={handleEmotionCaptured} />

                        <div className="grid grid-cols-1 gap-8 items-stretch xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
                            <div className="xl:h-[540px] rounded-3xl border border-[#b0daf4]/65 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] p-6 shadow-[0_10px_24px_rgba(92,171,228,0.18)]">
                                {emotionHistory.length > 0 ? (
                                    <EmotionAnalytics
                                        data={emotionHistory}
                                        trendStartAt={trendStartAt}
                                        onResetTrend={handleResetTrend}
                                    />
                                ) : (
                                    <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-dashed border-[#a8d4ef]/60 bg-[rgba(132,176,251,0.18)] text-xs font-bold uppercase tracking-widest text-[#2a4d6e]">
                                        No biometric analysis data yet
                                    </div>
                                )}
                            </div>

                            <div className="xl:h-[540px] flex flex-col rounded-3xl border border-[#2f5f8e]/60 bg-gradient-to-br from-[#84b0fb] via-[#74c6ee] to-[#69ead2] p-4 shadow-[0_10px_24px_rgba(92,171,228,0.18)]">
                                <h3 className="text-[10px] font-bold text-[#2a4d6e] uppercase tracking-widest mb-4">Recent Biometric History</h3>
                                <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-2 space-y-2">
                                    {emotionHistory.length === 0 ? (
                                        <div className="text-center py-10 text-[#4b6f8a] text-xs font-bold uppercase tracking-widest">No state recorded</div>
                                    ) : (
                                        emotionHistory.map((hw, i) => (
                                            <div key={i} className="flex flex-col p-3 rounded-xl border border-[#2f5f8e]/65 bg-white">
                                                <div className="flex items-center justify-between mb-3 border-b border-[#2f5f8e]/55 pb-3">
                                                    <span className="text-3xl filter drop-shadow-md">{emojiMap[String(hw.emotion || '').toLowerCase()] || '\u2753'}</span>
                                                    <div className="text-right">
                                                        <span className="text-[#2a4d6e] font-bold text-sm">{formatEmotionLabel(hw.emotion)}</span>
                                                        <div className="text-[9px] text-[#4b6f8a] mt-0.5 font-bold uppercase tracking-widest">
                                                            {hw.timestamp ? new Date(hw.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                                        </div>
                                                    </div>
                                                </div>
                                                <ProgressHistory emissions={hw.emotions} confidence={hw.confidence} />
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-slate-200 mb-6 flex items-center gap-2">
                                <FiActivity className="text-teal-400" /> Prescribed Activities Network
                            </h3>

                            <div className="mb-5 rounded-2xl border border-[#8db7d8]/75 bg-gradient-to-br from-[#d3e4f4] via-[#c8ddf0] to-[#bde2de] p-4 shadow-[0_10px_22px_rgba(76,128,170,0.16)]">
                                <div className="mb-3 flex items-center justify-between gap-3">
                                    <p className="inline-flex items-center rounded-lg border border-[#5f93bb]/60 bg-[rgba(255,255,255,0.64)] px-3 py-1.5 text-[13px] font-extrabold uppercase tracking-[0.14em] text-[#144c73] shadow-[0_2px_8px_rgba(87,144,189,0.18)]">
                                        Recommendation Factors Used
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => navigate(`/parent/therapy/${id}/recommendation-inputs`)}
                                        className="btn-primary inline-flex items-center gap-2 !rounded-2xl !px-4 !py-2.5 !text-sm !font-extrabold !text-[#103a59]"
                                    >
                                        <FiActivity size={14} />
                                        Activity Recommendation Form
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
                                    {recommendationFactors.map((factor) => {
                                        const factorCardTone =
                                            factor.label === 'Latest Emotion'
                                                ? 'border-[#4c88c0]/70 bg-gradient-to-br from-[#88b0f1] via-[#7cbce8] to-[#64d0cc] shadow-[0_10px_22px_rgba(77,140,198,0.20),inset_0_1px_0_rgba(255,255,255,0.46)]'
                                                : factor.label === 'Interests'
                                                    ? 'border-[#47a5aa]/70 bg-gradient-to-br from-[#88d2d8] via-[#80d9cb] to-[#6fdcb7] shadow-[0_10px_22px_rgba(67,156,162,0.20),inset_0_1px_0_rgba(255,255,255,0.46)]'
                                                    : factor.label === 'Financial Status'
                                                    ? 'border-[#c89b48]/72 bg-gradient-to-br from-[#efd38e] via-[#ead6a8] to-[#d8cda3] shadow-[0_10px_22px_rgba(192,149,76,0.18),inset_0_1px_0_rgba(255,255,255,0.46)]'
                                                        : 'border-[#7f79cb]/72 bg-gradient-to-br from-[#b9b0ec] via-[#adb6e6] to-[#93c5de] shadow-[0_10px_22px_rgba(123,117,190,0.20),inset_0_1px_0_rgba(255,255,255,0.46)]';
                                        const factorTagTone =
                                            factor.label === 'Latest Emotion'
                                                ? 'border-[#467eb0]/70 bg-[rgba(139,187,243,0.68)] text-[#0f3f66]'
                                                : factor.label === 'Interests'
                                                    ? 'border-[#38979d]/70 bg-[rgba(136,223,214,0.68)] text-[#0f4f54]'
                                                    : factor.label === 'Financial Status'
                                                        ? 'border-[#bb8a38]/72 bg-[rgba(244,211,138,0.72)] text-[#644000]'
                                                        : 'border-[#6f64b8]/72 bg-[rgba(175,168,239,0.72)] text-[#342b6e]';

                                        return (
                                            <div key={factor.label} className={`min-h-[136px] rounded-2xl border px-4 py-4 ${factorCardTone}`}>
                                                <p className={`inline-flex rounded-lg border px-3 py-1.5 text-[11px] font-black uppercase tracking-[0.15em] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ${factorTagTone}`}>
                                                    {factor.label}
                                                </p>
                                                {factor.label === 'Financial Status' ? (
                                                    <span
                                                        className={`mt-3 inline-flex rounded-lg border px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.14em] ${
                                                            recommendationInputs.financialStatus === 'low'
                                                                ? 'border-rose-500/35 bg-rose-100 text-rose-700'
                                                                : recommendationInputs.financialStatus === 'high'
                                                                    ? 'border-emerald-500/35 bg-emerald-100 text-emerald-700'
                                                                    : 'border-amber-500/40 bg-amber-100 text-amber-700'
                                                        }`}
                                                    >
                                                        {factor.value}
                                                    </span>
                                                ) : (
                                                    <p className="mt-3 text-base font-black capitalize leading-snug text-[#123b5c]">{factor.value}</p>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                    <div className="space-y-6">
                        {recommendationsLoading && (
                            <div className="rounded-xl border border-[#8db7d8]/70 bg-[rgba(255,255,255,0.65)] px-4 py-2 text-[10px] font-black uppercase tracking-[0.14em] text-[#1d4468]">
                                Refreshing recommendations...
                            </div>
                        )}
                        {activities.length === 0 ? (
                            <div className="p-16 text-center border border-dashed border-white/[0.1] rounded-2xl bg-white/[0.01]">
                                <FiStar className="text-slate-600 mx-auto mb-4" size={32} />
                                        <p className="text-slate-400 font-bold mb-1">No activities assigned</p>
                                        <p className="text-xs text-slate-500">Capture current emotion to generate ML recommendations.</p>
                                    </div>
                                ) : (
                                    <>
                                        {[
                                            { key: 'emotional', title: 'Emotional Activities' },
                                            { key: 'social', title: 'Social Activities' },
                                            { key: 'behavioral', title: 'Behavioral Activities' }
                                        ].map((group) => (
                                            <div key={group.key} className="space-y-3">
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{group.title}</p>
                                                {groupedActivities[group.key].length === 0 ? (
                                                    <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.01] p-4 text-xs font-semibold text-slate-500">
                                                        No recommendation available for this category yet.
                                                    </div>
                                                ) : (
                                                    groupedActivities[group.key].map((activity) => (
                                                        <ActivityCard key={activity._id || activity.title} activity={activity} onComplete={() => handleCompleteActivity(activity._id, activity.title)} />
                                                    ))
                                                )}
                                            </div>
                                        ))}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Therapy;

