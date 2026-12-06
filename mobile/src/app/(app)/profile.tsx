
import { useState } from 'react';

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAuth } from '@/features/auth/auth-context';

import OwnProfileScreen from '@/features/profile/components/OwnProfileScreen';
import ProfilesSearchModal from '@/features/profile/components/ProfilesSearchModal';

export default function ProfileScreen() {
  const { accessToken } = useAuth();

  const [isSearchOpen, setIsSearchOpen] =
    useState(false);

  return (
    <View style={styles.container}>
      <OwnProfileScreen />

      {accessToken ? (
        <View style={styles.searchFooter}>
          <Pressable
            style={styles.searchButton}
            onPress={() => setIsSearchOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Wyszukaj profile użytkowników"
          >
            <Text style={styles.searchButtonText}>
              ⌕ Znajdź innych użytkowników
            </Text>
          </Pressable>
        </View>
      ) : null}

      {accessToken ? (
        <ProfilesSearchModal
          visible={isSearchOpen}
          accessToken={accessToken}
          onClose={() => setIsSearchOpen(false)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  searchFooter: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  searchButton: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#1D4ED8',
    fontSize: 14,
    fontWeight: '700',
  },
});
