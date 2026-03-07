import { useEffect, useState } from 'react';
import {
  User,
  Building2,
  GraduationCap,
  Stethoscope,
  DollarSign,
  FileText,
  MapPin,
  Navigation,
  Save,
} from 'lucide-react';
import { doctorAPI } from '../../services/api';
import { toast } from '../../utils/toast';

const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;
const POSTAL_CODE_REGEX = /^[A-Za-z0-9][A-Za-z0-9 -]{2,9}$/;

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
    clinicName: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    latitude: '',
    longitude: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingLocation, setSavingLocation] = useState(false);
  const [avatarFileName, setAvatarFileName] = useState('');
  const [error, setError] = useState('');

  const buildLocationPayload = () => {
    const location = {
      clinicName: form.clinicName.trim(),
      addressLine1: form.addressLine1.trim(),
      addressLine2: form.addressLine2.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      country: form.country.trim(),
      postalCode: form.postalCode.trim(),
      latitude: null,
      longitude: null,
    };

    const hasAddressValue =
      location.clinicName ||
      location.addressLine1 ||
      location.addressLine2 ||
      location.city ||
      location.state ||
      location.country ||
      location.postalCode;

    const latitudeInput = form.latitude.trim();
    const longitudeInput = form.longitude.trim();

    if (latitudeInput || longitudeInput) {
      if (!latitudeInput || !longitudeInput) {
        return { error: 'Enter both latitude and longitude' };
      }

      const latitude = Number(latitudeInput);
      const longitude = Number(longitudeInput);

      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        return { error: 'Latitude must be between -90 and 90' };
      }
      if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        return { error: 'Longitude must be between -180 and 180' };
      }

      location.latitude = latitude;
      location.longitude = longitude;
    }

    if (hasAddressValue) {
      if (!location.addressLine1) return { error: 'Address line 1 is required' };
      if (!location.city) return { error: 'City is required' };
      if (!location.state) return { error: 'State is required' };
      if (!location.postalCode) return { error: 'Postal code is required' };
    }

    if (location.postalCode && !POSTAL_CODE_REGEX.test(location.postalCode)) {
      return { error: 'Postal code format is invalid' };
    }

    return { location };
  };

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
      clinicName: doctorData?.location?.clinicName || '',
      addressLine1: doctorData?.location?.addressLine1 || '',
      addressLine2: doctorData?.location?.addressLine2 || '',
      city: doctorData?.location?.city || '',
      state: doctorData?.location?.state || '',
      country: doctorData?.location?.country || 'India',
      postalCode: doctorData?.location?.postalCode || '',
      latitude:
        doctorData?.location?.latitude !== undefined && doctorData?.location?.latitude !== null
          ? String(doctorData.location.latitude)
          : '',
      longitude:
        doctorData?.location?.longitude !== undefined && doctorData?.location?.longitude !== null
          ? String(doctorData.location.longitude)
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

  const updateDoctorData = async (payload, successMessage) => {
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
    toast.success(successMessage);
  };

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

    const { location, error: locationError } = buildLocationPayload();
    if (locationError) {
      toast.error(locationError);
      return;
    }

    setSaving(true);
    try {
      await updateDoctorData(
        {
          avatar: form.avatar.trim(),
          bio: form.bio,
          qualifications,
          consultationFee: fee,
          location,
        },
        'Profile updated successfully'
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLocationUpdate = async () => {
    const { location, error: locationError } = buildLocationPayload();
    if (locationError) {
      toast.error(locationError);
      return;
    }

    setSavingLocation(true);
    try {
      await updateDoctorData({ location }, 'Location updated successfully');
    } catch (err) {
      toast.error(err?.response?.data?.message || err.message || 'Failed to update location');
    } finally {
      setSavingLocation(false);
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
  const mapQuery = [
    form.clinicName,
    form.addressLine1,
    form.addressLine2,
    form.city,
    form.state,
    form.country,
    form.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
  const mapHref =
    form.latitude && form.longitude
      ? `https://www.google.com/maps?q=${encodeURIComponent(`${form.latitude},${form.longitude}`)}`
      : mapQuery
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`
        : '';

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
              <MapPin className="w-5 h-5 text-slate-500" />
              <div>
                <p className="text-sm text-slate-500">Practice Location</p>
                <p className="font-medium text-slate-800">{mapQuery || 'No location saved'}</p>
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
            <div className="mb-4 flex items-center justify-between gap-3">
              <h3 className="font-display font-bold text-lg text-slate-800 flex items-center gap-2">
                <MapPin className="w-5 h-5" />
                Location
              </h3>
              <button
                type="button"
                onClick={handleLocationUpdate}
                disabled={savingLocation || saving || loading}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700 disabled:opacity-60 transition-colors"
              >
                <Save className="w-4 h-4" />
                {savingLocation ? 'Updating...' : 'Update Location'}
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Clinic Name</label>
                  <input
                    type="text"
                    value={form.clinicName}
                    onChange={(e) => setForm((prev) => ({ ...prev, clinicName: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="MediCare Clinic"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Address Line 1</label>
                  <input
                    type="text"
                    value={form.addressLine1}
                    onChange={(e) => setForm((prev) => ({ ...prev, addressLine1: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="Street / Area"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Address Line 2</label>
                  <input
                    type="text"
                    value={form.addressLine2}
                    onChange={(e) => setForm((prev) => ({ ...prev, addressLine2: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="Landmark"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Postal Code</label>
                  <input
                    type="text"
                    value={form.postalCode}
                    onChange={(e) => setForm((prev) => ({ ...prev, postalCode: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="400001"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="Mumbai"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm((prev) => ({ ...prev, state: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="Maharashtra"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={form.country}
                    onChange={(e) => setForm((prev) => ({ ...prev, country: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="India"
                  />
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Latitude (optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={form.latitude}
                    onChange={(e) => setForm((prev) => ({ ...prev, latitude: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="19.0760"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Longitude (optional)</label>
                  <input
                    type="number"
                    step="any"
                    value={form.longitude}
                    onChange={(e) => setForm((prev) => ({ ...prev, longitude: e.target.value }))}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none"
                    placeholder="72.8777"
                  />
                </div>
              </div>

              {mapHref ? (
                <a
                  href={mapHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors text-sm font-medium"
                >
                  <Navigation className="w-4 h-4" />
                  Open in Maps
                </a>
              ) : (
                <p className="text-xs text-slate-500">
                  Add address or coordinates to enable the map link.
                </p>
              )}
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
