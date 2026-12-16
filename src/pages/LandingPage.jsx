import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Cloud,
  Code2,
  Cpu,
  Globe2,
  Layers,
  LineChart,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { jobService } from '../api/jobService';
import { applicationService } from '../api/applicationService';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { computeSkillMatch, enrichJob } from '../utils/jobHelpers';
import JobCard from '../components/JobCard';
import ApplyModal from '../components/ApplyModal';
import { JobCardSkeleton } from '../components/Skeletons';
import EmptyState from '../components/EmptyState';

const FEATURED_CATEGORIES = [
  {
    name: 'Enterprise Software',
    query: 'Software',
    countLabel: 'Engineering & Backend',
    icon: Code2,
    accent: 'bg-indigo-50 text-indigo-600',
  },
  {
    name: 'AI & Data',
    query: 'Data',
    countLabel: 'ML, Analytics & LLM',
    icon: Cpu,
    accent: 'bg-blue-50 text-blue-600',
  },
  {
    name: 'Cloud & Security',
    query: 'Cloud',
    countLabel: 'DevOps, SRE & SecOps',
    icon: Cloud,
    accent: 'bg-sky-50 text-sky-600',
  },
  {
    name: 'Design & Product',
    query: 'Product',
    countLabel: 'UX, UI & Product Ops',
    icon: Layers,
    accent: 'bg-violet-50 text-violet-600',
  },
  {
    name: 'FinTech & Finance',
    query: 'Finance',
    countLabel: 'Payments & Risk',
    icon: LineChart,
    accent: 'bg-emerald-50 text-emerald-600',
  },
  {
    name: 'Global Remote',
    query: 'Remote',
    countLabel: 'Distributed Teams',
    icon: Globe2,
    accent: 'bg-amber-50 text-amber-600',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { isAuthenticated, role, user } = useAuth();
  const toast = useToast();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [jobs, setJobs] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadLatestJobs() {
      setLoadingJobs(true);
      try {
        const raw = await jobService.getAllJobs();
        const enriched = raw
          .map(enrichJob)
          .sort((a, b) => Number(b.id) - Number(a.id))
          .slice(0, 6);
        if (active) setJobs(enriched);
      } catch {
        if (active) setJobs([]);
      } finally {
        if (active) setLoadingJobs(false);
      }
    }

    loadLatestJobs();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadApplied() {
      if (!isAuthenticated || role !== 'CANDIDATE' || !user?.userId) return;
      try {
        const apps = await applicationService.getAllApplications();
        if (active) {
          const ids = new Set(
            apps
              .filter((a) => Number(a.profileId) === Number(user.userId))
              .map((a) => Number(a.jobId))
          );
          setAppliedJobIds(ids);
        }
      } catch {
        // non-blocking
      }
    }
    loadApplied();
    return () => {
      active = false;
    };
  }, [isAuthenticated, role, user?.userId]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location.trim()) params.set('loc', location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const handleQuickApply = (job) => {
    if (!isAuthenticated) {
      toast.info('Please sign in as a Candidate to apply.', 'Sign In Required');
      navigate('/login', { state: { from: { pathname: `/jobs/${job.id}` } } });
      return;
    }
    if (role !== 'CANDIDATE') {
      toast.warning('Switch to a Candidate account to apply for positions.');
      return;
    }
    setSelectedJob(job);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-slate-900 via-slate-900 to-indigo-950 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-25">
          <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-indigo-500 blur-3xl" />
          <div className="absolute right-0 top-24 h-80 w-80 rounded-full bg-blue-500 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
              Enterprise Talent Acquisition
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Connect Top Talent with{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-blue-200 to-sky-300 bg-clip-text text-transparent">
                Enterprise Teams
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              CareerLink Networks unifies structured candidate profiles, real-time
              application tracking, and high-velocity recruiter review workflows in one
              platform.
            </p>

            {/* Quick Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-9 rounded-2xl border border-white/15 bg-white p-2 shadow-2xl shadow-slate-950/40"
            >
              <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title, skill (e.g. Spring Boot, React), or company"
                    className="w-full rounded-xl bg-transparent py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="hidden h-7 w-px bg-slate-200 md:block" />
                <div className="relative md:w-56">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Location or Remote"
                    className="w-full rounded-xl bg-transparent py-3 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
                >
                  Search Jobs
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </form>

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/jobs"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 shadow-sm hover:bg-slate-100 transition-colors"
              >
                <Briefcase className="h-4 w-4 text-indigo-600" />
                Browse Jobs
              </Link>
              <Link
                to={isAuthenticated && role === 'RECRUITER' ? '/recruiter/jobs/new' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/15 transition-colors"
              >
                <Building2 className="h-4 w-4 text-indigo-300" />
                Post a Job
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Explore Specializations
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Featured Job Categories
            </h2>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all openings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURED_CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() =>
                navigate(
                  cat.query === 'Remote'
                    ? '/jobs?mode=Remote'
                    : `/jobs?industry=${encodeURIComponent(cat.name)}`
                )
              }
              className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
            >
              <div className="flex items-center gap-4">
                <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${cat.accent}`}>
                  <cat.icon className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">{cat.countLabel}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 group-hover:text-indigo-600 transition-all" />
            </button>
          ))}
        </div>
      </section>

      {/* How It Works Split Workflow */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Built for Velocity
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              How CareerLink Works
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Dedicated workflows tailored for candidates advancing their careers and
              enterprise hiring teams.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Candidate Track */}
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/60 to-white p-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                <Users className="h-3.5 w-3.5" />
                For Job Seekers
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Build once, apply everywhere with live status tracking
              </h3>
              <ul className="mt-5 space-y-3.5">
                {[
                  'Create a structured profile with skills, work history, and resume links.',
                  'Filter active enterprise openings by work mode, level, salary, and industry.',
                  'Submit one-click applications pre-filled from your Profile Service record.',
                  'Track every application from Applied through Shortlisted and Hired.',
                ].map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link
                  to={isAuthenticated && role === 'CANDIDATE' ? '/candidate/dashboard' : '/register'}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  {isAuthenticated && role === 'CANDIDATE'
                    ? 'Go to Candidate Dashboard'
                    : 'Get Started as Candidate'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Recruiter Track */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-slate-200/80 px-3 py-1 text-xs font-semibold text-slate-800">
                <ShieldCheck className="h-3.5 w-3.5" />
                For Corporate Recruiters
              </div>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Publish roles & review qualified applicants in a split ATS view
              </h3>
              <ul className="mt-5 space-y-3.5">
                {[
                  'Publish and manage enterprise job requisitions across global regions.',
                  'Monitor live applicant pipelines, shortlists, and hires from one dashboard.',
                  'Inspect candidate resumes, skills, and cover notes in a unified ATS panel.',
                  'Advance candidates with one-click status transitions synced in real time.',
                ].map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-700" />
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link
                  to={isAuthenticated && role === 'RECRUITER' ? '/recruiter/dashboard' : '/register'}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-indigo-600"
                >
                  {isAuthenticated && role === 'RECRUITER'
                    ? 'Open Recruiter ATS'
                    : 'Start Hiring with CareerLink'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Active Job Listings */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Live from Job Service
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Latest Active Openings
            </h2>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Explore All Jobs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7">
          {loadingJobs ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <JobCardSkeleton key={idx} />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No active job openings loaded"
              description="Make sure the CareerLink API Gateway (port 2029) and Job Service are running, or sign in as a recruiter to post a new role."
              action={
                <Link
                  to="/jobs"
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Open Job Board
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {jobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  hasApplied={appliedJobIds.has(Number(job.id))}
                  matchScore={
                    role === 'CANDIDATE'
                      ? computeSkillMatch(job.skills, user?.profile?.skills)
                      : null
                  }
                  showQuickApply={role !== 'RECRUITER'}
                  onQuickApply={handleQuickApply}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ApplyModal
        job={selectedJob}
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        onApplied={(created) => {
          if (created?.jobId) {
            setAppliedJobIds((prev) => new Set([...prev, Number(created.jobId)]));
          }
        }}
      />
    </div>
  );
}
