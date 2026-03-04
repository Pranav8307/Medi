import { useEffect, useState } from 'react';
import {
  User,
  Building2,
  GraduationCap,
  Stethoscope,
  DollarSign,
  FileText,
  Save,
} from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from '../../utils/toast';

const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image'));
    reader.readAsDataURL(file);
  });

export default function DoctorProfile() {
  const [doctor, setDoctor] = useState(null);
  const [form, setForm] = useState({
    avatar: '',
    bio: '',
    qualificationsText: '',
    consultationFee: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [avatarFileName, setAvatarFileName] = useState('');
  const [error, setError] = useState('');

  const setFormFromDoctor = (doctorData) => {
    setForm({
      avatar: doctorData?.userId?.avatar || '',
      bio: doctorData?.bio || '',
      qualificationsText: Array.isArray(doctorData?.qualifications)
        ? doctorData.qualifications.join(', ')
        : '',
      consultationFee:
        doctorData?.consultationFee !== undefined && doctorData?.consultationFee !== null
          ? String(doctorData.consultationFee)
          : '',
    });
  };

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await doctorAPI.getDoctorProfile();
        if (!isMounted) return;
        setDoctor(res.data);
        setFormFromDoctor(res.data);
      } catch (err) {
        if (!isMounted) return;
        const msg =
          err?.response?.data?.message ||
          err.message ||
          'Failed to load doctor profile';
        setError(msg);
        toast.error(msg);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSave = async () => {
    const qualifications = form.qualificationsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (!qualifications.length) {
      toast.error('Please provide at least one qualification');
      return;
    }

    const fee = Number(form.consultationFee);
    if (!Number.isFinite(fee) || fee < 0) {
      toast.error('Consultation fee must be a valid non-negative number');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        avatar: form.avatar.trim(),
        bio: form.bio,
        qualifications,
        consultationFee: fee,
      };

      const res = await doctorAPI.updateDoctorProfile(payload);
      const updatedDoctor = res.data;

      setDoctor(updatedDoctor);
      setFormFromDoctor(updatedDoctor);

      const storedUser = (() => {
        try {
          return JSON.parse(localStorage.getItem('user') || 'null') || {};
        } catch {
          return {};
        }
      })();

      const nextUser = {
        ...storedUser,
        name: updatedDoctor?.userId?.name || storedUser.name,
        email: updatedDoctor?.userId?.email || storedUser.email,
        avatar: updatedDoctor?.userId?.avatar || null,
      };

      localStorage.setItem('user', JSON.stringify(nextUser));
      window.dispatchEvent(new Event('user-updated'));

      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Profile photo must be an image file');
      return;
    }

    if (file.size > MAX_PROFILE_PHOTO_BYTES) {
      toast.error('Profile photo must be 2 MB or smaller');
      return;
    }

    try {
      const dataUrl = await fileToDataUrl(file);
      setForm((prev) => ({ ...prev, avatar: dataUrl }));
      setAvatarFileName(file.name);
    } catch (err) {
      toast.error(err.message || 'Unable to process selected image');
    }
  };

  if (loading && !doctor) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Loading profile…</p>
        </div>
      </div>
    );
  }

  if (error && !doctor) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="text-center max-w-md">
          <p className="text-sm font-semibold text-red-600 mb-2">
            Unable to load profile
          </p>
          <p className="text-xs text-slate-500 mb-4">{error}</p>
        </div>
      </div>
    );
  }

  const user = doctor?.userId || {};
  const avatarPreview = form.avatar || user.avatar;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display font-bold text-2xl text-slate-800">Profile</h2>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
          <div className="flex items-center gap-6 mb-8">
            <div className="w-24 h-24 rounded-2xl bg-primary-100 overflow-hidden flex items-center justify-center">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={user.name || 'Doctor'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-12 h-12 text-primary-600" />
              )}
            </div>
            <div>
              <h3 className="font-display font-bold text-xl text-slate-800">
                {user.name || 'Doctor'}
              </h3>
              <p className="text-primary-600 font-medium">
                {doctor?.specialization || 'Specialization'}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {user.email || '—'}
              </p>
              <p className="text-xs text-slate-500 mt-1">Visible in admin portal and patient app doctor listing</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50">
              <GraduationCap className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-sm text-slate-500">Qualification</p>
                <p className="font-medium text-slate-800">
                  {form.qualificationsText || '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50">
              <Stethoscope className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-sm text-slate-500">Experience</p>
                <p className="font-medium text-slate-800">
                  {doctor?.experience ?? 0} years
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50">
              <Building2 className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-sm text-slate-500">Clinic/Hospital</p>
                <p className="font-medium text-slate-800">
                  {form.bio || '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50">
              <DollarSign className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-sm text-slate-500">Consultation Fees</p>
                <p className="font-medium text-slate-800">
                  ₹{form.consultationFee || 0}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
            <h3 className="font-display font-bold text-lg text-slate-800 mb-4">Edit Profile</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Profile Photo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarFileChange}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none bg-white"
                />
                <p className="mt-1 text-xs text-slate-500">
                  {avatarFileName
                    ? `Selected: ${avatarFileName}`
                    : 'Choose image from your device (max 2 MB).'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Clinic / Bio</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none resize-none"
                  placeholder="Hospital or clinic details"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Qualifications (comma separated)</label>
                <input
                  type="text"
                  value={form.qualificationsText}
                  onChange={(e) => setForm((prev) => ({ ...prev, qualificationsText: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                  placeholder="MBBS, MD"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Consultation Fee (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.consultationFee}
                  onChange={(e) => setForm((prev) => ({ ...prev, consultationFee: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-card border border-slate-100">
            <h3 className="font-display font-bold text-lg text-slate-800 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Documents
            </h3>
            <p className="text-sm text-slate-500">Document metadata shown during verification:</p>
            <div className="mt-3 space-y-2 text-sm text-slate-700">
              <p><span className="text-slate-500">Degree Certificate:</span> {doctor?.documents?.degreeCertName || '—'}</p>
              <p><span className="text-slate-500">Medical License:</span> {doctor?.documents?.medicalLicenseName || '—'}</p>
              <p><span className="text-slate-500">ID Proof:</span> {doctor?.documents?.idProofName || '—'}</p>
              <p><span className="text-slate-500">Profile Photo:</span> {doctor?.documents?.profilePhotoName || '—'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
