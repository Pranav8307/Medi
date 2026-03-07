import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import ScreenLayout from '../components/ScreenLayout';
import { typography } from '../theme/typography';
import TiltCard from '../components/TiltCard';
import StaggerFadeIn from '../components/StaggerFadeIn';
import GlowButton from '../components/GlowButton';
import { useTheme } from '../context/ThemeContext';
import { getFutureDateOptions } from '../utils/dateTime';
import { listDoctorReviews, submitDoctorReview } from '../services/doctorService';
import { useAuth } from '../context/AuthContext';

const timeSlots = ['09:00', '11:00', '14:00', '16:30', '18:00'];

export default function DoctorDetailsScreen({ route, navigation }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const doctor = route?.params?.doctor;
  const portalDoctorId = String(doctor?._id || doctor?.id || '');
  const supportsReviews = /^[a-f\d]{24}$/i.test(portalDoctorId);
  const upcomingDates = useMemo(() => getFutureDateOptions(7), []);
  const [selectedDate, setSelectedDate] = useState(upcomingDates[0]?.value);
  const [selectedTime, setSelectedTime] = useState(timeSlots[0]);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadReviews() {
      if (!supportsReviews) return;

      try {
        setReviewsLoading(true);
        const result = await listDoctorReviews(portalDoctorId, { page: 1, limit: 5 });
        if (mounted) {
          setReviews(result.reviews || []);
        }
      } catch (error) {
        if (mounted) {
          setReviews([]);
        }
      } finally {
        if (mounted) {
          setReviewsLoading(false);
        }
      }
    }

    loadReviews();

    return () => {
      mounted = false;
    };
  }, [portalDoctorId, supportsReviews]);

  const stats = useMemo(
    () => [
      { label: 'Patients', value: `${doctor?.patients || 0}+`, icon: 'people-outline' },
      { label: 'Experience', value: `${doctor?.experienceYears || 0} Yr+`, icon: 'ribbon-outline' },
      { label: 'Rating', value: `${doctor?.rating || 0}`, icon: 'star-outline' },
    ],
    [doctor]
  );

  if (!doctor) {
    return (
      <ScreenLayout title="Doctor Details" subtitle="Doctor not found">
        <Text style={styles.errorText}>No doctor data available.</Text>
      </ScreenLayout>
    );
  }

  const handleSubmitReview = async () => {
    if (!supportsReviews) {
      Alert.alert('Unavailable', 'Reviews are available only for registered portal doctors.');
      return;
    }

    if (reviewRating < 1 || reviewRating > 5) {
      Alert.alert('Rating required', 'Please select a rating from 1 to 5 stars.');
      return;
    }

    const trimmedComment = reviewComment.trim();
    if (!trimmedComment) {
      Alert.alert('Comment required', 'Please write your review before submitting.');
      return;
    }

    try {
      setSubmittingReview(true);
      await submitDoctorReview(portalDoctorId, {
        patientName: user?.name || 'Patient',
        patientEmail: user?.email || '',
        rating: reviewRating,
        comment: trimmedComment,
      });

      setReviewComment('');
      setReviewRating(0);

      const updated = await listDoctorReviews(portalDoctorId, { page: 1, limit: 5 });
      setReviews(updated.reviews || []);
      Alert.alert('Thank you', 'Your review has been submitted.');
    } catch (error) {
      Alert.alert('Review failed', error.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <ScreenLayout
      title="Doctor Details"
      subtitle="Book by schedule and specialty"
      right={
        <TouchableOpacity style={styles.headerIconBtn}>
          <Ionicons name="notifications-outline" size={18} color={colors.text} />
        </TouchableOpacity>
      }
    >
      <ScrollView contentContainerStyle={{ paddingBottom: 22 }}>
        <StaggerFadeIn index={0}>
          <TiltCard style={styles.heroCard}>
            <Image source={{ uri: doctor.image }} style={styles.heroImage} />
          </TiltCard>
        </StaggerFadeIn>

        <StaggerFadeIn index={1}>
          <View style={styles.identityCard}>
            <Text style={styles.name}>{doctor.name}</Text>
            <Text style={styles.specialty}>{doctor.specialty}</Text>
            <View style={styles.quickActions}>
              <TouchableOpacity style={styles.circleBtn}>
                <Ionicons name="mail-outline" size={15} color={colors.primaryLight} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.circleBtn}>
                <Ionicons name="call-outline" size={15} color={colors.primaryLight} />
              </TouchableOpacity>
            </View>

            <View style={styles.statsRow}>
              {stats.map((item) => (
                <View key={item.label} style={styles.statPill}>
                  <Ionicons name={item.icon} size={14} color={colors.subtext} />
                  <Text style={styles.statValue}>{item.value}</Text>
                  <Text style={styles.statLabel}>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </StaggerFadeIn>

        <StaggerFadeIn index={2}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>About</Text>
            <Text style={styles.blockText}>{doctor.about}</Text>
          </View>
        </StaggerFadeIn>

        <StaggerFadeIn index={3}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Available Dates</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.daysRow}>
              {upcomingDates.map((day) => (
                <TouchableOpacity
                  key={day.value}
                  style={[styles.dayChip, selectedDate === day.value && styles.dayChipActive]}
                  onPress={() => setSelectedDate(day.value)}
                >
                  <Text style={[styles.dayText, selectedDate === day.value && styles.dayTextActive]}>{day.date.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
                  <Text style={[styles.dayDate, selectedDate === day.value && styles.dayTextActive]}>{String(day.date.getDate()).padStart(2, '0')}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.timeTitle}>Time Slots</Text>
            <View style={styles.timeRow}>
              {timeSlots.map((slot) => (
                <TouchableOpacity
                  key={slot}
                  style={[styles.timeChip, selectedTime === slot && styles.timeChipActive]}
                  onPress={() => setSelectedTime(slot)}
                >
                  <Text style={[styles.timeText, selectedTime === slot && styles.timeTextActive]}>{slot}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </StaggerFadeIn>

        <StaggerFadeIn index={4}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Patient Reviews</Text>
            {!supportsReviews && (
              <Text style={styles.blockText}>Reviews are available after this doctor is synced from the portal.</Text>
            )}

            {supportsReviews && reviewsLoading && (
              <ActivityIndicator size="small" color={colors.primary} style={{ marginVertical: 8 }} />
            )}

            {supportsReviews && !reviewsLoading && reviews.length === 0 && (
              <Text style={styles.blockText}>No reviews yet. Be the first to share feedback.</Text>
            )}

            {supportsReviews && !reviewsLoading && reviews.length > 0 && (
              <View style={styles.reviewsList}>
                {reviews.map((item) => (
                  <View key={item._id || `${item.patientName}-${item.createdAt}`} style={styles.reviewCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.reviewAuthor}>{item.patientName || 'Patient'}</Text>
                      <Text style={styles.reviewRating}>{`${Number(item.rating || 0)}/5`}</Text>
                    </View>
                    <Text style={styles.reviewComment}>{item.comment}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </StaggerFadeIn>

        <StaggerFadeIn index={5}>
          <View style={styles.block}>
            <Text style={styles.blockTitle}>Write a Review</Text>
            {!supportsReviews ? (
              <Text style={styles.blockText}>Review submission is unavailable for this doctor profile.</Text>
            ) : (
              <>
                <View style={styles.starRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity key={star} onPress={() => setReviewRating(star)}>
                      <Ionicons
                        name={star <= reviewRating ? 'star' : 'star-outline'}
                        size={20}
                        color={colors.warning}
                        style={styles.starIcon}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={[styles.input, styles.reviewInput]}
                  placeholder="Share your experience with this doctor"
                  placeholderTextColor={colors.subtext}
                  multiline
                  value={reviewComment}
                  onChangeText={setReviewComment}
                />
                <GlowButton
                  title={submittingReview ? 'Submitting...' : 'Submit Review'}
                  onPress={handleSubmitReview}
                />
              </>
            )}
          </View>
        </StaggerFadeIn>

        <StaggerFadeIn index={6}>
          <GlowButton
            title="Book Appointment"
            onPress={() => {
              Alert.alert('Appointment ready', `Booking started with ${doctor.name}.`);
              navigation.navigate('Main', {
                screen: 'Appointments',
                params: {
                  prefillDoctor: doctor.name,
                  prefillDoctorId: doctor._id || doctor.id,
                  prefillDate: selectedDate,
                  prefillTime: selectedTime,
                },
              });
            }}
          />
        </StaggerFadeIn>
      </ScrollView>
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  errorText: {
    color: colors.subtext,
    ...typography.body,
  },
  heroCard: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceStrong,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 14,
  },
  heroImage: {
    width: '100%',
    height: 220,
  },
  identityCard: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
  },
  name: {
    color: colors.text,
    ...typography.h2,
  },
  specialty: {
    marginTop: 2,
    color: colors.subtext,
    ...typography.caption,
  },
  quickActions: {
    position: 'absolute',
    right: 12,
    top: 12,
    flexDirection: 'row',
    gap: 8,
  },
  circleBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(147,197,253,0.35)',
    backgroundColor: 'rgba(37,99,235,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    marginTop: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  statPill: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  statValue: {
    marginTop: 4,
    color: colors.text,
    ...typography.button,
  },
  statLabel: {
    color: colors.subtext,
    ...typography.caption,
  },
  block: {
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 12,
  },
  blockTitle: {
    color: colors.text,
    ...typography.h3,
    marginBottom: 8,
  },
  blockText: {
    color: colors.subtext,
    ...typography.body,
  },
  reviewsList: {
    gap: 8,
  },
  reviewCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
    backgroundColor: colors.surfaceAlt,
  },
  reviewAuthor: {
    color: colors.text,
    ...typography.button,
  },
  reviewRating: {
    color: colors.warning,
    ...typography.caption,
  },
  reviewComment: {
    marginTop: 4,
    color: colors.subtext,
    ...typography.caption,
  },
  starRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 8,
  },
  starIcon: {
    marginRight: 2,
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
  reviewInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  daysRow: {
    gap: 8,
    paddingRight: 12,
  },
  dayChip: {
    width: 52,
    height: 58,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  dayChipActive: {
    borderColor: 'rgba(96,165,250,0.55)',
    backgroundColor: 'rgba(37,99,235,0.28)',
  },
  dayText: {
    color: colors.subtext,
    ...typography.caption,
  },
  dayDate: {
    color: colors.text,
    ...typography.button,
  },
  dayTextActive: {
    color: colors.primaryLight,
  },
  timeTitle: {
    marginTop: 10,
    color: colors.subtext,
    ...typography.caption,
  },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  timeChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: 12,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  timeChipActive: {
    borderColor: 'rgba(96,165,250,0.55)',
    backgroundColor: 'rgba(37,99,235,0.28)',
  },
  timeText: {
    color: colors.subtext,
    ...typography.caption,
  },
  timeTextActive: {
    color: colors.primaryLight,
    ...typography.button,
  },
});
