import React from 'react';
import { FiClock, FiStar, FiCheck, FiPlayCircle, FiZap } from 'react-icons/fi';

const categoryColors = {
    social: {
        badgeBg: 'bg-emerald-100/85',
        badgeText: 'text-emerald-800',
        badgeBorder: 'border-emerald-300/90',
        accent: 'bg-emerald-500'
    },
    behavioral: {
        badgeBg: 'bg-indigo-100/85',
        badgeText: 'text-indigo-800',
        badgeBorder: 'border-indigo-300/90',
        accent: 'bg-indigo-500'
    },
    emotional: {
        badgeBg: 'bg-rose-100/85',
        badgeText: 'text-rose-800',
        badgeBorder: 'border-rose-300/90',
        accent: 'bg-rose-500'
    },
    default: {
        badgeBg: 'bg-sky-100/85',
        badgeText: 'text-sky-800',
        badgeBorder: 'border-sky-300/90',
        accent: 'bg-sky-500'
    }
};

const ActivityCard = ({ activity, onComplete }) => {
    const isCompleted = activity.status === 'completed';
    const canComplete = typeof onComplete === 'function';
    const styles = categoryColors[activity.category] || categoryColors['default'];
    const durationText = String(activity.duration || '').trim();
    const durationDisplay = durationText
        ? /min|hour|ongoing|-/i.test(durationText)
            ? durationText
            : `${durationText} mins`
        : 'N/A';
    const primaryBenefit = Array.isArray(activity.benefits) && activity.benefits.length > 0
        ? activity.benefits[0]
        : '';

    return (
        <div
            className={`overflow-hidden group transition-all duration-300 relative rounded-2xl border bg-gradient-to-br from-[#9dbefe] via-[#8ac9f1] to-[#7be0dd] shadow-[0_10px_24px_rgba(92,171,228,0.22)] ${
                isCompleted
                    ? 'border-emerald-400/70'
                    : 'border-[#7eaed4]/70 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(92,171,228,0.3)]'
            }`}
        >
            {isCompleted && <div className="absolute inset-0 bg-emerald-500/[0.05] pointer-events-none" />}

            <div className={`absolute left-0 top-0 bottom-0 w-1 ${isCompleted ? 'bg-emerald-500' : styles.accent}`} />

            <div className="p-6 pl-8">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                    <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                            <span className={`px-2.5 py-1 text-[9px] font-black uppercase tracking-widest rounded-md border ${styles.badgeBg} ${styles.badgeText} ${styles.badgeBorder}`}>
                                {activity.category}
                            </span>
                            {activity.targetEmotion && (
                                <span className="px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest rounded-md bg-white/55 text-[#2a4d6e] border border-white/70">
                                    Target: {activity.targetEmotion}
                                </span>
                            )}
                        </div>
                        <h4 className={`text-lg font-bold mb-1.5 ${isCompleted ? 'text-[#2f556f] line-through decoration-[#2f556f]/55' : 'text-[#123b5c] group-hover:text-[#0f3250]'} transition-colors leading-tight`}>
                            {activity.title}
                        </h4>
                        <p className={`text-sm leading-relaxed ${isCompleted ? 'text-[#3f627d]' : 'text-[#1f4f75]'}`}>
                            {activity.description}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-4">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#3d6482] uppercase tracking-widest">
                                <FiClock size={12} className={isCompleted ? 'text-[#3d6482]' : 'text-teal-700'} />
                                {durationDisplay}
                            </div>
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#3d6482] uppercase tracking-widest">
                                <FiStar size={12} className={isCompleted ? 'text-[#3d6482]' : 'text-amber-600'} />
                                Rating: {activity.effectivenessScore?.toFixed(1) || '0.0'}/5.0
                            </div>
                            {activity.costLevel && (
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#3d6482] uppercase tracking-widest">
                                    <span className={`inline-block w-2 h-2 rounded-full ${isCompleted ? 'bg-[#3d6482]' : 'bg-emerald-600'}`} />
                                    Cost: {activity.costLevel}
                                </div>
                            )}
                            {primaryBenefit && (
                                <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#3d6482] uppercase tracking-widest">
                                    <span className={`inline-block w-2 h-2 rounded-full ${isCompleted ? 'bg-[#3d6482]' : 'bg-cyan-600'}`} />
                                    Benefit: {primaryBenefit}
                                </div>
                            )}
                        </div>

                        {activity.whyRecommended && !isCompleted && (
                            <div className="mt-4 rounded-xl border border-white/70 bg-white/45 px-4 py-3 text-xs text-[#18456a] leading-relaxed">
                                <p className="text-[9px] font-black uppercase tracking-widest text-[#2f5f8e] mb-1">Why this is recommended</p>
                                {activity.whyRecommended}
                            </div>
                        )}

                        {activity.instructions && !isCompleted && (
                            <div className="mt-5 p-4 bg-white/50 border border-white/70 rounded-xl text-xs text-[#18456a] leading-relaxed font-medium">
                                <p className="text-[9px] text-[#2f5f8e] uppercase tracking-[0.2em] font-black mb-2 flex items-center gap-1.5"><FiPlayCircle size={12} className="text-[#2f5f8e]" /> Action Steps</p>
                                <ul className="list-disc pl-4 space-y-1.5 marker:text-[#2f5f8e] marker:text-[10px]">
                                    {activity.instructions.map((inst, idx) => (
                                        <li key={idx}>{inst}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    <div className="shrink-0 flex items-center mt-2 sm:mt-0">
                        {isCompleted ? (
                            <div className="flex items-center gap-2 text-emerald-700 bg-emerald-100/80 border border-emerald-300/80 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-widest">
                                <FiCheck size={14} /> Completed
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={canComplete ? onComplete : undefined}
                                disabled={!canComplete}
                                className="w-full sm:w-auto px-6 py-3 rounded-xl font-black uppercase tracking-[0.1em] text-white text-[10px] border border-white/70 ring-1 ring-[#244d79]/35 bg-gradient-to-r from-[#2d60d5] via-[#3782df] to-[#2ac4b3] shadow-[0_12px_28px_rgba(30,75,150,0.48),0_0_0_1px_rgba(20,58,104,0.2)] flex items-center justify-center gap-2 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_16px_32px_rgba(30,75,150,0.56),0_0_0_1px_rgba(20,58,104,0.24)] active:translate-y-0 active:scale-[0.99] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                <FiZap fill="currentColor" size={12} /> Mark Finished
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ActivityCard;
