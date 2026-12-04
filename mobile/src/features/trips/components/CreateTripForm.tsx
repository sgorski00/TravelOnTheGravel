
import { useState } from 'react';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { CreateTripPayload } from '../trips-api';

type CreateTripFormProps = {
  isDemo: boolean;
  onCancel: () => void;
  onCreate: (payload: CreateTripPayload) => Promise<void>;
};

// Sprawdza format daty i poprawność dnia oraz miesiąca.
function isValidDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1 || month < 1 || month > 12) {
    return false;
  }

  const leapYear =
    year % 4 === 0 &&
    (year % 100 !== 0 || year % 400 === 0);

  const daysInMonth = [
    31,
    leapYear ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];

  return day >= 1 && day <= daysInMonth[month - 1];
}

// Zwraca dzisiejszą datę w lokalnej strefie urządzenia.
function getTodayLocalDate(): string {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function CreateTripForm({
  isDemo,
  onCancel,
  onCreate,
}: CreateTripFormProps) {
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [description, setDescription] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function cancel() {
    if (!isSaving) {
      onCancel();
    }
  }

  async function submit() {
    if (isSaving) {
      return;
    }

    setError(null);

    const cleanName = name.trim();
    const cleanStartDate = startDate.trim();
    const cleanEndDate = endDate.trim();
    const cleanDescription = description.trim();

    // Walidacja nazwy podróży.
    if (!cleanName) {
      setError('Podaj nazwę podróży.');
      return;
    }

    if (cleanName.length > 255) {
      setError('Nazwa nie może przekraczać 255 znaków.');
      return;
    }

    // Walidacja daty rozpoczęcia.
    if (!isValidDate(cleanStartDate)) {
      setError(
        'Podaj poprawną datę rozpoczęcia w formacie RRRR-MM-DD.'
      );
      return;
    }

    // Walidacja opcjonalnej daty zakończenia.
    if (cleanEndDate && !isValidDate(cleanEndDate)) {
      setError(
        'Podaj poprawną datę zakończenia w formacie RRRR-MM-DD.'
      );
      return;
    }

    // Data zakończenia nie może poprzedzać rozpoczęcia.
    if (cleanEndDate && cleanEndDate < cleanStartDate) {
      setError(
        'Data zakończenia nie może być wcześniejsza od rozpoczęcia.'
      );
      return;
    }

    // Blokowanie podróży z przyszłości.
    const today = getTodayLocalDate();

    if (cleanStartDate > today) {
      setError(
        'Data rozpoczęcia nie może być z przyszłości.'
      );
      return;
    }

    if (cleanEndDate && cleanEndDate > today) {
      setError(
        'Data zakończenia nie może być z przyszłości.'
      );
      return;
    }

    // Walidacja opisu podróży.
    if (cleanDescription.length > 2000) {
      setError('Opis nie może przekraczać 2000 znaków.');
      return;
    }

    const payload: CreateTripPayload = {
      name: cleanName,
      startDate: cleanStartDate,
      endDate: cleanEndDate || null,
      description: cleanDescription || null,
    };

    setIsSaving(true);

    try {
      await onCreate(payload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Nie udało się zapisać podróży.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={cancel}
    >
      <SafeAreaView
        style={styles.container}
        edges={['top', 'bottom', 'left', 'right']}
      >
        <View style={styles.header}>
          <Pressable
            onPress={cancel}
            disabled={isSaving}
            accessibilityRole="button"
          >
            <Text style={styles.backButton}>
              ← Anuluj
            </Text>
          </Pressable>

          <Text style={styles.title}>
            Nowa podróż
          </Text>

          <Text style={styles.subtitle}>
            Uzupełnij informacje o swojej podróży.
          </Text>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {isDemo && (
              <View style={styles.demoNotice}>
                <Text style={styles.demoText}>
                  Tryb demonstracyjny: podróż będzie
                  widoczna tylko do ponownego
                  załadowania danych. Aby zapisać ją
                  w bazie, połącz się z API.
                </Text>
              </View>
            )}

            <Text style={styles.label}>
              Nazwa podróży *
            </Text>

            <TextInput
              style={styles.input}
              value={name}
              onChangeText={(value) => {
                setName(value);
                setError(null);
              }}
              placeholder="Np. Wakacje w Chorwacji"
              placeholderTextColor="#94A3B8"
              maxLength={255}
              editable={!isSaving}
            />

            <Text style={styles.hint}>
              {name.length}/255 znaków
            </Text>

            <Text style={styles.label}>
              Data rozpoczęcia *
            </Text>

            <TextInput
              style={styles.input}
              value={startDate}
              onChangeText={(value) => {
                setStartDate(value);
                setError(null);
              }}
              placeholder="2026-07-10"
              placeholderTextColor="#94A3B8"
              maxLength={10}
              autoCorrect={false}
              editable={!isSaving}
            />

            <Text style={styles.hint}>
              Format: RRRR-MM-DD
            </Text>

            <Text style={styles.label}>
              Data zakończenia
            </Text>

            <TextInput
              style={styles.input}
              value={endDate}
              onChangeText={(value) => {
                setEndDate(value);
                setError(null);
              }}
              placeholder="2026-07-20"
              placeholderTextColor="#94A3B8"
              maxLength={10}
              autoCorrect={false}
              editable={!isSaving}
            />

            <Text style={styles.hint}>
              Opcjonalnie. Nie może być wcześniejsza
              od daty rozpoczęcia ani późniejsza od dzisiaj.
            </Text>

            <Text style={styles.label}>
              Opis
            </Text>

            <TextInput
              style={[
                styles.input,
                styles.descriptionInput,
              ]}
              value={description}
              onChangeText={(value) => {
                setDescription(value);
                setError(null);
              }}
              placeholder="Opisz swoją podróż..."
              placeholderTextColor="#94A3B8"
              multiline
              textAlignVertical="top"
              maxLength={2000}
              editable={!isSaving}
            />

            <Text style={styles.hint}>
              {description.length}/2000 znaków
            </Text>

            {error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>
                  {error}
                </Text>
              </View>
            )}

            <Pressable
              style={[
                styles.saveButton,
                isSaving && styles.disabledButton,
              ]}
              onPress={() => void submit()}
              disabled={isSaving}
              accessibilityRole="button"
            >
              {isSaving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>
                  {isDemo
                    ? 'Dodaj do listy demo'
                    : 'Zapisz podróż'}
                </Text>
              )}
            </Pressable>

            <Text style={styles.requiredNote}>
              * Pola wymagane
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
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
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    fontSize: 15,
    color: '#2563EB',
    fontWeight: '600',
    marginBottom: 18,
  },
  title: {
    fontSize: 26,
    color: '#0F172A',
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 6,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  label: {
    fontSize: 15,
    color: '#0F172A',
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: '#0F172A',
  },
  descriptionInput: {
    minHeight: 110,
  },
  hint: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  demoNotice: {
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    marginBottom: 8,
  },
  demoText: {
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 20,
  },
  errorBox: {
    padding: 14,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    marginTop: 24,
  },
  errorText: {
    fontSize: 14,
    color: '#B91C1C',
    lineHeight: 20,
  },
  saveButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
    minHeight: 52,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  requiredNote: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
});
