
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/auth-context';

import {
  ActivityIndicator,
  FlatList,
  Pressable,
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

type AddTripPointFormProps = {
  tripName: string;
  points: PlaceSuggestion[];
  onCancel: () => void;
  onSave: (place: PlaceSuggestion) => Promise<PlaceSuggestion>;
};

export default function AddTripPointForm({
  tripName,
  points,
  onCancel,
  onSave,
}: AddTripPointFormProps) {
  const { accessToken } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSuggestion[]>([]);
  const [selectedPlace, setSelectedPlace] =
    useState<PlaceSuggestion | null>(null);

  const [isSearching, setIsSearching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [searchError, setSearchError] =
    useState<string | null>(null);

  const [saveError, setSaveError] =
    useState<string | null>(null);

  const [lastAdded, setLastAdded] =
    useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (query.trim().length < 3) {
      setResults([]);
      setIsSearching(false);
      setSearchError(null);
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

  function handleChangeQuery(value: string) {
    setQuery(value);
    setSelectedPlace(null);
    setSaveError(null);
    setLastAdded(null);
  }

  async function handleSave() {
    if (!selectedPlace || isSaving) {
      return;
    }

    setIsSaving(true);
    setSaveError(null);

    try {
      const savedPlace = await onSave(selectedPlace);

      setLastAdded(
        `${savedPlace.name}, ${savedPlace.country}`
      );

      setQuery('');
      setSelectedPlace(null);
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : 'Nie udało się dodać punktu podróży.'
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
      <FlatList
        data={points}
        keyExtractor={(item) => String(item.id)}
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={7}
        ListHeaderComponent={
          <View>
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
              Dodaj punkty podróży
            </Text>

            <Text style={styles.subtitle}>
              Wyszukuj i dodawaj kolejne miejsca do podróży:
              {' '}{tripName}
            </Text>

            <Text style={styles.label}>
              Wyszukaj miejsce
            </Text>

            <TextInput
              style={styles.input}
              value={query}
              onChangeText={handleChangeQuery}
              placeholder="Np. Rzym, Wrocław, Berlin..."
              placeholderTextColor="#94A3B8"
              autoCorrect={false}
              autoCapitalize="none"
              editable={!isSaving}
              accessibilityLabel="Wyszukaj miejsce"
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
                <View style={styles.messageBox}>
                  <Text style={styles.messageText}>
                    Nie znaleziono pasujących miejsc.
                  </Text>
                </View>
              )}

            {results.length > 0 && (
              <View style={styles.resultsContainer}>
                <Text style={styles.resultsTitle}>
                  Proponowane miejsca
                </Text>

                {results.map((place) => {
                  const isSelected =
                    selectedPlace?.id === place.id;

                  return (
                    <Pressable
                      key={String(place.id)}
                      style={[
                        styles.resultItem,
                        isSelected && styles.resultSelected,
                      ]}
                      onPress={() => setSelectedPlace(place)}
                      disabled={isSaving}
                      accessibilityRole="button"
                      accessibilityLabel={
                        `Wybierz ${place.name}, ${place.country}`
                      }
                    >
                      <View style={styles.resultInfo}>
                        <Text style={styles.placeName}>
                          {place.name}
                        </Text>

                        <Text style={styles.countryName}>
                          {place.displayName || place.country}
                        </Text>
                      </View>

                      <Text style={styles.resultIndicator}>
                        {isSelected ? '✓' : '›'}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            {selectedPlace && (
              <View style={styles.selectedCard}>
                <Text style={styles.selectedLabel}>
                  Wybrane miejsce
                </Text>

                <Text style={styles.selectedName}>
                  {selectedPlace.name}
                </Text>

                <Text style={styles.selectedCountry}>
                  {selectedPlace.country}
                </Text>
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
                (!selectedPlace || isSaving) &&
                  styles.disabledButton,
              ]}
              onPress={() => void handleSave()}
              disabled={!selectedPlace || isSaving}
              accessibilityRole="button"
              accessibilityLabel="Dodaj wybrane miejsce"
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>
                  + Dodaj wybrane miejsce
                </Text>
              )}
            </Pressable>

            {lastAdded && (
              <View
                style={styles.successBox}
                accessibilityLiveRegion="polite"
              >
                <Text style={styles.successText}>
                  Dodano: {lastAdded}
                </Text>

                <Text style={styles.successHint}>
                  Możesz teraz wyszukać kolejne miejsce.
                </Text>
              </View>
            )}

            <View style={styles.addedSection}>
              <Text style={styles.addedTitle}>
                Dodane punkty ({points.length})
              </Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.messageBox}>
            <Text style={styles.messageText}>
              Nie dodano jeszcze żadnego miejsca.
            </Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <View
            style={[
              styles.addedItem,
              index > 0 && styles.addedItemBorder,
            ]}
          >
            <View style={styles.pointNumber}>
              <Text style={styles.pointNumberText}>
                {index + 1}
              </Text>
            </View>

            <View style={styles.addedInfo}>
              <Text style={styles.addedPlaceName}>
                {item.name}
              </Text>

              <Text style={styles.addedCountry}>
                {item.country}
              </Text>
            </View>
          </View>
        )}
      />

      <View style={styles.footer}>
        <Pressable
          style={[
            styles.finishButton,
            isSaving && styles.disabledButton,
          ]}
          onPress={onCancel}
          disabled={isSaving}
          accessibilityRole="button"
          accessibilityLabel="Zakończ dodawanie punktów"
        >
          <Text style={styles.finishButtonText}>
            Zakończ dodawanie
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  content: {
    padding: 20,
    paddingBottom: 36,
  },
  backButton: {
    color: '#2563EB',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 22,
  },
  title: {
    fontSize: 25,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 22,
    marginTop: 10,
    marginBottom: 26,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 10,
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
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 15,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 14,
  },
  resultsContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    marginBottom: 22,
  },
  resultsTitle: {
    padding: 14,
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
  resultItem: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  resultSelected: {
    backgroundColor: '#EFF6FF',
  },
  resultInfo: {
    flex: 1,
  },
  placeName: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '600',
  },
  countryName: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  resultIndicator: {
    fontSize: 22,
    color: '#2563EB',
    paddingHorizontal: 8,
  },
  selectedCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 18,
    marginBottom: 22,
  },
  selectedLabel: {
    color: '#2563EB',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  selectedName: {
    color: '#0F172A',
    fontSize: 20,
    fontWeight: '700',
  },
  selectedCountry: {
    color: '#475569',
    fontSize: 14,
    marginTop: 5,
  },
  saveButton: {
    backgroundColor: '#2563EB',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.45,
  },
  successBox: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 14,
    marginTop: 16,
  },
  successText: {
    color: '#047857',
    fontSize: 14,
    fontWeight: '700',
  },
  successHint: {
    color: '#047857',
    fontSize: 12,
    marginTop: 5,
  },
  addedSection: {
    marginTop: 28,
    marginBottom: 14,
  },
  addedTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  addedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E2E8F0',
  },
  addedItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  pointNumber: {
    backgroundColor: '#DBEAFE',
    borderRadius: 16,
    height: 32,
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointNumberText: {
    color: '#1D4ED8',
    fontWeight: '700',
    fontSize: 13,
  },
  addedInfo: {
    flex: 1,
  },
  addedPlaceName: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '700',
  },
  addedCountry: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  finishButton: {
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishButtonText: {
    color: '#334155',
    fontSize: 15,
    fontWeight: '700',
  },
  messageBox: {
    padding: 16,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    marginBottom: 10,
  },
  messageText: {
    color: '#475569',
    fontSize: 14,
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
  },
});
