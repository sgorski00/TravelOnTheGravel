
import { useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/auth-context';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleLogout() {
    setIsSigningOut(true);

    try {
      await signOut();
    } catch {
      Alert.alert(
        'Błąd wylogowania',
        'Nie udało się usunąć zapisanej sesji.'
      );
      setIsSigningOut(false);
    }
  }

  if (!user) {
    return null;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.title}>Mój profil</Text>

      <Text style={styles.subtitle}>
        Dane pobrane z TravelOnTheGravel API.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>
          Nazwa użytkownika
        </Text>
        <Text style={styles.value}>
          {user.username}
        </Text>

        <View style={styles.divider} />

        <Text style={styles.label}>
          Adres e-mail
        </Text>
        <Text style={styles.value}>
          {user.email}
        </Text>

        <View style={styles.divider} />

        <Text style={styles.label}>
          Identyfikator konta
        </Text>
        <Text style={styles.value}>
          {user.id}
        </Text>

        <View style={styles.divider} />

        <Text style={styles.label}>
          Widoczność profilu
        </Text>
        <Text style={styles.value}>
          {user.isPublic ? 'Publiczny' : 'Prywatny'}
        </Text>
      </View>

      <Pressable
        style={styles.logoutButton}
        disabled={isSigningOut}
        onPress={() => void handleLogout()}
      >
        {isSigningOut ? (
          <ActivityIndicator color="#B91C1C" />
        ) : (
          <Text style={styles.logoutText}>
            Wyloguj się
          </Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  label: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 5,
  },
  value: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 16,
  },
  logoutButton: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    padding: 16,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#B91C1C',
  },
});
