
"use client";

import { useState } from "react";
import Link from "next/link";
import { LuArrowLeft, LuArrowRight, LuArrowUpRight, LuBuilding2, LuCircleCheck, LuFileText, LuGlobe, LuGraduationCap, LuMail, LuMapPin, LuUserRound } from "react-icons/lu";
import Navbar from "@/components/navbar";
import PublicationHeader from "@/components/publicationheader";
import Footer from "@/components/footer";
import PublicationFooter from "@/components/publicationfooter";


export default function InternationalRegistrationPage() {
    const [submitted, setSubmitted] = useState(false);
    const [category, setCategory] = useState("author");
    const [participation, setParticipation] = useState("physical");

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setSubmitted(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    if (submitted) {
        return (
            <main className="min-h-screen bg-slate-50 px-5 py-16">
                <div className="mx-auto max-w-xl border border-slate-200 bg-white p-8 text-center lg:p-12">
                    <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <LuCircleCheck className="h-9 w-9" />
                    </div>

                    <h1 className="mt-6 text-2xl font-bold text-slate-950">
                        Registration Submitted!
                    </h1>

                    <p className="mt-3 text-sm leading-7 text-slate-500">
                        Thank you for your interest in ICETIA 2027. Your
                        demonstration registration has been received.
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                        This is a demo confirmation. No registration has been saved.
                    </p>

                    <Link
                        href="/"
                        className="mt-8 inline-flex items-center gap-2 bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                        Return to homepage
                        <LuArrowUpRight size={16} />
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <div>
            <div className="sticky top-0 z-50">
                <PublicationHeader />
                <Navbar />
            </div>
            <main className="min-h-screen bg-slate-50">

                {/* Page heading */}
                <section className="bg-white">
                    <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16">
                        <div className="max-w-3xl">
                            <div className="inline-flex items-center gap-2 border border-blue-100 bg-blue-50 px-3 py-2 text-xs font-bold uppercase tracking-widest text-blue-700">
                                <LuGlobe size={15} />
                                International Registration
                            </div>

                            <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-950 lg:text-5xl">
                                Join ICETIA <span className="text-blue-600">2027.</span>
                            </h1>

                            <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 lg:text-base">
                                Register as an international participant for the International
                                Conference on Emerging Technologies, Innovations & Applications.
                                We look forward to welcoming you.
                            </p>

                            <div className="mt-7 flex flex-wrap gap-5 text-xs font-medium text-slate-500">
                                <span className="flex items-center gap-2">
                                    <LuMapPin size={15} className="text-blue-600" />
                                    Federal University Otuoke, Nigeria
                                </span>
                                <span className="flex items-center gap-2">
                                    <LuGlobe size={15} className="text-blue-600" />
                                    28–30 April 2027
                                </span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Registration form */}
                <section className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_340px] lg:px-8 lg:py-14">
                    <form onSubmit={handleSubmit} className="space-y-8">

                        {/* Personal information */}
                        <div className="border border-slate-200 bg-white">
                            <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
                                <LuUserRound className="text-blue-600" size={20} />
                                <div>
                                    <h2 className="font-bold text-slate-950">Personal Information</h2>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Provide your basic contact information.
                                    </p>
                                </div>
                            </div>

                            <div className="grid gap-5 p-6 tablet:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        First Name *
                                    </label>
                                    <input required name="firstName" placeholder="Enter first name"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Last Name *
                                    </label>
                                    <input required name="lastName" placeholder="Enter last name"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Email Address *
                                    </label>
                                    <input required type="email" name="email" placeholder="you@example.com"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Phone Number *
                                    </label>
                                    <input required type="tel" name="phone" placeholder="+Country code"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Country *
                                    </label>
                                    <input required name="country" placeholder="Your country"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Nationality *
                                    </label>
                                    <input required name="nationality" placeholder="Your nationality"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>
                            </div>
                        </div>

                        {/* Institution */}
                        <div className="border border-slate-200 bg-white">
                            <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
                                <LuBuilding2 className="text-blue-600" size={20} />
                                <div>
                                    <h2 className="font-bold text-slate-950">Institutional Information</h2>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Your university, organisation or affiliation.
                                    </p>
                                </div>
                            </div>

                            <div className="grid gap-5 p-6 tablet:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Institution / Organisation *
                                    </label>
                                    <input required name="institution" placeholder="Institution name"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div>
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Department
                                    </label>
                                    <input name="department" placeholder="Department"
                                        className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                </div>

                                <div className="tablet:col-span-2">
                                    <label className="mb-2 block text-xs font-semibold text-slate-700">
                                        Position / Academic Qualification
                                    </label>
                                    <select name="degree" className="w-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500">
                                        <option value="">Select your position</option>
                                        <option>Undergraduate Student</option>
                                        <option>Postgraduate Student</option>
                                        <option>Researcher</option>
                                        <option>Lecturer / Academic</option>
                                        <option>Professor</option>
                                        <option>Industry Professional</option>
                                        <option>Other</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {/* Participation */}
                        <div className="border border-slate-200 bg-white">
                            <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
                                <LuGraduationCap className="text-blue-600" size={21} />
                                <div>
                                    <h2 className="font-bold text-slate-950">Conference Participation</h2>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Select how you intend to participate.
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-6 p-6">
                                <div>
                                    <label className="mb-3 block text-xs font-semibold text-slate-700">
                                        Registration Category *
                                    </label>

                                    <div className="grid gap-3 tablet:grid-cols-2">
                                        {[
                                            { value: "author", label: "Author", desc: "Presenting a research paper" },
                                            { value: "participant", label: "Participant", desc: "Attending the conference" },
                                        ].map((item) => (
                                            <button
                                                key={item.value}
                                                type="button"
                                                onClick={() => setCategory(item.value)}
                                                className={`border p-4 text-left transition-colors ${category === item.value
                                                    ? "border-blue-600 bg-blue-50"
                                                    : "border-slate-200 hover:border-blue-300"
                                                    }`}
                                            >
                                                <span className="block text-sm font-bold text-slate-900">
                                                    {item.label}
                                                </span>
                                                <span className="mt-1 block text-xs text-slate-500">
                                                    {item.desc}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-3 block text-xs font-semibold text-slate-700">
                                        Participation Mode *
                                    </label>

                                    <div className="grid gap-3 tablet:grid-cols-2">
                                        {[
                                            { value: "physical", label: "Physical Attendance" },
                                            { value: "online", label: "Online Participation" },
                                        ].map((item) => (
                                            <button
                                                key={item.value}
                                                type="button"
                                                onClick={() => setParticipation(item.value)}
                                                className={`border p-4 text-sm font-semibold transition-colors ${participation === item.value
                                                    ? "border-blue-600 bg-blue-50 text-blue-700"
                                                    : "border-slate-200 text-slate-600 hover:border-blue-300"
                                                    }`}
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {category === "author" && (
                                    <div className="space-y-5 border-t border-slate-100 pt-6">
                                        <div className="flex items-center gap-2">
                                            <LuFileText size={18} className="text-blue-600" />
                                            <h3 className="text-sm font-bold text-slate-900">
                                                Research Paper Information
                                            </h3>
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-xs font-semibold text-slate-700">
                                                Paper Title *
                                            </label>
                                            <input required name="paperTitle" placeholder="Enter your paper title"
                                                className="w-full border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500" />
                                        </div>

                                        <div>
                                            <label className="mb-2 block text-xs font-semibold text-slate-700">
                                                Conference Track *
                                            </label>
                                            <select required name="paperTrack" className="w-full border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500">
                                                <option value="">Select paper track</option>
                                                <option>Artificial Intelligence & Machine Learning</option>
                                                <option>Computer Science & Information Technology</option>
                                                <option>Engineering & Emerging Technologies</option>
                                                <option>Other Conference Tracks</option>
                                            </select>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Terms */}
                        <label className="flex items-start gap-3 text-xs leading-6 text-slate-600">
                            <input required type="checkbox" className="mt-1 accent-blue-600" />
                            I confirm that the information provided is accurate and agree to
                            the ICETIA 2027 registration terms and conditions.
                        </label>

                        <button
                            type="submit"
                            className="flex w-full items-center justify-center gap-3 bg-blue-600 px-6 py-4 text-sm font-bold text-white transition-colors hover:bg-blue-700"
                        >
                            Submit Registration
                            <LuArrowUpRight size={17} />
                        </button>
                    </form>

                    {/* Sidebar */}
                    <aside className="space-y-5">
                        <div className="border border-slate-200 bg-white p-6">
                            <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
                                Conference Details
                            </p>

                            <h3 className="mt-4 text-lg font-bold text-slate-950">
                                ICETIA 2027
                            </h3>

                            <p className="mt-2 text-xs leading-6 text-slate-500">
                                International Conference on Emerging Technologies,
                                Innovations & Applications.
                            </p>

                            <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
                                <div className="flex items-start gap-3">
                                    <LuMapPin size={17} className="mt-0.5 text-blue-600" />
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">Venue</p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Federal University Otuoke, Nigeria
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <LuGlobe size={17} className="mt-0.5 text-blue-600" />
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">Conference Dates</p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            28–30 April 2027
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-start gap-3">
                                    <LuMail size={17} className="mt-0.5 text-blue-600" />
                                    <div>
                                        <p className="text-xs font-semibold text-slate-800">Contact</p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            conference@icetiaconference.org
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="border border-blue-100 bg-blue-50 p-6">
                            <LuGlobe className="text-blue-600" size={25} />

                            <h3 className="mt-4 font-bold text-slate-950">
                                International Participants
                            </h3>

                            <p className="mt-2 text-xs leading-6 text-slate-600">
                                This registration portal is intended for participants
                                registering from outside Nigeria.
                            </p>

                            <Link
                                href="/registration"
                                className="mt-5 inline-flex items-center gap-2 text-xs font-bold text-blue-700 hover:underline"
                            >
                                View general registration
                                <LuArrowUpRight size={14} />
                            </Link>
                        </div>

                        <div className="border border-slate-200 bg-white p-6">
                            <h3 className="text-sm font-bold text-slate-900">
                                Need assistance?
                            </h3>
                            <p className="mt-2 text-xs leading-6 text-slate-500">
                                Contact the conference team if you need help with your
                                international registration.
                            </p>
                            <Link
                                href="/contact"
                                className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:underline"
                            >
                                Contact us
                                <LuArrowRight size={14} />
                            </Link>
                        </div>
                    </aside>
                </section>
            </main>

            <PublicationFooter />
            <Footer />
        </div>
    );
}
