import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Briefcase,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  GraduationCap,
  Link2,
  Mail,
  MapPin,
  Phone,
  Search,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { applicationService, getApplicationMeta } from '../../api/applicationService';
import { jobService } from '../../api/jobService';
import { profileService } from '../../api/profileService';
import { extractApiError } from '../../api/axiosClient';
import { useToast } from '../../context/ToastContext';
import { enrichJob, formatRelativeDate } from '../../utils/jobHelpers';
import { getProfileMeta, parseSkillTags } from '../../utils/profileHelpers';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';

const STATUS_ACTIONS = [
  {
    status: 'UNDER_REVIEW',
    label: 'Under Review',
    icon: Clock,
    classes: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
  },
  {
    status: 'SHORTLISTED',
    label: 'Shortlist',
    icon: Award,
    classes: 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
  },
  {
    status: 'HIRED',
    label: 'Hire',
    icon: CheckCircle2,
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
  },
  {
    status: 'REJECTED',
    label: 'Reject',
    icon: XCircle,
    classes: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100',
  },
];

export default function RecruiterApplicationsReviewPage() {
  const { jobId } = useParams();
  const toast = useToast();

  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [profilesById, setProfilesById] = useState({});
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const attemptedProfileIdsRef = useRef(new Set());

  useEffect(() => {
    let active = true;
    async function loadReviewData() {
      setLoading(true);
      try {
        const [jobData, allApps, allProfiles] = await Promise.all([
          jobService.getJobById(jobId).catch(() => null),
          applicationService.getAllApplications().catch(() => []),
          profileService.getAllProfiles().catch(() => []),
        ]);
        if (!active) return;

        setJob(enrichJob(jobData));

        const profileDict = {};
        allProfiles.forEach((p) => {
          profileDict[p.id] = { ...p, ...getProfileMeta(p.email) };
        });

        const jobApps = allApps
          .filter((a) => Number(a.jobId) === Number(jobId))
          .sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate));

        // Enrich any missing profile details from locally saved application snapshots
        jobApps.forEach((app) => {
          if (!profileDict[app.profileId]) {
            const meta = getApplicationMeta(app.id, app.jobId, app.profileId);
            if (meta?.candidateSnapshot) {
              profileDict[app.profileId] = meta.candidateSnapshot;
            }
          }
        });

        setProfilesById(profileDict);
        setApplications(jobApps);
        if (jobApps.length > 0) {
          setSelectedAppId(jobApps[0].id);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReviewData();
    return () => {
      active = false;
    };
  }, [jobId]);

  const selectedApplication = useMemo(
    () => applications.find((a) => a.id === selectedAppId) || null,
    [applications, selectedAppId]
  );

  // Try fetching individual profile when an applicant is selected
  useEffect(() => {
    if (!selectedApplication) return;
    const pid = selectedApplication.profileId;
    if (profilesById[pid]?.fullName || attemptedProfileIdsRef.current.has(pid)) return;
    attemptedProfileIdsRef.current.add(pid);

    let active = true;
    async function fetchCandidateProfile() {
      setLoadingProfile(true);
      try {
        const fetched = await profileService.getProfileById(pid);
        if (active && fetched) {
          setProfilesById((prev) => ({
            ...prev,
            [pid]: { ...fetched, ...getProfileMeta(fetched.email) },
          }));
        }
      } catch {
        // Fallback already handled via snapshot
      } finally {
        if (active) setLoadingProfile(false);
      }
    }
    fetchCandidateProfile();
    return () => {
      active = false;
    };
  }, [selectedApplication, profilesById]);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      if (
        statusFilter !== 'ALL' &&
        String(app.status || 'APPLIED').toUpperCase() !== statusFilter
      ) {
        return false;
      }
      if (search.trim()) {
        const p = profilesById[app.profileId];
        const text = `${p?.fullName || ''} ${p?.email || ''} ${p?.skills || ''} ${app.profileId}`.toLowerCase();
        if (!text.includes(search.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [applications, statusFilter, search, profilesById]);

  const handleStatusChange = async (app, nextStatus) => {
    setUpdatingStatus(nextStatus);
    try {
      const updated = await applicationService.updateApplicationStatus(app.id, nextStatus);
      setApplications((prev) =>
        prev.map((item) =>
          item.id === app.id ? { ...item, status: updated?.status || nextStatus } : item
        )
      );
      toast.success(
        `Applicant status updated to ${nextStatus.replace('_', ' ')}.`,
        'Status Updated'
      );
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to update application status.'));
    } finally {
      setUpdatingStatus('');
    }
  };

  const handleSelectApplicant = (app) => {
    setSelectedAppId(app.id);
    setMobileDetailOpen(true);
  };

  const activeProfile = selectedApplication
    ? profilesById[selectedApplication.profileId] ||
      getApplicationMeta(
        selectedApplication.id,
        selectedApplication.jobId,
        selectedApplication.profileId
      )?.candidateSnapshot ||
      null
    : null;

  const activeMeta = selectedApplication
    ? getApplicationMeta(
        selectedApplication.id,
        selectedApplication.jobId,
        selectedApplication.profileId
      )
    : {};

  const reviewPanelContent = selectedApplication ? (
    <div className="space-y-6">
      {/* Applicant Top Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-sm font-bold text-white">
            {(activeProfile?.fullName || `C${selectedApplication.profileId}`)
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase())
              .join('')}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl font-extrabold text-slate-900">
                {activeProfile?.fullName || `Candidate #${selectedApplication.profileId}`}
              </h2>
              <StatusBadge status={selectedApplication.status} />
            </div>
            {activeProfile?.headline && (
              <p className="mt-0.5 text-sm font-medium text-indigo-700">
                {activeProfile.headline}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-500">
              Application #{selectedApplication.id} • Applied{' '}
              {formatRelativeDate(selectedApplication.appliedDate)}
            </p>
          </div>
        </div>
      </div>

      {/* One-Click Status Actions */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          One-Click Pipeline Decision
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {STATUS_ACTIONS.map((action) => {
            const isCurrent =
              String(selectedApplication.status).toUpperCase() === action.status;
            return (
              <button
                key={action.status}
                type="button"
                disabled={Boolean(updatingStatus) || isCurrent}
                onClick={() => handleStatusChange(selectedApplication, action.status)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all disabled:opacity-60 ${
                  isCurrent
                    ? 'ring-2 ring-indigo-600/30 ' + action.classes
                    : action.classes
                }`}
              >
                <action.icon className="h-3.5 w-3.5" />
                {updatingStatus === action.status ? 'Updating...' : action.label}
              </button>
            );
          })}
        </div>
      </div>

      {loadingProfile ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-20 rounded-xl bg-slate-100" />
          <div className="h-28 rounded-xl bg-slate-100" />
        </div>
      ) : (
        <>
          {/* Contact & Links */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-slate-400" />
              <span className="truncate font-medium text-slate-800">
                {activeProfile?.email || 'Email restricted by Profile Service'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-slate-400" />
              <span>{activeProfile?.contact || 'Not provided'}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>{activeProfile?.location || 'Location not listed'}</span>
            </div>
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-slate-400" />
              <span>Profile ID #{selectedApplication.profileId}</span>
            </div>
          </div>

          {/* Skills */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Candidate Skills
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {parseSkillTags(activeProfile?.skills).length > 0 ? (
                parseSkillTags(activeProfile?.skills).map((skill) => (
                  <span
                    key={skill}
                    className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-700"
                  >
                    {skill}
                  </span>
                ))
              ) : (
                <p className="text-xs text-slate-500">
                  No skills metadata available for this applicant yet.
                </p>
              )}
            </div>
          </div>

          {/* Experience & Education */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Briefcase className="h-4 w-4 text-indigo-600" />
                Experience
              </div>
              <p className="mt-2 text-sm text-slate-800">
                {activeProfile?.experience || 'Experience details on resume'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <GraduationCap className="h-4 w-4 text-indigo-600" />
                Education
              </div>
              <p className="mt-2 text-sm text-slate-800">
                {activeProfile?.education || 'Education details on resume'}
              </p>
            </div>
          </div>

          {/* Cover Note */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Candidate Cover Note
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {activeMeta?.coverNote
                ? activeMeta.coverNote
                : 'No cover note was included with this application.'}
            </p>
          </div>

          {/* Resume & Portfolio Preview */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Resume & Links</p>
                  <p className="text-xs text-slate-500">
                    {activeProfile?.resumeUrl
                      ? activeProfile.resumeUrl
                      : 'No external resume URL attached'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeProfile?.resumeUrl && (
                  <a
                    href={activeProfile.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    Open Resume
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {activeProfile?.linkedinUrl && (
                  <a
                    href={activeProfile.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    LinkedIn
                  </a>
                )}
                {activeProfile?.portfolioUrl && (
                  <a
                    href={activeProfile.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Portfolio
                  </a>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  ) : (
    <EmptyState
      icon={Users}
      title="Select an applicant to review"
      description="Click any candidate in the queue to inspect their full profile, resume, and update their status."
    />
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/recruiter/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Recruiter Dashboard
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            Applicant Review: {job?.jobTitle || `Requisition #${jobId}`}
          </h1>
          <p className="text-sm text-slate-500">
            {job?.companyName || 'Enterprise Partner'} • {applications.length} total
            applicant{applications.length === 1 ? '' : 's'}
          </p>
        </div>

        <Link
          to={`/recruiter/jobs/${jobId}/edit`}
          className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Edit Job Posting
        </Link>
      </div>

      {/* Split ATS Layout */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Applicant List */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="border-b border-slate-100 p-4 space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search applicants by name or skill..."
                  className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'HIRED', 'REJECTED'].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        statusFilter === st
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : st.replace('_', ' ')}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="max-h-[640px] divide-y divide-slate-100 overflow-y-auto">
              {loading ? (
                <div className="space-y-3 p-4 animate-pulse">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-16 rounded-xl bg-slate-100" />
                  ))}
                </div>
              ) : filteredApplications.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    icon={Users}
                    title="No applicants in queue"
                    description="No candidates match the active filter for this position."
                  />
                </div>
              ) : (
                filteredApplications.map((app) => {
                  const p = profilesById[app.profileId];
                  const isSelected = app.id === selectedAppId;
                  return (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => handleSelectApplicant(app)}
                      className={`flex w-full items-start justify-between gap-3 p-4 text-left transition-colors ${
                        isSelected
                          ? 'bg-indigo-50/80 border-l-4 border-l-indigo-600'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {p?.fullName || `Candidate #${app.profileId}`}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {p?.headline || p?.skills || `Profile ID ${app.profileId}`}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Applied {formatRelativeDate(app.appliedDate)}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Desktop Review Panel */}
        <div className="hidden lg:col-span-7 lg:block">
          <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            {reviewPanelContent}
          </div>
        </div>
      </div>

      {/* Mobile Slide-Over Review Drawer */}
      {mobileDetailOpen && selectedApplication && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileDetailOpen(false)}
          />
          <div className="fixed inset-y-0 right-0 flex w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <span className="font-bold text-slate-900">Applicant Review</span>
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{reviewPanelContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
