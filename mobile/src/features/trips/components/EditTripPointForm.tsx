
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/auth-context';

import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  searchPlaces,
  type PlaceSuggestion,
} from '../places-service';

import type {
  UpdateTripPointPayload,
} from '../points-api';

type EditTripPointFormProps = {
  tripName: string;
  point: PlaceSuggestion;
  onCancel: () => void;
  onSubmit: (payload: UpdateTripPointPayload) => Promise<void>;
};

function getCoordinates(place: PlaceSuggestion) {
  const data = place as unknown as Record<string, unknown>;

  const latitude = data.latitude ?? data.lat;
  const longitude = data.longitude ?? data.lon;

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    return null;
  }

  return { latitude, longitude };
}

export default function EditTripPointForm({
  tripName,
  point,
  onCancel,
  onSubmit,
}: EditTripPointFormProps) {
  const [name, setName] = useState(point.name);
  const { accessToken } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [selectedPlace, setSelectedPlace] =
    useState<PlaceSuggestion>(point);

  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [searchError, setSearchError] =
    useState<string | null>(null);

  const [saveError, setSaveError] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (query.trim().length < 3) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setResults([]);
    setSearchError(null);

    const timer = setTimeout(() => {
      void searchPlaces(query, accessToken)
        .then((places) => {
          if (!cancelled) {
            setResults(places);
          }
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            setSearchError(
              error instanceof Error
                ? error.message
                : 'Nie udało się wyszukać miejsc.'
            );
          }
        })
        .finally(() => {
          if (!cancelled) {
            setIsSearching(false);
          }
        });
    }, 700);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, accessToken]);

  function selectPlace(place: PlaceSuggestion) {
    setSelectedPlace(place);
    setName(place.name);
    setQuery('');
    setResults([]);
    setSearchError(null);
    setSaveError(null);
  }

  async function handleSave() {
    if (isSaving) {
      return;
    }

    setSaveError(null);

    const cleanName = name.trim();
    const coordinates = getCoordinates(selectedPlace);

    if (!cleanName) {
      setSaveError('Podaj nazwę punktu.');
      return;
    }

    if (cleanName.length > 255) {
      setSaveError('Nazwa nie może przekraczać 255 znaków.');
      return;
    }

    if (!coordinates) {
      setSaveError('Nieprawidłowe współrzędne miejsca.');
      return;
    }

    setIsSaving(true);

    try {
      await onSubmit({
        name: cleanName,
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
      });
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Nie udało się zapisać punktu.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'bottom', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={onCancel}
          disabled={isSaving}
          accessibilityRole="button"
        >
          <Text style={styles.backButton}>
            ← Wróć do podróży
          </Text>
        </Pressable>

        <Text style={styles.title}>
          Edytuj punkt podróży
        </Text>

        <Text style={styles.subtitle}>
          {tripName}
        </Text>

        <View style={styles.currentCard}>
          <Text style={styles.currentLabel}>
            Aktualnie wybrane miejsce
          </Text>

          <Text style={styles.currentName}>
            {selectedPlace.name}
          </Text>

          <Text style={styles.currentCountry}>
            {selectedPlace.country}
          </Text>
        </View>

        <Text style={styles.label}>
          Nazwa punktu
        </Text>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={(value) => {
            setName(value);
            setSaveError(null);
          }}
          maxLength={255}
          editable={!isSaving}
          placeholder="Nazwa punktu"
          placeholderTextColor="#94A3B8"
        />

        <Text style={styles.hint}>
          Możesz zmienić samą nazwę lub wybrać inne miejsce.
        </Text>

        <Text style={styles.label}>
          Zmień lokalizację
        </Text>

        <TextInput
          style={styles.input}
          value={query}
          onChangeText={(value) => {
            setQuery(value);
            setSaveError(null);
          }}
          placeholder="Wyszukaj inne miejsce..."
          placeholderTextColor="#94A3B8"
          autoCorrect={false}
          editable={!isSaving}
        />

        <Text style={styles.hint}>
          Wpisz przynajmniej 3 znaki.
        </Text>

        {isSearching && (
          <View style={styles.loadingRow}>
            <ActivityIndicator color="#2563EB" />

            <Text style={styles.loadingText}>
              Wyszukiwanie miejsc...
            </Text>
          </View>
        )}

        {searchError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {searchError}
            </Text>
          </View>
        )}

        {!isSearching &&
          !searchError &&
          query.trim().length >= 3 &&
          results.length === 0 && (
            <Text style={styles.hint}>
              Nie znaleziono pasujących miejsc.
            </Text>
          )}

        {results.length > 0 && (
          <View style={styles.resultsContainer}>
            {results.map((place) => (
              <Pressable
                key={String(place.id)}
                style={styles.resultItem}
                onPress={() => selectPlace(place)}
                disabled={isSaving}
                accessibilityRole="button"
              >
                <View style={styles.resultInfo}>
                  <Text style={styles.resultName}>
                    {place.name}
                  </Text>

                  <Text style={styles.resultCountry}>
                    {place.displayName || place.country}
                  </Text>
                </View>

                <Text style={styles.resultArrow}>
                  ›
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {saveError && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>
              {saveError}
            </Text>
          </View>
        )}

        <Pressable
          style={[
            styles.saveButton,
            isSaving && styles.disabledButton,
          ]}
          onPress={() => void handleSave()}
          disabled={isSaving}
          accessibilityRole="button"
        >
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveButtonText}>
              Zapisz zmiany
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.cancelButton}
          onPress={onCancel}
          disabled={isSaving}
          accessibilityRole="button"
        >
          <Text style={styles.cancelButtonText}>
            Anuluj
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 48,
  },
  backButton: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 24,
  },
  title: {
    color: '#0F172A',
    fontSize: 25,
    fontWeight: '700',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 22,
  },
  currentCard: {
    padding: 18,
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    marginBottom: 20,
  },
  currentLabel: {
    color: '#2563EB',
    fontWeight: '700',
    fontSize: 12,
    marginBottom: 8,
  },
  currentName: {
    color: '#0F172A',
    fontWeight: '700',
    fontSize: 19,
  },
  currentCountry: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 5,
  },
  label: {
    color: '#334155',
    fontWeight: '600',
    fontSize: 15,
    marginBottom: 9,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 15,
    color: '#0F172A',
  },
  hint: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
    marginBottom: 20,
    lineHeight: 18,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 14,
  },
  resultsContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    overflow: 'hidden',
    marginBottom: 20,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    color: '#0F172A',
    fontWeight: '600',
    fontSize: 15,
  },
  resultCountry: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  resultArrow: {
    color: '#2563EB',
    fontSize: 24,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 14,
    lineHeight: 20,
  },
  saveButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
  disabledButton: {
    opacity: 0.5,
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  cancelButtonText: {
    color: '#475569',
    fontWeight: '600',
    fontSize: 15,
  },
});
