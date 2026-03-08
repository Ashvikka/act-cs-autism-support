import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
    FiActivity,
    FiArrowRight,
    FiBookOpen,
    FiClock,
    FiHeart,
    FiShield,
    FiUsers
} from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';
import familyCareIllustration from '../assets/welcome/family-care.svg';
import therapySupportIllustration from '../assets/welcome/therapy-support.svg';
import childTherapyImage from '../assets/welcome/child-therapy-transparent.png';

// Place the user-provided image in `client/public/images/welcome-puzzle-child-transparent.png`.
const welcomePuzzleImage = '/images/welcome-puzzle-child-transparent.png';

const impactStats = [
    { value: '24/7', label: 'Guided support access' },
    { value: 'Real-time', label: 'Behavior insight tracking' },
    { value: 'Team-Based', label: 'Parent and doctor collaboration' }
];

const carePillars = [
    {
        title: 'Emotion-Aware Insights',
        description: 'Track mood and communication patterns using secure AI-assisted analysis.',
        icon: FiActivity
    },
    {
        title: 'Personalized Therapy Plans',
        description: "Build routines with practical activities tailored to each child's progress.",
        icon: FiBookOpen
    },
    {
        title: 'Connected Care Team',
        description: 'Keep parents and specialists aligned with shared notes and follow-ups.',
        icon: FiUsers
    }
];

const pillarToneClasses = [
    {
        card: 'border-[#5f8ec7]/70 bg-gradient-to-r from-[#87aee0]/55 to-[#9bc4e8]/42 shadow-[0_14px_28px_-20px_rgba(37,94,164,0.65)]',
        icon: 'from-[#5f8ec7]/45 to-[#79a8da]/35 border-[#3f6fa8]/55 text-[#123a66]'
    },
    {
        card: 'border-[#4f9fa7]/70 bg-gradient-to-r from-[#7ec6d2]/52 to-[#9bd7de]/40 shadow-[0_14px_28px_-20px_rgba(15,108,122,0.6)]',
        icon: 'from-[#4fa8b1]/45 to-[#78c6ce]/35 border-[#2f7d87]/55 text-[#0f4650]'
    },
    {
        card: 'border-[#6f89be]/70 bg-gradient-to-r from-[#8fa8d6]/54 to-[#a6bfe2]/42 shadow-[0_14px_28px_-20px_rgba(53,87,142,0.62)]',
        icon: 'from-[#6f89be]/45 to-[#8ca8d4]/35 border-[#4a679b]/55 text-[#1f3e70]'
    }
];

const careMoments = [
    {
        title: 'Family-Led Care',
        caption: 'Structured, calming routines at home',
        image: familyCareIllustration,
        imgClass: 'welcome-image-float'
    },
    {
        title: 'Therapy Collaboration',
        caption: 'Guided sessions with specialist support',
        image: therapySupportIllustration,
        imgClass: 'welcome-image-float-delayed'
    }
];

const Welcome = () => {
    const { loading, isAuthenticated, user } = useAuth();

    if (loading) {
        return (
            <div className="min-h-screen bg-app flex items-center justify-center">
                <div className="w-10 h-10 border-4 border-teal-400/50 border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (isAuthenticated) {
        return <Navigate to={user.role === 'doctor' ? '/doctor/dashboard' : '/parent/dashboard'} replace />;
    }

    return (
        <div className="min-h-screen bg-app text-slate-100 relative overflow-hidden">
            <div className="relative z-10">
                <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_10%_10%,rgba(20,184,166,0.18),transparent_35%),radial-gradient(circle_at_80%_20%,rgba(14,165,233,0.14),transparent_40%),radial-gradient(circle_at_50%_90%,rgba(249,115,22,0.12),transparent_35%)]" />
                <div className="absolute -top-32 -left-28 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl animate-float pointer-events-none" />
                <div className="absolute -bottom-36 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl animate-float pointer-events-none" style={{ animationDelay: '0.8s' }} />

                <header className="max-w-[88rem] mx-auto px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-400 to-cyan-500 flex items-center justify-center text-slate-900 font-black text-xl shadow-lg shadow-cyan-500/20">
                            A
                        </div>
                        <div>
                            <p className="text-xl font-black leading-none">AutismCare</p>
                            <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400 mt-1">Compassion + Clarity</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 self-start sm:self-auto">
                        <Link to="/login" className="btn-secondary !px-5 !py-2.5 !text-sm !text-slate-900">Sign In</Link>
                        <Link to="/register" className="btn-primary !px-5 !py-2.5 !text-sm !text-slate-900">Get Started</Link>
                    </div>
                </header>

                <main className="max-w-[88rem] mx-auto px-6 pb-14 pt-3 md:pt-5 grid lg:grid-cols-2 gap-6 xl:gap-8 items-start">
                    <section className="page-enter lg:pr-2">
                        <div className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 mb-5 border border-[#8ea9dd]/85 bg-gradient-to-r from-[#6789eb] via-[#5f9fdf] to-[#49cebb] shadow-[0_12px_24px_-16px_rgba(53,94,168,0.55)]">
                            <FiHeart size={16} className="text-[#113f66]" />
                            <span className="text-sm font-bold text-slate-900">Designed for families, therapists, and pediatric specialists</span>
                        </div>

                        <h1 className="text-4xl sm:text-5xl md:text-7xl font-black leading-[1.02] tracking-tight mb-5">
                            Welcome to a
                            <span className="block bg-gradient-to-r from-teal-700 via-cyan-700 to-amber-700 bg-clip-text text-transparent">
                                kinder autism care experience
                            </span>
                        </h1>

                        <p className="text-slate-800 text-xl max-w-2xl leading-relaxed mb-7 font-semibold">
                            AutismCare helps your team understand emotional signals faster, coordinate therapy decisions,
                            and turn observations into confident, daily support.
                        </p>

                        <div className="mb-7 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-[680px]">
                            <div className="rounded-3xl border border-white/[0.12] bg-white/[0.03] p-3">
                                <img
                                    src={childTherapyImage}
                                    alt="Therapist and child engaging during a support activity"
                                    loading="lazy"
                                    className="w-full h-full max-h-[280px] object-contain welcome-hero-image"
                                />
                            </div>
                            <div className="rounded-3xl border border-white/[0.12] bg-white/[0.03] p-3">
                                <img
                                    src={welcomePuzzleImage}
                                    alt="Child focused on solving puzzle pieces during therapy play"
                                    loading="lazy"
                                    onError={(event) => {
                                        event.currentTarget.src = childTherapyImage;
                                    }}
                                    className="w-full h-full max-h-[280px] object-contain welcome-hero-image-delayed"
                                />
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3.5 mb-8">
                            <Link to="/register" className="btn-primary !text-base !px-7 !py-3.5 !text-slate-900 flex items-center gap-2">
                                <span>Create Account</span>
                                <FiArrowRight size={16} />
                            </Link>
                            <Link to="/login" className="btn-secondary !text-base !px-7 !py-3.5 !text-slate-900">I Already Have an Account</Link>
                        </div>

                        <div className="grid sm:grid-cols-3 gap-4">
                            {impactStats.map((item) => (
                                <div key={item.label} className="card-sm p-5">
                                    <p className="text-2xl font-black text-slate-900">{item.value}</p>
                                    <p className="text-sm text-slate-700 mt-1.5 leading-snug font-semibold">{item.label}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    <section className="relative page-enter" style={{ animationDelay: '120ms' }}>
                        <div className="card-glass p-8 md:p-12 relative overflow-hidden">
                            <div className="absolute top-0 right-0 h-48 w-48 rounded-full bg-cyan-400/10 blur-2xl" />
                            <div className="absolute bottom-0 left-0 h-44 w-44 rounded-full bg-orange-400/10 blur-2xl" />

                            <div className="relative">
                                <div className="grid sm:grid-cols-2 gap-4 mb-8">
                                    {careMoments.map((moment, index) => (
                                        <div
                                            key={moment.title}
                                            className={`relative overflow-hidden rounded-3xl border border-white/[0.12] bg-white/[0.04] p-2 ${index === 0 ? 'welcome-image-drift' : 'welcome-image-drift-delayed'}`}
                                        >
                                            <img
                                                src={moment.image}
                                                alt={moment.title}
                                                loading="lazy"
                                                className={`w-full h-48 object-cover rounded-2xl ${moment.imgClass} welcome-image-glow`}
                                            />
                                            <div className="absolute left-4 right-4 bottom-4 rounded-xl border border-white/20 bg-slate-900/55 backdrop-blur-md px-3 py-2">
                                                <p className="text-sm font-black text-slate-900 leading-tight">{moment.title}</p>
                                                <p className="text-xs text-slate-700 mt-1 font-semibold">{moment.caption}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="inline-flex items-center gap-2 bg-cyan-500/15 border border-cyan-600/35 rounded-full px-4 py-2 mb-7">
                                    <FiClock size={14} className="text-cyan-700" />
                                    <span className="text-sm font-bold text-slate-900">Focused daily workflow</span>
                                </div>

                                <div className="space-y-4">
                                    {carePillars.map(({ title, description, icon: Icon }, index) => (
                                        <div key={title} className={`rounded-2xl border p-5 backdrop-blur-sm ${pillarToneClasses[index % pillarToneClasses.length].card}`}>
                                            <div className="flex items-start gap-3">
                                                <div className={`mt-1 w-10 h-10 rounded-xl bg-gradient-to-br border flex items-center justify-center ${pillarToneClasses[index % pillarToneClasses.length].icon}`}>
                                                    <Icon size={17} />
                                                </div>
                                                <div>
                                                    <h3 className="font-black text-slate-900 text-[15px] mb-1">{title}</h3>
                                                    <p className="text-[15px] text-slate-800 leading-relaxed font-semibold">{description}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-6 p-5 rounded-2xl bg-gradient-to-r from-[#74d3ba]/60 to-[#67cfd0]/50 border border-[#3da88d]/60 shadow-[0_18px_32px_-22px_rgba(28,121,98,0.65)] flex items-start gap-3">
                                    <FiShield className="text-emerald-800 mt-0.5 shrink-0" size={19} />
                                    <p className="text-[15px] text-slate-900 leading-relaxed font-bold">
                                        Privacy-first care records with role-based access for parents and doctors.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>
                </main>
            </div>
        </div>
    );
};

export default Welcome;
