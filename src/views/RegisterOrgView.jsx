import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Building2, User, Mail, Phone, MapPin, FileText, Lock, ArrowRight, CheckCircle2, ArrowLeft, Upload } from 'lucide-react';

export default function RegisterOrgView() {
  const { registerOrganization, navigateTo } = useApp();
  const [form, setForm] = useState({
    orgName: '',
    orgType: 'college',
    institutionName: '',
    description: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    password: '',
    logo: ''
  });

  const handleLogoFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const scale = img.width > 512 ? 512 / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.84);
        setForm((prev) => ({ ...prev, logo: compressed }));
      };
      img.onerror = () => setForm((prev) => ({ ...prev, logo: reader.result }));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.orgName || !form.email || !form.contactPerson) return;
    registerOrganization(form);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6 animate-fade-in">
      <button
        onClick={() => navigateTo('home')}
        className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 hover:text-[#7C2B3F] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </button>

      <div className="bg-white rounded-3xl border border-stone-200/80 shadow-xl p-6 sm:p-10 space-y-8">
        <div className="text-center max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[#7C2B3F] text-white flex items-center justify-center mx-auto mb-3 shadow-md shadow-[#7C2B3F]/20">
            <Building2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 font-serif">
            Register Your Organization
          </h1>
          <p className="text-stone-500 text-xs mt-1.5 leading-relaxed">
            Colleges, student chapters, and clubs can apply to host events on Eventra. Applications are reviewed and approved by the Super Admin.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Organization Name *</label>
              <input
                type="text"
                required
                value={form.orgName}
                onChange={(e) => setForm({ ...form, orgName: e.target.value })}
                placeholder="e.g. IEEE Student Branch"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Organization Type *</label>
              <select
                value={form.orgType}
                onChange={(e) => setForm({ ...form, orgType: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
              >
                <option value="college">College / University Council</option>
                <option value="student_association">Student Association</option>
                <option value="club">Technical / Cultural Club</option>
                <option value="independent">Independent Organization</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">College / Institution Name *</label>
            <input
              type="text"
              required
              value={form.institutionName}
              onChange={(e) => setForm({ ...form, institutionName: e.target.value })}
              placeholder="e.g. National Institute of Technology"
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
            />
          </div>

          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
            <label className="block text-xs font-semibold text-stone-700">University / College Logo (Optional)</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white border border-stone-200 flex items-center justify-center overflow-hidden shrink-0">
                {form.logo ? (
                  <img src={form.logo} alt="Logo Preview" className="w-full h-full object-contain p-1" />
                ) : (
                  <Building2 className="w-6 h-6 text-stone-300" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#7C2B3F] text-white text-xs font-bold cursor-pointer hover:bg-[#662233]">
                  <Upload className="w-3.5 h-3.5" /> Upload Logo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoFile(e.target.files?.[0])} />
                </label>
                <input
                  type="text"
                  value={form.logo}
                  onChange={(e) => setForm({ ...form, logo: e.target.value })}
                  placeholder="Or paste logo image URL"
                  className="w-full px-3 py-1.5 rounded-xl bg-white border border-stone-200 text-xs"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Organization Description *</label>
            <textarea
              rows="3"
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your mission, technical focus, or annual festivals..."
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
            ></textarea>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Contact Person *</label>
              <input
                type="text"
                required
                value={form.contactPerson}
                onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                placeholder="e.g. Dr. Priya Menon"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Official Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="lead@college.edu"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Phone Number *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">Admin Password *</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">Campus Address *</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Student Activity Center, Block B"
              className="w-full px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 text-sm focus:outline-none focus:border-[#7C2B3F] focus:bg-white"
            />
          </div>

          <div className="p-4 rounded-2xl bg-[#F7EBEF] border border-[#7C2B3F]/20 text-xs text-[#5B1C2E] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#7C2B3F] shrink-0 mt-0.5" />
            <span>
              Your organization workspace will start in <strong>Pending</strong> status until approved by the Super Admin. Once approved, you can publish events, add coordinators, and issue certificates.
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-2xl bg-[#7C2B3F] hover:bg-[#5B1C2E] text-white font-bold text-sm shadow-lg shadow-[#7C2B3F]/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>Submit Organization Application</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
