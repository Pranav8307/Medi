import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { impactLight } from '../utils/haptics';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import LoadingScreen from '../components/LoadingScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import DashboardScreen from '../screens/DashboardScreen';
import AppointmentsScreen from '../screens/AppointmentsScreen';
import DiagnosticsScreen from '../screens/DiagnosticsScreen';
import PrescriptionsScreen from '../screens/PrescriptionsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FindDoctorScreen from '../screens/FindDoctorScreen';
import DoctorDetailsScreen from '../screens/DoctorDetailsScreen';
import HistoryScreen from '../screens/HistoryScreen';
import VideoConsultScreen from '../screens/VideoConsultScreen';
import AnalyticsScreen from '../screens/AnalyticsScreen';
import AiAssistantScreen from '../screens/AiAssistantScreen';
import EmergencySOSScreen from '../screens/EmergencySOSScreen';
import HealthGuardScreen from '../screens/HealthGuardScreen';
import MedicationRemindersScreen from '../screens/MedicationRemindersScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function getTabIcon(label, focused, colors) {
  const map = {
    Home: focused ? 'home' : 'home-outline',
    Appointments: focused ? 'calendar' : 'calendar-outline',
    Diagnostics: focused ? 'flask' : 'flask-outline',
    Prescriptions: focused ? 'medical' : 'medical-outline',
    AI: focused ? 'sparkles' : 'sparkles-outline',
    Profile: focused ? 'person' : 'person-outline',
  };

  return <Ionicons name={map[label] || 'ellipse'} size={focused ? 19 : 18} color={focused ? colors.primaryLight : colors.subtext} />;
}

function MainTabs({ colors }) {
  const styles = createStyles(colors);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        headerStyle: { backgroundColor: colors.bg },
        headerTitleStyle: { color: colors.text },
        headerShadowVisible: false,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.primaryLight,
        tabBarInactiveTintColor: colors.subtext,
        tabBarIcon: ({ focused }) => getTabIcon(route.name, focused, colors),
        tabBarButton: (props) => (
          <TouchableOpacity
            {...props}
            activeOpacity={0.86}
            onPress={async (e) => {
              await impactLight();
              props.onPress?.(e);
            }}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Appointments" component={AppointmentsScreen} />
      <Tab.Screen name="Diagnostics" component={DiagnosticsScreen} />
      <Tab.Screen name="Prescriptions" component={PrescriptionsScreen} />
      <Tab.Screen name="AI" component={AiAssistantScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const { loading, token } = useAuth();
  const { colors, isDark } = useTheme();
  const styles = createStyles(colors);

  if (loading) {
    return <LoadingScreen message="Loading your account..." />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          animation: isDark ? 'slide_from_right' : 'fade_from_bottom',
          animationDuration: 260,
        }}
      >
        {token ? (
          <>
            <Stack.Screen name="Main" options={{ headerShown: false }}>
              {() => <MainTabs colors={colors} />}
            </Stack.Screen>
            <Stack.Screen name="FindDoctor" component={FindDoctorScreen} options={{ title: 'Find Doctor' }} />
            <Stack.Screen name="DoctorDetails" component={DoctorDetailsScreen} options={{ title: 'Doctor Details' }} />
            <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Order History' }} />
            <Stack.Screen name="VideoConsult" component={VideoConsultScreen} options={{ title: 'Video Consultation' }} />
            <Stack.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'Analytics' }} />
            <Stack.Screen name="EmergencySOS" component={EmergencySOSScreen} options={{ title: 'Emergency SOS' }} />
            <Stack.Screen name="HealthGuard" component={HealthGuardScreen} options={{ title: 'Health Guard AI' }} />
            <Stack.Screen
              name="MedicationReminders"
              component={MedicationRemindersScreen}
              options={{ title: 'Medication Reminders' }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    tabBar: {
      backgroundColor: colors.surfaceStrong,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      paddingTop: 6,
      height: 66,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: -8 },
      shadowOpacity: 0.24,
      shadowRadius: 12,
      elevation: 12,
    },
    tabLabel: {
      fontWeight: '700',
      fontSize: 11,
    },
  });
