import React, { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import api from '../api';

/* ── helpers ── */
const Label = ({ children }) => <label className="field-label">{children}</label>;

const Input = ({ register, name, placeholder, required, type = 'text' }) => (
    <input type={type} {...register(name, { required })} placeholder={placeholder} className="input-field" />
);

const TextArea = ({ register, name, placeholder, rows = 4 }) => (
    <textarea {...register(name)} placeholder={placeholder} rows={rows} className="input-field resize-none" />
);

const Field = ({ label, children }) => (
    <div><Label>{label}</Label>{children}</div>
);

const SectionCard = ({ title, icon, children }) => (
    <div className="glass-card p-6 mb-5">
        <div className="flex items-center gap-2 mb-5">
            <span className="text-lg">{icon}</span>
            <p className="section-title mb-0">{title}</p>
        </div>
        {children}
    </div>
);

/* ── toast-like status banner ── */
const Banner = ({ msg, type }) => {
    if (!msg) return null;
    const color = type === 'error' ? 'border-red-500/30 text-red-300' : type === 'success' ? 'border-emerald-500/30 text-emerald-300' : 'border-violet-500/30 text-violet-300';
    return <div className={`glass-card px-4 py-3 mb-5 text-sm ${color}`}>{msg}</div>;
};

export default function ResumeForm() {
    const { register, control, handleSubmit, reset } = useForm({
        defaultValues: {
            basics: { name: '', label: '', email: '', phone: '', url: '', location: { address: '' } },
            experience: [],
            education: [],
            projects: [],
            skills: '',
            certifications: '',
        },
    });

    const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({ control, name: 'experience' });
    const { fields: eduFields, append: appendEdu, remove: removeEdu } = useFieldArray({ control, name: 'education' });
    const { fields: projFields, append: appendProj, remove: removeProj } = useFieldArray({ control, name: 'projects' });

    const [resumeId, setResumeId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [banner, setBanner] = useState({ msg: '', type: '' });
    const [downloadUrl, setDownloadUrl] = useState(null);

    const showBanner = (msg, type = 'info') => setBanner({ msg, type });

    const processData = (data) => ({
        ...data,
        skills: data.skills.split(',').map(s => s.trim()).filter(Boolean),
        certifications: (data.certifications || '').split('\n').map(s => s.trim()).filter(Boolean),
        experience: data.experience.map(e => ({ ...e, highlights: (typeof e.highlights === 'string' ? e.highlights : '').split('\n').map(s => s.trim()).filter(Boolean) })),
        projects: data.projects.map(p => ({ ...p, highlights: (typeof p.highlights === 'string' ? p.highlights : '').split('\n').map(s => s.trim()).filter(Boolean) })),
    });

    const onSave = async (data) => {
        setLoading(true); setDownloadUrl(null); showBanner('Saving…');
        try {
            const res = await api.post('/resume', processData(data));
            setResumeId(res.data.id);
            showBanner('Draft saved!', 'success');
        } catch { showBanner('Error saving resume.', 'error'); }
        finally { setLoading(false); }
    };

    const handleOptimize = async () => {
        if (!resumeId) return showBanner('Save first, then optimize.', 'error');
        setLoading(true); showBanner('Optimizing with AI… this may take a moment.', 'info');
        try {
            const res = await api.post(`/resume/${resumeId}/optimize`);
            const d = res.data;
            reset({
                ...d,
                skills: d.skills.join(', '),
                certifications: (d.certifications || []).join('\n'),
                experience: d.experience.map(e => ({ ...e, highlights: e.highlights.join('\n') })),
                projects: d.projects.map(p => ({ ...p, highlights: p.highlights.join('\n') })),
            });
            showBanner('Optimization complete! Bullets have been rewritten.', 'success');
        } catch (err) {
            showBanner('Error: ' + (err.response?.data?.detail || err.message), 'error');
        } finally { setLoading(false); }
    };

    const handleCompile = async () => {
        if (!resumeId) return showBanner('Save first, then generate PDF.', 'error');
        setLoading(true); showBanner('Generating ATS-safe PDF…', 'info');
        try {
            await handleSubmit(onSave)();
            const res = await api.post(`/resume/${resumeId}/compile`);
            setDownloadUrl(res.data.url);
            showBanner('PDF ready!', 'success');
        } catch { showBanner('Error generating PDF.', 'error'); }
        finally { setLoading(false); }
    };

    const handleImport = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setLoading(true); showBanner('Parsing resume... this may take a moment.', 'info');
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await api.post('/resume/parse', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            const d = res.data;
            reset({
                ...d,
                skills: (d.skills || []).join(', '),
                certifications: (d.certifications || []).join('\n'),
                experience: (d.experience || []).map(e => ({ ...e, highlights: (e.highlights || []).join('\n') })),
                projects: (d.projects || []).map(p => ({ ...p, highlights: (p.highlights || []).join('\n') })),
            });
            showBanner('Resume imported successfully!', 'success');
            setResumeId(null); // Reset ID since it's a new import
        } catch (err) {
            showBanner('Error importing resume: ' + (err.response?.data?.detail || err.message), 'error');
        } finally {
            setLoading(false);
            e.target.value = ''; // Reset input
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-white mb-1">Resume Editor</h1>
                    <p className="text-gray-500 text-sm">Build your ATS-friendly resume below.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <label className="btn-secondary cursor-pointer">
                        {loading ? '…' : 'Import Resume'}
                        <input type="file" className="hidden" onChange={handleImport} accept=".pdf,.docx,.txt" disabled={loading} />
                    </label>
                    <button onClick={handleSubmit(onSave)} disabled={loading} className="btn-secondary">
                        {loading ? '…' : 'Save Draft'}
                    </button>
                    <button onClick={handleOptimize} disabled={loading || !resumeId} className="btn-primary">
                        ✦ AI Optimize
                    </button>
                    <button onClick={handleCompile} disabled={loading || !resumeId} className="btn-success">
                        ↓ Generate PDF
                    </button>
                </div>
            </div>

            <Banner msg={banner.msg} type={banner.type} />

            {downloadUrl && (
                <a
                    href={`http://localhost:8000${downloadUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 mb-6 px-6 py-4 rounded-2xl bg-gradient-to-r from-emerald-700/40 to-teal-700/30 border border-emerald-500/30 text-emerald-300 font-semibold text-sm hover:from-emerald-600/60 transition-all"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" /></svg>
                    Download PDF Resume
                </a>
            )}

            <form onSubmit={handleSubmit(onSave)} className="space-y-0">

                {/* BASICS */}
                <SectionCard title="Personal Info" icon="👤">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Field label="Full Name"><Input register={register} name="basics.name" placeholder="Jane Doe" required /></Field>
                        <Field label="Job Title / Label"><Input register={register} name="basics.label" placeholder="Software Engineer" /></Field>
                        <Field label="Email"><Input register={register} name="basics.email" placeholder="jane@example.com" required /></Field>
                        <Field label="Phone"><Input register={register} name="basics.phone" placeholder="+1 555 000 1234" /></Field>
                        <Field label="Portfolio / LinkedIn URL"><Input register={register} name="basics.url" placeholder="https://linkedin.com/in/jane" /></Field>
                        <Field label="City / Address"><Input register={register} name="basics.location.address" placeholder="San Francisco, CA" /></Field>
                    </div>
                </SectionCard>

                {/* EXPERIENCE */}
                <SectionCard title="Work Experience" icon="💼">
                    {expFields.map((field, i) => (
                        <div key={field.id} className="mb-6 pb-6 border-b border-white/10 last:border-0 last:mb-0 last:pb-0">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Position {i + 1}</span>
                                <button type="button" onClick={() => removeExp(i)} className="btn-danger">Remove</button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                                <Field label="Company"><Input register={register} name={`experience.${i}.name`} placeholder="Acme Corp" required /></Field>
                                <Field label="Position"><Input register={register} name={`experience.${i}.position`} placeholder="Senior Engineer" required /></Field>
                                <Field label="Start Date"><Input register={register} name={`experience.${i}.startDate`} placeholder="2022-01" /></Field>
                                <Field label="End Date"><Input register={register} name={`experience.${i}.endDate`} placeholder="Present" /></Field>
                            </div>
                            <Field label="Achievements (one bullet per line — AI will rewrite these)">
                                <TextArea register={register} name={`experience.${i}.highlights`} placeholder="Reduced API latency by 40% through connection pooling..." rows={5} />
                            </Field>
                        </div>
                    ))}
                    <button type="button" onClick={() => appendExp({ name: '', position: '', highlights: '' })}
                        className="text-violet-400 hover:text-violet-300 text-sm font-medium flex items-center gap-1 mt-2 transition-colors">
                        <span className="text-lg leading-none">+</span> Add Position
                    </button>
                </SectionCard>

                {/* PROJECTS */}
                <SectionCard title="Projects" icon="🚀">
                    {projFields.map((field, i) => (
                        <div key={field.id} className="mb-6 pb-6 border-b border-white/10 last:border-0 last:mb-0 last:pb-0">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Project {i + 1}</span>
                                <button type="button" onClick={() => removeProj(i)} className="btn-danger">Remove</button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                                <Field label="Project Name"><Input register={register} name={`projects.${i}.name`} placeholder="Resume Builder" /></Field>
                                <Field label="Description"><Input register={register} name={`projects.${i}.description`} placeholder="ATS-friendly resume tool" /></Field>
                                <Field label="Start Date"><Input register={register} name={`projects.${i}.startDate`} placeholder="2023-06" /></Field>
                                <Field label="End Date"><Input register={register} name={`projects.${i}.endDate`} placeholder="2023-12" /></Field>
                                <Field label="URL"><Input register={register} name={`projects.${i}.url`} placeholder="https://github.com/..." /></Field>
                            </div>
                            <Field label="Highlights (one per line)">
                                <TextArea register={register} name={`projects.${i}.highlights`} placeholder="Built with FastAPI and React..." rows={3} />
                            </Field>
                        </div>
                    ))}
                    <button type="button" onClick={() => appendProj({ name: '', description: '', highlights: '' })}
                        className="text-violet-400 hover:text-violet-300 text-sm font-medium flex items-center gap-1 mt-2 transition-colors">
                        <span className="text-lg leading-none">+</span> Add Project
                    </button>
                </SectionCard>

                {/* EDUCATION */}
                <SectionCard title="Education" icon="🎓">
                    {eduFields.map((field, i) => (
                        <div key={field.id} className="mb-5 pb-5 border-b border-white/10 last:border-0 last:mb-0 last:pb-0">
                            <div className="flex justify-between items-center mb-3">
                                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Degree {i + 1}</span>
                                <button type="button" onClick={() => removeEdu(i)} className="btn-danger">Remove</button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Field label="Institution"><Input register={register} name={`education.${i}.institution`} placeholder="MIT" /></Field>
                                <Field label="Area of Study"><Input register={register} name={`education.${i}.area`} placeholder="Computer Science" /></Field>
                                <Field label="Degree Type"><Input register={register} name={`education.${i}.studyType`} placeholder="B.S." /></Field>
                                <Field label="GPA / Score"><Input register={register} name={`education.${i}.score`} placeholder="3.9" /></Field>
                                <Field label="Start Date"><Input register={register} name={`education.${i}.startDate`} placeholder="2018-09" /></Field>
                                <Field label="End Date"><Input register={register} name={`education.${i}.endDate`} placeholder="2022-05" /></Field>
                            </div>
                        </div>
                    ))}
                    <button type="button" onClick={() => appendEdu({ institution: '', area: '', studyType: '' })}
                        className="text-violet-400 hover:text-violet-300 text-sm font-medium flex items-center gap-1 mt-2 transition-colors">
                        <span className="text-lg leading-none">+</span> Add Education
                    </button>
                </SectionCard>

                {/* SKILLS */}
                <SectionCard title="Skills" icon="⚡">
                    <Field label="Comma-separated list of skills">
                        <TextArea register={register} name="skills" placeholder="Python, React, Docker, PostgreSQL, Kubernetes, TypeScript..." rows={3} />
                    </Field>
                    <p className="text-xs text-gray-600 mt-2">These will be deduplicated and merged automatically during optimization.</p>
                </SectionCard>

                {/* CERTIFICATIONS */}
                <SectionCard title="Certifications" icon="🏅">
                    <Field label="One certification per line">
                        <TextArea register={register} name="certifications" placeholder="AWS Certified Solutions Architect – 2024&#10;Google Professional Cloud Engineer – 2023" rows={4} />
                    </Field>
                </SectionCard>

            </form>
        </div>
    );
}
