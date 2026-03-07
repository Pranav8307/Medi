import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import ScreenLayout from '../components/ScreenLayout';
import { useAuth } from '../context/AuthContext';
import {
  createAppointment,
  deleteAppointment,
  listAppointments,
  updateAppointment,
} from '../services/appointmentService';
import { getUnifiedDoctors } from '../services/doctorService';
import GlassCard from '../components/GlassCard';
import GlowButton from '../components/GlowButton';
import { typography } from '../theme/typography';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { useTheme } from '../context/ThemeContext';
import {
  combineDateAndTime,
  formatDateTimeWithDay,
  getFutureDateOptions,
  isFutureDateTime,
} from '../utils/dateTime';

const consultationTypes = ['Video Call', 'Audio Call', 'In-Person'];
const defaultHalfHourTimeOptions = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '12:00',
  '12:30',
  '13:00',
  '13:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
  '17:30',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '21:00',
];
const futureDateOptions = getFutureDateOptions(30, { includeToday: true });

function normalizeSlotTo24Hour(slot) {
  const raw = String(slot || '').trim();
  if (!raw) return '';

  const hhmm = raw.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (hhmm) {
    const h = String(Number(hhmm[1])).padStart(2, '0');
    return `${h}:${hhmm[2]}`;
  }

  const ampm = raw.match(/^(\d{1,2}):([0-5]\d)\s*(AM|PM)$/i);
  if (!ampm) return '';
  let hours = Number(ampm[1]);
  const minutes = ampm[2];
  const period = ampm[3].toUpperCase();
  if (period === 'AM') {
    if (hours === 12) hours = 0;
  } else if (hours !== 12) {
    hours += 12;
  }
  return `${String(hours).padStart(2, '0')}:${minutes}`;
}

function slotToMinutes(slot24) {
  const [h, m] = String(slot24).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

function SelectField({ label, value, options, placeholder, open, onToggle, onSelect, styles }) {
  return (
    <View style={styles.selectWrap}>
      <Text style={styles.selectLabel}>{label}</Text>
      <TouchableOpacity style={styles.selectBtn} onPress={onToggle} activeOpacity={0.9}>
        <Text style={styles.selectText}>{value || placeholder}</Text>
        <Text style={styles.selectArrow}>{open ? '▲' : '▼'}</Text>
      </TouchableOpacity>

      {open && (
        <View style={styles.optionMenu}>
          <ScrollView nestedScrollEnabled style={{ maxHeight: 168 }}>
            {options.map((option) => (
              <TouchableOpacity
                key={option.optionKey || option.value}
                style={styles.optionItem}
                onPress={() => onSelect(option.value)}
              >
                <Text style={styles.optionText}>{option.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function toIsoDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function AppointmentItem({ item, onReschedule, onCancel, onDelete, styles }) {
  const upcoming = item.status === 'upcoming';
  return (
    <GlassCard style={styles.card}>
      <View style={styles.rowBetween}>
        <Text style={styles.itemTitle}>{item.consultationType} Consultation</Text>
        <Text style={[styles.status, item.status === 'cancelled' ? styles.cancelled : styles.upcoming]}>{item.status}</Text>
      </View>

      <Text style={styles.itemMeta}>Doctor: {item.doctor}</Text>
  <Text style={styles.itemMeta}>Date: {formatDateTimeWithDay(item.datetime)}</Text>
      {!!item.notes && <Text style={styles.itemMeta}>Notes: {item.notes}</Text>}

      <View style={styles.actionsRow}>
        {upcoming && (
          <TouchableOpacity style={styles.outlineBtn} onPress={() => onReschedule(item)}>
            <Text style={styles.outlineText}>Reschedule +1 Day</Text>
          </TouchableOpacity>
        )}
        {upcoming && (
          <TouchableOpacity style={styles.warnBtn} onPress={() => onCancel(item)}>
            <Text style={styles.warnText}>Cancel</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.deleteBtn} onPress={() => onDelete(item.id || item._id)}>
          <Text style={styles.deleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </GlassCard>
  );
}

export default function AppointmentsScreen({ route }) {
  const { token, user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [appointments, setAppointments] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showAllAppointments, setShowAllAppointments] = useState(false);
  const [doctorReloadTick, setDoctorReloadTick] = useState(0);

  const [selectedDoctor, setSelectedDoctor] = useState('');
  const [selectedDate, setSelectedDate] = useState(futureDateOptions[0]?.value || '');
  const [selectedTime, setSelectedTime] = useState(defaultHalfHourTimeOptions[0]);
  const [useManualDoctor, setUseManualDoctor] = useState(false);
  const [useManualDateTime, setUseManualDateTime] = useState(false);
  const [doctor, setDoctor] = useState('');
  const [datetime, setDatetime] = useState('');
  const [consultationType, setConsultationType] = useState('Video Call');
  const [notes, setNotes] = useState('');
  const [openField, setOpenField] = useState(null);

  const selectedDoctorOption = useMemo(
    () => doctorOptions.find((option) => option.value === selectedDoctor) || null,
    [doctorOptions, selectedDoctor]
  );
  const selectedDateOption = useMemo(
    () => futureDateOptions.find((item) => item.value === selectedDate) || null,
    [selectedDate]
  );
  const availableTimeOptions = useMemo(() => {
    const doctorSlots = Array.isArray(selectedDoctorOption?.availableSlots)
      ? selectedDoctorOption.availableSlots
          .map(normalizeSlotTo24Hour)
          .filter(Boolean)
      : [];

    const baseSlots = doctorSlots.length
      ? [...new Set(doctorSlots)].sort((a, b) => slotToMinutes(a) - slotToMinutes(b))
      : defaultHalfHourTimeOptions;

    const selectedDateObj = selectedDateOption?.date ? new Date(selectedDateOption.date) : new Date(selectedDate);
    if (Number.isNaN(selectedDateObj.getTime())) {
      return baseSlots;
    }

    const now = new Date();
    const isToday =
      selectedDateObj.getFullYear() === now.getFullYear() &&
      selectedDateObj.getMonth() === now.getMonth() &&
      selectedDateObj.getDate() === now.getDate();

    if (!isToday) return baseSlots;

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return baseSlots.filter((slot) => slotToMinutes(slot) > nowMinutes);
  }, [selectedDate, selectedDateOption, selectedDoctorOption]);

  const stats = useMemo(() => {
    const upcomingCount = appointments.filter((item) => item.status === 'upcoming').length;
    const cancelledCount = appointments.filter((item) => item.status === 'cancelled').length;
    return {
      total: appointments.length,
      upcoming: upcomingCount,
      cancelled: cancelledCount,
    };
  }, [appointments]);

  useEffect(() => {
    async function loadDoctors() {
      try {
        const doctors = await getUnifiedDoctors(token);
        const options = (doctors || []).map((item, index) => {
          const rawPortalId = String(item?._id || item?.id || '');
          const isObjectId = /^[a-f\d]{24}$/i.test(rawPortalId);
          const fallbackValue = rawPortalId || String(item?.id || item?.name || `doctor-${index}`);

          return {
            label: item?.specialty ? `${item.name} • ${item.specialty}` : item.name,
            value: fallbackValue,
            optionKey: `${fallbackValue}-${index}`,
            name: item?.name || 'Doctor',
            doctorPortalDoctorId: isObjectId ? rawPortalId : '',
            consultationFee: Number(item?.price ?? item?.consultationFee ?? 0),
            availableSlots: Array.isArray(item?.availableSlots) ? item.availableSlots : [],
            workingDays: Array.isArray(item?.workingDays) ? item.workingDays : [],
          };
        });
        setDoctorOptions(options);
        if (!selectedDoctor && options[0]?.value) {
          setSelectedDoctor(options[0].value);
        }
      } catch (error) {
        setDoctorOptions([]);
      }
    }

    loadDoctors();
  }, [token, doctorReloadTick]);

  useEffect(() => {
    const params = route?.params || {};
    if (params.prefillDoctorId) {
      setSelectedDoctor(String(params.prefillDoctorId));
      if (params.prefillDoctor) {
        setDoctor(params.prefillDoctor);
      }
      setUseManualDoctor(false);
    } else if (params.prefillDoctor) {
      const optionByName = doctorOptions.find((item) => item.name === params.prefillDoctor);
      if (optionByName?.value) {
        setSelectedDoctor(optionByName.value);
        setUseManualDoctor(false);
      } else {
        setDoctor(params.prefillDoctor);
        setUseManualDoctor(true);
      }
    }
    if (params.prefillDate) {
      setSelectedDate(params.prefillDate);
      setUseManualDateTime(false);
    }
    if (params.prefillTime) {
      setSelectedTime(params.prefillTime);
      setUseManualDateTime(false);
    }
  }, [route?.params, doctorOptions]);

  const loadAppointments = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const data = await listAppointments(token);
      setAppointments(data || []);
    } catch (error) {
      Alert.alert('Failed', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      setDoctorReloadTick((value) => value + 1);
      loadAppointments();
    }, [loadAppointments])
  );

  useEffect(() => {
    if (!availableTimeOptions.length) {
      if (selectedTime) setSelectedTime('');
      return;
    }

    if (!availableTimeOptions.includes(selectedTime)) {
      setSelectedTime(availableTimeOptions[0]);
    }
  }, [availableTimeOptions, selectedTime]);

  const handleCreate = async () => {
    try {
      const selectedDoctorValue = useManualDoctor
        ? doctor.trim()
        : selectedDoctorOption?.name || '';
      if (!selectedDoctorValue) {
        Alert.alert('Missing fields', 'Please select or type a doctor name.');
        return;
      }

      const selectedDoctorPortalId = useManualDoctor
        ? ''
        : selectedDoctorOption?.doctorPortalDoctorId || '';
      const selectedConsultationFee = useManualDoctor
        ? null
        : Number(selectedDoctorOption?.consultationFee || 0);

      let iso = null;
      if (useManualDateTime) {
        iso = toIsoDateTime(datetime);
      } else {
        const combined = combineDateAndTime(selectedDate, selectedTime);
        iso = combined?.toISOString() || null;
      }

      if (!iso) {
        Alert.alert('Invalid datetime', 'Please choose a valid date and time.');
        return;
      }

      if (!useManualDateTime && !selectedTime) {
        Alert.alert('No slots available', 'No valid time slots remain for the selected date.');
        return;
      }

      if (!isFutureDateTime(iso)) {
        Alert.alert('Future date required', 'Please choose a date and time in the future.');
        return;
      }

      const payload = {
        patientName: user?.name || 'Patient',
        doctor: selectedDoctorValue,
        doctorPortalDoctorId: selectedDoctorPortalId || undefined,
        datetime: iso,
        timeSlot: useManualDateTime ? undefined : selectedTime,
        consultationType,
        notes,
        consultationFee: Number.isFinite(selectedConsultationFee) ? selectedConsultationFee : undefined,
        patientEmail: user?.email,
        patientPhone: user?.phone,
      };

      await createAppointment(token, payload);
      setDoctor('');
      setDatetime('');
        setSelectedDoctor(doctorOptions[0]?.value || '');
        setSelectedDate(futureDateOptions[0]?.value || '');
        setSelectedTime(defaultHalfHourTimeOptions[0]);
      setConsultationType('Video Call');
      setNotes('');
      await loadAppointments();
    } catch (error) {
      Alert.alert('Failed to create', error.message);
    }
  };

  const handleReschedule = async (item) => {
    try {
      const nextDate = new Date(item.datetime);
      nextDate.setDate(nextDate.getDate() + 1);
      await updateAppointment(token, item.id || item._id, {
        datetime: nextDate.toISOString(),
      });
      await loadAppointments();
    } catch (error) {
      Alert.alert('Reschedule failed', error.message);
    }
  };

  const handleCancel = async (item) => {
    try {
      await updateAppointment(token, item.id || item._id, {
        status: 'cancelled',
        cancellationReason: 'Cancelled by patient from mobile app',
      });
      await loadAppointments();
    } catch (error) {
      Alert.alert('Cancel failed', error.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteAppointment(token, id);
      await loadAppointments();
    } catch (error) {
      Alert.alert('Delete failed', error.message);
    }
  };

  return (
    <ScreenLayout title="Appointments" subtitle="Book, manage, reschedule and cancel consultations" scroll={false}>
      <ScrollView
        style={styles.mainScroll}
        contentContainerStyle={styles.mainScrollContent}
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAppointments(true)}
            tintColor={colors.primary}
          />
        }
      >
      <StaggerFadeIn index={0}>
      <View style={styles.statsRow}>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Total</Text><Text style={styles.statValue}>{stats.total}</Text></GlassCard>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Upcoming</Text><Text style={[styles.statValue, { color: colors.success }]}>{stats.upcoming}</Text></GlassCard>
        <GlassCard style={styles.statCard}><Text style={styles.statLabel}>Cancelled</Text><Text style={[styles.statValue, { color: colors.warning }]}>{stats.cancelled}</Text></GlassCard>
      </View>
      </StaggerFadeIn>

      {!showAllAppointments && (
      <StaggerFadeIn index={2}>
      <GlassCard style={styles.form}>
        <Text style={styles.formTitle}>Book New Appointment</Text>

        <SelectField
          label="Doctor"
          value={selectedDoctorOption?.label || ''}
          options={doctorOptions}
          placeholder="Select doctor"
          open={openField === 'doctor'}
          onToggle={() => setOpenField(openField === 'doctor' ? null : 'doctor')}
          onSelect={(value) => {
            setSelectedDoctor(value);
            setOpenField(null);
          }}
          styles={styles}
        />

        <TouchableOpacity onPress={() => setUseManualDoctor((prev) => !prev)} style={styles.toggleRow}>
          <Text style={styles.toggleText}>{useManualDoctor ? 'Use selected doctor instead' : 'Type doctor name manually'}</Text>
        </TouchableOpacity>

        {useManualDoctor && (
          <TextInput
            style={styles.input}
            placeholder="Doctor name"
            placeholderTextColor={colors.subtext}
            value={doctor}
            onChangeText={setDoctor}
          />
        )}

        <SelectField
          label="Date"
          value={selectedDateOption?.label}
          options={futureDateOptions}
          placeholder="Select date"
          open={openField === 'date'}
          onToggle={() => setOpenField(openField === 'date' ? null : 'date')}
          onSelect={(value) => {
            setSelectedDate(value);
            setOpenField(null);
          }}
          styles={styles}
        />

        <SelectField
          label="Time"
          value={selectedTime}
          options={availableTimeOptions.map((item) => ({ label: item, value: item }))}
          placeholder="Select time"
          open={openField === 'time'}
          onToggle={() => setOpenField(openField === 'time' ? null : 'time')}
          onSelect={(value) => {
            setSelectedTime(value);
            setOpenField(null);
          }}
          styles={styles}
        />
        {!useManualDateTime && availableTimeOptions.length === 0 && (
          <Text style={styles.timeHint}>No remaining time slots for this date. Choose another date.</Text>
        )}

        <TouchableOpacity onPress={() => setUseManualDateTime((prev) => !prev)} style={styles.toggleRow}>
          <Text style={styles.toggleText}>{useManualDateTime ? 'Use date/time selectors instead' : 'Type date-time manually (optional)'}</Text>
        </TouchableOpacity>

        {useManualDateTime && (
          <TextInput
            style={styles.input}
            placeholder="Datetime (YYYY-MM-DDTHH:mm)"
            placeholderTextColor={colors.subtext}
            value={datetime}
            onChangeText={setDatetime}
          />
        )}

        <View style={styles.typeRow}>
          {consultationTypes.map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.typePill, consultationType === type && styles.typePillActive]}
              onPress={() => setConsultationType(type)}
            >
              <Text style={[styles.typeText, consultationType === type && styles.typeTextActive]}>{type}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TextInput
          style={[styles.input, styles.notesInput]}
          placeholder="Symptoms / notes"
          placeholderTextColor={colors.subtext}
          multiline
          value={notes}
          onChangeText={setNotes}
        />

        <GlowButton title="Book Appointment" onPress={handleCreate} />
      </GlassCard>
      </StaggerFadeIn>
      )}

      <View style={styles.appointmentsHeaderRow}>
        <Text style={styles.appointmentsHeaderTitle}>Your Appointments</Text>
        <TouchableOpacity onPress={() => setShowAllAppointments((prev) => !prev)}>
          <Text style={styles.appointmentsHeaderAction}>
            {showAllAppointments ? '< Back to booking' : 'View all >'}
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.listContainer}>
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <View style={styles.listContent}>
          {appointments.length === 0 ? (
            <Text style={styles.empty}>No appointments yet.</Text>
          ) : (
            appointments.map((item, index) => (
            <StaggerFadeIn key={String(item.id || item._id)} index={index + 2}>
              <AppointmentItem
                item={item}
                onReschedule={handleReschedule}
                onCancel={handleCancel}
                onDelete={handleDelete}
                styles={styles}
              />
            </StaggerFadeIn>
            ))
          )}
        </View>
      )}
      </ScrollView>
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  appointmentsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  appointmentsHeaderTitle: {
    color: colors.text,
    ...typography.button,
  },
  appointmentsHeaderAction: {
    color: colors.primaryLight,
    ...typography.caption,
    fontWeight: '700',
  },
  form: {
    padding: 12,
    marginBottom: 12,
  },
  selectWrap: {
    marginBottom: 10,
  },
  selectLabel: {
    color: colors.subtext,
    marginBottom: 6,
    ...typography.caption,
  },
  selectBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  selectText: {
    color: colors.text,
    flex: 1,
  },
  selectArrow: {
    color: colors.subtext,
    fontSize: 10,
  },
  optionMenu: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  optionItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  optionText: {
    color: colors.text,
    ...typography.caption,
  },
  toggleRow: {
    marginBottom: 10,
  },
  toggleText: {
    color: colors.primaryLight,
    ...typography.caption,
  },
  timeHint: {
    color: colors.warning,
    marginBottom: 10,
    ...typography.caption,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    padding: 10,
  },
  statLabel: {
    color: colors.subtext,
    textTransform: 'uppercase',
    ...typography.caption,
  },
  statValue: {
    marginTop: 5,
    color: colors.primaryLight,
    ...typography.h3,
  },
  formTitle: {
    marginBottom: 10,
    color: colors.text,
    ...typography.button,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: colors.surfaceAlt,
    color: colors.text,
  },
  notesInput: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  typePill: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.surfaceAlt,
  },
  typePillActive: {
    backgroundColor: colors.chip,
    borderColor: colors.primary,
  },
  typeText: {
    color: colors.subtext,
    ...typography.caption,
  },
  typeTextActive: {
    color: colors.primaryLight,
    ...typography.button,
  },
  card: {
    padding: 12,
    marginBottom: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemTitle: {
    color: colors.text,
    ...typography.h3,
  },
  status: {
    textTransform: 'capitalize',
    ...typography.caption,
    fontWeight: '700',
  },
  upcoming: {
    color: colors.success,
  },
  cancelled: {
    color: colors.warning,
  },
  itemMeta: {
    color: colors.subtext,
    marginBottom: 4,
    ...typography.caption,
  },
  actionsRow: {
    marginTop: 8,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  outlineText: {
    color: colors.primaryLight,
    ...typography.button,
  },
  warnBtn: {
    borderWidth: 1,
    borderColor: colors.warning,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  warnText: {
    color: colors.warning,
    ...typography.button,
  },
  deleteBtn: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  deleteText: {
    color: colors.danger,
    ...typography.button,
  },
  empty: {
    textAlign: 'center',
    color: colors.subtext,
    marginTop: 20,
  },
  listContainer: {
    minHeight: 120,
  },
  mainScroll: {
    flex: 1,
  },
  mainScrollContent: {
    paddingBottom: 20,
  },
  listContent: {
    paddingBottom: 8,
  },
});
