import React from 'react';
import { FiX, FiClock, FiStar, FiPackage, FiZap, FiInfo, FiTag, FiDollarSign, FiUsers } from 'react-icons/fi';

const ActivityModal = ({ activity, onClose }) => {
    if (!activity) return null;

    const getCategoryColor = (category) => {
        switch (category) {
            case 'social': return 'from-[#2f63d0] via-[#3279cf] to-[#2f98b6]';
            case 'behavioral': return 'from-purple-500 to-purple-700';
            case 'emotional': return 'from-pink-500 to-rose-600';
            default: return 'from-gray-500 to-gray-700';
        }
    };

    return (
        <div className="app-overlay-root fixed inset-0 z-[100] flex items-center justify-center p-3 md:p-4">
            <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm animate-fadeIn" onClick={onClose}></div>

            <div className="rounded-2xl w-full max-w-xl overflow-hidden border border-[#8db6e0]/70 bg-gradient-to-r from-[#6694e6] via-[#5da8df] to-[#57cdbf] shadow-2xl relative animate-scaleUp">
                {/* Header Profile Section */}
                <div className={`bg-gradient-to-r ${getCategoryColor(activity.category)} border-b border-white/35 p-5 md:p-6 text-white relative shadow-[0_8px_18px_rgba(17,48,106,0.22)]`}>
                    <button
                        onClick={onClose}
                        className="absolute top-3 right-3 p-1.5 hover:bg-white/20 rounded-full transition-colors"
                    >
                        <FiX size={20} />
                    </button>

                    <div className="flex items-center gap-4">
                        <div className="bg-white/20 p-4 rounded-xl backdrop-blur-md shadow-inner text-4xl md:text-[2.5rem]">
                            {activity.icon || '🧩'}
                        </div>
                        <div>
                            <span className="bg-white/20 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest mb-1.5 inline-block backdrop-blur-md">
                                {activity.category}
                            </span>
                            <h2 className="text-2xl md:text-[28px] font-black leading-tight">{activity.title}</h2>
                        </div>
                    </div>
                </div>

                <div className="p-5 md:p-6 max-h-[65vh] overflow-y-auto custom-scrollbar">
                    {/* Grid Info */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                        <div className="bg-gray-50 p-3 rounded-xl flex flex-col items-center text-center">
                            <FiClock className="text-indigo-500 mb-1" size={18} />
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Duration</span>
                            <span className="text-sm font-bold text-gray-700">{activity.duration}</span>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-xl flex flex-col items-center text-center">
                            <FiStar className="text-yellow-500 mb-1" size={18} />
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Difficulty</span>
                            <span className="text-sm font-bold text-gray-700 capitalize">{activity.difficulty}</span>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-xl flex flex-col items-center text-center">
                            <FiDollarSign className="text-green-500 mb-1" size={18} />
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Cost</span>
                            <span className="text-sm font-bold text-gray-700 capitalize">{activity.costLevel || 'Free'}</span>
                        </div>
                        <div className="bg-gray-50 p-3 rounded-xl flex flex-col items-center text-center">
                            <FiUsers className="text-blue-500 mb-1" size={18} />
                            <span className="text-[10px] text-gray-400 font-bold uppercase">Social</span>
                            <span className="text-sm font-bold text-gray-700 capitalize">{activity.socialRequirement || 'None'}</span>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {/* Description */}
                        <section>
                            <h4 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-2">
                                <FiInfo className="text-indigo-500" /> Description
                            </h4>
                            <p className="text-gray-600 leading-relaxed text-base">{activity.description}</p>
                        </section>

                        {/* Materials & Benefits */}
                        <div className="grid md:grid-cols-2 gap-5">
                            <section>
                                <h4 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-2">
                                    <FiPackage className="text-orange-500" /> Materials Needed
                                </h4>
                                <ul className="space-y-1.5">
                                    {activity.materials?.map((m, i) => (
                                        <li key={i} className="flex items-center gap-2 text-gray-600 font-medium text-sm">
                                            <div className="w-1.5 h-1.5 rounded-full bg-orange-400"></div> {m}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                            <section>
                                <h4 className="flex items-center gap-2 text-base font-bold text-gray-800 mb-2">
                                    <FiZap className="text-yellow-500" /> Key Benefits
                                </h4>
                                <ul className="space-y-1.5">
                                    {activity.benefits?.map((b, i) => (
                                        <li key={i} className="flex items-center gap-2 text-gray-600 font-medium text-sm">
                                            <div className="w-1.5 h-1.5 rounded-full bg-yellow-400"></div> {b}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        </div>

                        {/* Tags */}
                        <section className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                            <h4 className="flex items-center gap-2 text-indigo-700 font-bold text-sm mb-3">
                                <FiTag /> Related Interests
                            </h4>
                            <div className="flex flex-wrap gap-2">
                                {activity.interestTags?.map((tag, i) => (
                                    <span key={i} className="bg-white text-indigo-600 px-3 py-1 rounded-lg text-xs font-bold shadow-sm border border-indigo-100">
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        </section>
                    </div>
                </div>

                <div className="p-4 bg-white/45 border-t border-white/55 flex justify-end">
                    <button
                        onClick={onClose}
                        className="px-6 py-2.5 bg-gray-800 text-white rounded-xl text-sm font-bold hover:bg-black transition-colors shadow-lg"
                    >
                        Close Details
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ActivityModal;
