import React, { useState } from 'react';
import { useForm, useFieldArray, Controller } from 'react-hook-form';
import api from '../api';

const Section = ({ title, children }) => (
    <div className="mb-8 p-6 bg-white rounded-lg shadow-md">
        <h3 className="text-xl font-semibold mb-4 text-gray-800 border-b pb-2">{title}</h3>
        {children}
    </div>
);

const InputGroup = ({ label, register, name, placeholder, type = "text", required = false }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <input
            type={type}
            {...register(name, { required })}
            placeholder={placeholder}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
        />
    </div>
);

const TextAreaGroup = ({ label, register, name, placeholder, rows = 3 }) => (
    <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
        <textarea
            {...register(name)}
            placeholder={placeholder}
            rows={rows}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
        />
    </div>
);

export default function ResumeForm() {
    const { register, control, handleSubmit, watch, reset, setValue } = useForm({
        defaultValues: {
            basics: { name: '', email: '', phone: '', url: '', location: { address: '' } },
            experience: [],
            education: [],
            skills: '', // processing as string for UI, array for API
            projects: []
        }
    });

    const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({ control, name: "experience" });
    const { fields: eduFields, append: appendEdu, remove: removeEdu } = useFieldArray({ control, name: "education" });
    const { fields: projFields, append: appendProj, remove: removeProj } = useFieldArray({ control, name: "projects" });

    const [resumeId, setResumeId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [downloadUrl, setDownloadUrl] = useState(null);
    const [message, setMessage] = useState('');

    const processFormValues = (data) => {
        // Convert skills string to array
        const skillsArray = data.skills.split(',').map(s => s.trim()).filter(s => s);

        // Process bullets (textarea to array)
        const processBullets = (items, key) => {
            return items.map(item => ({
                ...item,
                highlights: typeof item.highlights === 'string'
                    ? item.highlights.split('\n').map(s => s.trim()).filter(s => s)
                    : item.highlights
            }));
        };

        return {
            ...data,
            skills: skillsArray,
            experience: processBullets(data.experience, 'highlights'),
            projects: processBullets(data.projects, 'highlights')
        };
    };

    const onSubmit = async (data) => {
        setLoading(true);
        setMessage('');
        try {
            const formattedData = processFormValues(data);
            const res = await api.post('/resume', formattedData);
            setResumeId(res.data.id);
            setMessage('Resume saved! ID: ' + res.data.id);
        } catch (err) {
            console.error(err);
            setMessage('Error saving resume');
        } finally {
            setLoading(false);
        }
    };

    const handleOptimize = async () => {
        if (!resumeId) return setMessage('Save resume first');
        setLoading(true);
        setMessage('Optimizing with AI...');
        try {
            const res = await api.post(`/resume/${resumeId}/optimize`);

            // Update form with optimized data
            // We need to convert arrays back to strings for TextAreas
            const newData = res.data;
            newData.skills = newData.skills.join(', ');
            newData.experience = newData.experience.map(e => ({ ...e, highlights: e.highlights.join('\n') }));
            newData.projects = newData.projects.map(p => ({ ...p, highlights: p.highlights.join('\n') }));

            reset(newData);
            setMessage('Optimization complete! Review changes.');
        } catch (err) {
            console.error(err);
            setMessage('Error optimizing: ' + (err.response?.data?.detail || err.message));
        } finally {
            setLoading(false);
        }
    };

    const handleCompile = async () => {
        if (!resumeId) return setMessage('Save resume first');
        setLoading(true);
        setMessage('Generating PDF...');
        try {
            // Save current state first to ensure PDF is up to date
            await handleSubmit(onSubmit)();

            const res = await api.post(`/resume/${resumeId}/compile`);
            setDownloadUrl(res.data.url); // Use relative URL or full URL if backend provides it
            setMessage('PDF Ready!');
        } catch (err) {
            console.error(err);
            setMessage('Error compiling PDF');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto pb-20">
            <div className="flex justify-between items-center mb-6 px-6">
                <h2 className="text-3xl font-bold text-gray-800">Resume Editor</h2>
                <div className="space-x-4">
                    <button onClick={handleSubmit(onSubmit)} disabled={loading} className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700">
                        {loading ? 'Saving...' : 'Save Draft'}
                    </button>
                    <button onClick={handleOptimize} disabled={loading || !resumeId} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-blue-300">
                        AI Optimize
                    </button>
                    <button onClick={handleCompile} disabled={loading || !resumeId} className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-green-300">
                        Generate PDF
                    </button>
                </div>
            </div>

            {message && <div className="mb-4 px-6 text-center text-blue-800 font-semibold">{message}</div>}

            {downloadUrl && (
                <div className="mb-6 px-6 text-center">
                    <a href={`http://localhost:8000${downloadUrl}`} target="_blank" rel="noopener noreferrer" className="inline-block px-6 py-3 bg-red-600 text-white rounded-lg shadow hover:bg-red-700 transition">
                        Download PDF
                    </a>
                </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)}>

                {/* BASICS */}
                <Section title="Basics">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <InputGroup label="Full Name" name="basics.name" register={register} required />
                        <InputGroup label="Email" name="basics.email" register={register} required />
                        <InputGroup label="Phone" name="basics.phone" register={register} />
                        <InputGroup label="Portfolio URL" name="basics.url" register={register} />
                        <InputGroup label="Address" name="basics.location.address" register={register} />
                    </div>
                </Section>

                {/* EXPERIENCE */}
                <Section title="Experience">
                    {expFields.map((field, index) => (
                        <div key={field.id} className="mb-6 pb-6 border-b last:border-0 relative">
                            <button type="button" onClick={() => removeExp(index)} className="absolute top-0 right-0 text-red-500 hover:text-red-700">Remove</button>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InputGroup label="Company" name={`experience.${index}.name`} register={register} required />
                                <InputGroup label="Position" name={`experience.${index}.position`} register={register} required />
                                <InputGroup label="Start Date" name={`experience.${index}.startDate`} register={register} placeholder="YYYY-MM" />
                                <InputGroup label="End Date" name={`experience.${index}.endDate`} register={register} placeholder="YYYY-MM or Present" />
                            </div>
                            <TextAreaGroup
                                label="Achievements (One bullet per line)"
                                name={`experience.${index}.highlights`}
                                register={register}
                                rows={5}
                                placeholder="- Led a team of 5 engineers..."
                            />
                        </div>
                    ))}
                    <button type="button" onClick={() => appendExp({ name: '', position: '', highlights: '' })} className="text-blue-600 hover:underline">+ Add Experience</button>
                </Section>

                {/* PROJECTS */}
                <Section title="Projects">
                    {projFields.map((field, index) => (
                        <div key={field.id} className="mb-6 pb-6 border-b last:border-0 relative">
                            <button type="button" onClick={() => removeProj(index)} className="absolute top-0 right-0 text-red-500 hover:text-red-700">Remove</button>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InputGroup label="Project Name" name={`projects.${index}.name`} register={register} />
                                <InputGroup label="Description" name={`projects.${index}.description`} register={register} />
                                <InputGroup label="Start Date" name={`projects.${index}.startDate`} register={register} />
                                <InputGroup label="End Date" name={`projects.${index}.endDate`} register={register} />
                                <InputGroup label="URL" name={`projects.${index}.url`} register={register} />
                            </div>
                            <TextAreaGroup
                                label="Highlights (One bullet per line)"
                                name={`projects.${index}.highlights`}
                                register={register}
                                rows={3}
                            />
                        </div>
                    ))}
                    <button type="button" onClick={() => appendProj({ name: '', description: '', highlights: '' })} className="text-blue-600 hover:underline">+ Add Project</button>
                </Section>

                {/* EDUCATION */}
                <Section title="Education">
                    {eduFields.map((field, index) => (
                        <div key={field.id} className="mb-4 pb-4 border-b last:border-0 relative">
                            <button type="button" onClick={() => removeEdu(index)} className="absolute top-0 right-0 text-red-500 hover:text-red-700">Remove</button>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <InputGroup label="Institution" name={`education.${index}.institution`} register={register} />
                                <InputGroup label="Area of Study" name={`education.${index}.area`} register={register} />
                                <InputGroup label="Degree Type" name={`education.${index}.studyType`} register={register} placeholder="BS, MS, etc" />
                                <InputGroup label="Score/GPA" name={`education.${index}.score`} register={register} />
                                <InputGroup label="Start Date" name={`education.${index}.startDate`} register={register} />
                                <InputGroup label="End Date" name={`education.${index}.endDate`} register={register} />
                            </div>
                        </div>
                    ))}
                    <button type="button" onClick={() => appendEdu({ institution: '', area: '' })} className="text-blue-600 hover:underline">+ Add Education</button>
                </Section>

                {/* SKILLS */}
                <Section title="Skills">
                    <TextAreaGroup
                        label="Unformatted Skills (Comma separated)"
                        name="skills"
                        register={register}
                        placeholder="Python, React, Docker, SQL..."
                    />
                </Section>

            </form>
        </div>
    );
}
