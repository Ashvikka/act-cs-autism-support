import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Sidebar from '../../components/Sidebar';
import ChatBox from '../../components/ChatBox';
import NotificationBell from '../../components/NotificationBell';
import { FiUsers, FiActivity, FiAlertCircle, FiTrendingUp, FiMessageSquare, FiChevronRight, FiHeart, FiZap } from 'react-icons/fi';

const ParentDashboard = () => {
    const [children, setChildren] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [selectedChat, setSelectedChat] = useState(null);
    const [openChatChild, setOpenChatChild] = useState(null);

    useEffect(() => { fetchDashboardData(); }, []);

    const fetchDashboardData = async () => {
        try {
            const [childrenRes, statsRes] = await Promise.all([
                axios.get('/api/parent/children'),
                axios.get('/api/parent/dashboard/stats')
            ]);
            const kids = childrenRes.data.children || [];
            setChildren(kids);
            setStats(statsRes.data.stats || {});
            const firstWithDoctor = kids.find(c => c.assignedDoctors?.length > 0);
            if (firstWithDoctor) {
                setSelectedChat({ childId: firstWithDoctor._id, doctorId: firstWithDoctor.assignedDoctors[0]._id, doctorName: firstWithDoctor.assignedDoctors[0].name });
                setOpenChatChild(firstWithDoctor._id);
            }
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally { setLoading(false); }
    };

    const handleSelectChat = (child, doctor) => {
        if (openChatChild === child._id && selectedChat?.doctorId === doctor._id) {
            setOpenChatChild(null); setSelectedChat(null);
        } else {
            setOpenChatChild(child._id);
            setSelectedChat({ childId: child._id, doctorId: doctor._id, doctorName: doctor.name });
        }
    };

    const Loader = () => (
        <div className="flex app-viewport bg-app">
            <Sidebar />
            <div className="flex-1 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
                    <p className="text-slate-500 text-sm font-medium">Loading your dashboard...</p>
                </div>
            </div>
        </div>
    );

    if (loading) return <Loader />;

    const statCards = [
        { label: 'Children', value: stats?.totalChildren || 0, icon: FiUsers, color: 'violet' },
        { label: 'Analyses', value: stats?.totalAnalyses || 0, icon: FiActivity, color: 'teal' },
        { label: 'This Week', value: stats?.recentAnalyses || 0, icon: FiTrendingUp, color: 'cyan' },
        { label: 'Alerts', value: stats?.urgencyCounts?.find(u => u._id === 'high')?.count || 0, icon: FiAlertCircle, color: 'rose' },
    ];

    const colorMap = {
        violet: 'text-[#1f146b]',
        teal: 'text-[#065f4d]',
        cyan: 'text-[#0b3f63]',
        rose: 'text-[#8f1538]',
    };

    return (
        <div className="flex app-viewport bg-app">
            <Sidebar />
            <div className="flex-1 overflow-auto">
                <div className="max-w-7xl mx-auto p-8 page-enter">
                    {/* Header */}
                    <div className="flex justify-between items-center mb-10">
                        <div>
                            <p className="inline-block px-2 text-base font-black gradient-text uppercase tracking-[0.3em] mb-2 rounded-md drop-shadow-[0_0_8px_rgba(94,200,255,0.75)] animate-pulse-glow">Family Care Console</p>
                            <h1 className="text-4xl md:text-5xl font-black text-slate-100 tracking-tight">
                                Hello, <span className="gradient-text">{stats?.parentName || 'Parent'}</span>
                            </h1>
                            <div className="flex items-center gap-3 mt-3">
                                <div className="w-3 h-3 rounded-full bg-[#2fd3a6] shadow-[0_0_10px_rgba(47,211,166,0.65)]" />
                                <p className="text-slate-600 text-lg font-bold">Monitoring {children.length} family member{children.length !== 1 ? 's' : ''}</p>
                            </div>
                        </div>
                        <NotificationBell />
                    </div>

                    {/* Stat Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                        {statCards.map(({ label, value, icon: Icon, color }) => (
                            <div key={label} className="card border p-5 card-glow">
                                <div className="flex items-center justify-between mb-3">
                                    <Icon size={24} className={`${colorMap[color]} drop-shadow-[0_1px_1px_rgba(0,0,0,0.28)]`} />
                                    <span className="text-xs font-black text-[#2a567a] uppercase tracking-widest">{label}</span>
                                </div>
                                <p className="text-4xl font-black text-[#0f2f4d]">{value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Main Content */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Consultations */}
                        <div className="lg:col-span-2 space-y-4">
                            <div className="flex items-center justify-between mb-2">
                                <h2 className="text-lg font-black text-slate-200">Active Consultations</h2>
                                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">Live Chat Support</span>
                            </div>

                            {children.length === 0 ? (
                                <div className="card border-subtle p-16 text-center card-glow">
                                    <div className="w-16 h-16 bg-white/[0.04] rounded-2xl flex items-center justify-center mx-auto mb-4">
                                        <FiUsers className="text-slate-600" size={28} />
                                    </div>
                                    <h3 className="text-slate-300 font-bold mb-2">Add family members to begin</h3>
                                    <Link to="/parent/children" className="btn-primary inline-flex items-center gap-2 mt-3 text-xs">
                                        Setup Profiles <FiChevronRight size={14} />
                                    </Link>
                                </div>
                            ) : (
                                children.map(child => (
                                    <div key={child._id} className="card border-subtle overflow-hidden card-glow">
                                        <div className="p-5 flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className="w-14 h-14 rounded-xl border border-white/70 bg-gradient-to-br from-[#3d65a8] via-[#5a86cd] to-[#6ec0de] flex items-center justify-center text-[#f8fbff] font-black text-2xl shadow-[0_8px_16px_rgba(61,101,168,0.3)]">
                                                    {child.name[0]}
                                                </div>
                                                <div>
                                                    <p className="text-xl leading-tight font-black text-[#0f2f4d]">{child.name}</p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <div className={child.assignedDoctors?.length > 0 ? 'glow-dot' : 'glow-dot-rose'} />
                                                        <p className="text-base text-[#2d5779] font-semibold">
                                                            {child.assignedDoctors?.length > 0
                                                                ? (child.assignedDoctors[0].name.startsWith('Dr') ? child.assignedDoctors[0].name : `Dr. ${child.assignedDoctors[0].name}`)
                                                                : 'Awaiting specialist'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                            {child.assignedDoctors?.length > 0 && (
                                                <button
                                                    onClick={() => handleSelectChat(child, child.assignedDoctors[0])}
                                                    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-black text-sm transition-all duration-200 ${openChatChild === child._id
                                                        ? 'bg-[#dcecff]/80 text-[#1e4f77] border border-[#8eb7e2]/70'
                                                        : 'btn-secondary'
                                                        }`}
                                                >
                                                    <FiMessageSquare size={15} />
                                                    {openChatChild === child._id ? 'Close' : 'Chat'}
                                                </button>
                                            )}
                                        </div>
                                        {openChatChild === child._id && selectedChat && (
                                            <div className="border-t border-white/[0.06] bg-white/[0.02]">
                                                <ChatBox childId={selectedChat.childId} receiverId={selectedChat.doctorId} receiverName={selectedChat.doctorName?.startsWith('Dr') ? selectedChat.doctorName : `Dr. ${selectedChat.doctorName}`} />
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Right Sidebar */}
                        <div className="space-y-4">
                            <h2 className="text-lg font-black text-slate-200 mb-2">Care Path</h2>

                            <div className="card border-subtle p-5 card-glow">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="w-11 h-11 bg-rose-100/80 border border-rose-300/75 rounded-xl flex items-center justify-center">
                                        <FiHeart className="text-rose-700" size={19} />
                                    </div>
                                    <h3 className="font-black text-[#0f2f4d] text-2xl">My Children</h3>
                                </div>
                                <p className="text-[#2d5779] text-base leading-relaxed font-semibold mb-4">Manage health records and review specialist feedback.</p>
                                <Link to="/parent/children" className="flex items-center justify-between p-3.5 bg-white/45 hover:bg-white/60 rounded-xl transition-all border border-white/70 group">
                                    <span className="text-base font-black text-[#123f65]">Manage Profiles</span>
                                    <FiChevronRight className="text-[#1f5b8f] group-hover:text-[#123f65] group-hover:translate-x-0.5 transition-all" size={16} />
                                </Link>
                            </div>

                            <div className="card border-subtle overflow-hidden">
                                <div className="gradient-primary p-5 relative overflow-hidden">
                                    <div className="absolute -top-8 -right-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
                                    <div className="relative z-10">
                                        <FiZap className="text-white/70 mb-3" size={20} />
                                        <h3 className="font-black text-white mb-1">65% Progress</h3>
                                        <div className="h-1.5 bg-white/20 rounded-full overflow-hidden mb-2">
                                            <div className="h-full bg-white w-[65%] rounded-full shadow-glow" />
                                        </div>
                                        <p className="text-white/60 text-xs">Assessment volume up <span className="text-white font-bold">24%</span> this week</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ParentDashboard;

