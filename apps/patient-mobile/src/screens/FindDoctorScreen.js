import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import ScreenLayout from '../components/ScreenLayout';
import { getSpecialties, getUnifiedDoctors } from '../services/doctorService';
import StaggerFadeIn from '../components/StaggerFadeIn';
import { typography } from '../theme/typography';
import Ionicons from '@expo/vector-icons/Ionicons';
import TiltCard from '../components/TiltCard';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export default function FindDoctorScreen({ navigation }) {
  const { user, token } = useAuth();
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [query, setQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All Locations');
  const [specialties, setSpecialties] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selectedSpecialty, setSelectedSpecialty] = useState('All');

  useEffect(() => {
    getSpecialties().then(setSpecialties);
    getUnifiedDoctors(token).then(setDoctors);
  }, [token]);

  const filteredDoctors = useMemo(() => {
    const term = query.trim().toLowerCase();
    return doctors.filter((item) => {
      const specialtyMatch = selectedSpecialty === 'All' || item.specialtyType === selectedSpecialty;
      const locationMatch =
        !selectedLocation ||
        selectedLocation === 'All Locations' ||
        item.location === selectedLocation ||
        item.location === 'Available Online';
      const textMatch =
        !term ||
        item.name.toLowerCase().includes(term) ||
        item.specialty.toLowerCase().includes(term) ||
        item.specialtyType.toLowerCase().includes(term);
      return specialtyMatch && locationMatch && textMatch;
    });
  }, [doctors, selectedLocation, selectedSpecialty, query]);

  const featured = filteredDoctors.slice(0, 4);

  return (
    <ScreenLayout
      title="Doctor Discovery"
      subtitle="Find specialists with modern telecare support"
      right={
        <TouchableOpacity style={styles.notificationBtn}>
          <Ionicons name="notifications-outline" size={18} color={colors.text} />
        </TouchableOpacity>
      }
    >
      <StaggerFadeIn index={0}>
      <View style={styles.welcomeRow}>
        <View style={styles.avatarWrap}>
          <Ionicons name="person" size={16} color={colors.text} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.welcomeName}>{user?.name || 'Patient'} 👋</Text>
          <Text style={styles.welcomeSub}>Good evening</Text>
        </View>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={1}>
      <View style={styles.searchBox}>
        <View style={styles.locationChip}>
          <Ionicons name="location-outline" size={14} color={colors.text} />
          <Text style={styles.locationText}>{selectedLocation}</Text>
        </View>
        <View style={styles.searchInputWrap}>
          <Ionicons name="search-outline" size={16} color={colors.subtext} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search doctor or specialty"
            placeholderTextColor={colors.subtext}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      </View>
      </StaggerFadeIn>

      <StaggerFadeIn index={2}>
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Doctor Specialty</Text>
        <Text style={styles.sectionLink}>See All</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
        {specialties.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.specialtyChip, selectedSpecialty === item.name && styles.specialtyChipActive]}
            onPress={() => setSelectedSpecialty(item.name)}
            activeOpacity={0.9}
          >
            <Ionicons name={item.icon} size={14} color={selectedSpecialty === item.name ? colors.primaryLight : colors.subtext} />
            <Text style={[styles.specialtyText, selectedSpecialty === item.name && styles.specialtyTextActive]}>{item.name}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      </StaggerFadeIn>

      <StaggerFadeIn index={3}>
      <FlatList
        horizontal
        data={featured}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.featuredRow}
        renderItem={({ item }) => (
          <TiltCard style={styles.featureCard}>
            <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('DoctorDetails', { doctor: item })}>
              <Image source={{ uri: item.image }} style={styles.featureImage} />
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={11} color={colors.warning} />
                <Text style={styles.ratingText}>{item.rating}</Text>
              </View>
              <View style={styles.featureBody}>
                <Text style={styles.featureName}>{item.name}</Text>
                <Text style={styles.featureRole}>{item.specialty}</Text>
                <View style={styles.featureActions}>
                  <TouchableOpacity style={styles.roundAction}><Ionicons name="chatbubble-ellipses-outline" size={13} color={colors.primaryLight} /></TouchableOpacity>
                  <TouchableOpacity style={styles.roundAction}><Ionicons name="call-outline" size={13} color={colors.primaryLight} /></TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          </TiltCard>
        )}
      />
      </StaggerFadeIn>

      <StaggerFadeIn index={4}>
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Top Doctors</Text>
      </View>
      <View style={styles.listWrap}>
        {filteredDoctors.slice(0, 5).map((item) => (
          <TouchableOpacity key={item.id} style={styles.listCard} activeOpacity={0.9} onPress={() => navigation.navigate('DoctorDetails', { doctor: item })}>
            <Image source={{ uri: item.image }} style={styles.listAvatar} />
            <View style={{ flex: 1 }}>
              <Text style={styles.listName}>{item.name}</Text>
              <Text style={styles.listRole}>{item.specialty}</Text>
              <View style={styles.rowMeta}>
                <Ionicons name="star" size={12} color={colors.warning} />
                <Text style={styles.listMeta}>{item.rating}</Text>
                <Text style={styles.dot}>•</Text>
                <Text style={styles.listMeta}>${item.price} per session</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.bookMini} onPress={() => navigation.navigate('DoctorDetails', { doctor: item })}>
              <Text style={styles.bookMiniText}>Book</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </View>
      </StaggerFadeIn>
    </ScreenLayout>
  );
}

const createStyles = (colors) => StyleSheet.create({
  notificationBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(148,163,184,0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeName: {
    color: colors.text,
    ...typography.button,
  },
  welcomeSub: {
    color: colors.subtext,
    ...typography.caption,
  },
  searchBox: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: colors.surfaceStrong,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 14,
  },
  locationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  locationText: {
    color: colors.text,
    ...typography.caption,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    ...typography.caption,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.text,
    ...typography.h3,
  },
  sectionLink: {
    color: colors.subtext,
    ...typography.caption,
  },
  chipRow: {
    paddingRight: 12,
    gap: 8,
    marginBottom: 16,
  },
  specialtyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 32,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  specialtyChipActive: {
    borderColor: 'rgba(96,165,250,0.55)',
    backgroundColor: 'rgba(37,99,235,0.26)',
  },
  specialtyText: {
    color: colors.subtext,
    ...typography.caption,
  },
  specialtyTextActive: {
    color: colors.primaryLight,
  },
  featuredRow: {
    gap: 12,
    paddingRight: 12,
    marginBottom: 16,
  },
  featureCard: {
    width: 168,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.surfaceStrong,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 12,
  },
  featureImage: {
    width: '100%',
    height: 120,
  },
  ratingBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.surfaceAlt,
  },
  ratingText: {
    color: colors.text,
    ...typography.caption,
  },
  featureBody: {
    padding: 10,
  },
  featureName: {
    color: colors.text,
    ...typography.button,
  },
  featureRole: {
    marginTop: 3,
    color: colors.subtext,
    ...typography.caption,
  },
  featureActions: {
    marginTop: 9,
    flexDirection: 'row',
    gap: 8,
  },
  roundAction: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(147,197,253,0.35)',
    backgroundColor: 'rgba(37,99,235,0.20)',
  },
  listWrap: {
    gap: 10,
  },
  listCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  listAvatar: {
    width: 56,
    height: 56,
    borderRadius: 14,
  },
  listName: {
    color: colors.text,
    ...typography.button,
  },
  listRole: {
    color: colors.subtext,
    ...typography.caption,
  },
  rowMeta: {
    marginTop: 3,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  listMeta: {
    color: colors.subtext,
    ...typography.caption,
  },
  dot: {
    color: colors.subtext,
  },
  bookMini: {
    borderRadius: 12,
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  bookMiniText: {
    color: '#fff',
    ...typography.button,
  },
});
