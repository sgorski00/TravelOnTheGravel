
import { useState } from 'react';

import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';

import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import type { Trip } from '../mock-trips';
import type { CreateTripPayload } from '../trips-api';

type TripFormProps = {
  isDemo: boolean;
  onCancel: () => void;
  onSubmit: (payload: CreateTripPayload) => Promise<void>;
  initialTrip?: Trip;
};

type DateField = 'start' | 'end';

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

function formatDateForApi(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getTodayLocalDate(): string {
  return formatDateForApi(new Date());
}

function parseLocalDate(value: string): Date | null {
  if (!isValidDate(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map(Number);

  return new Date(year, month - 1, day, 12, 0, 0);
}

function formatDateForDisplay(value: string): string {
  if (!isValidDate(value)) {
    return 'Wybierz datę';
  }

  const [year, month, day] = value.split('-');

  return `${day}.${month}.${year}`;
}

function validateDates(
  startDate: string,
  endDate: string
): string | null {
  if (!isValidDate(startDate)) {
    return 'Podaj poprawną datę rozpoczęcia.';
  }

  if (endDate && !isValidDate(endDate)) {
    return 'Podaj poprawną datę zakończenia.';
  }

  if (endDate && endDate < startDate) {
    return 'Data zakończenia nie może być wcześniejsza od rozpoczęcia.';
  }

  const today = getTodayLocalDate();

  if (startDate > today) {
    return 'Data rozpoczęcia nie może być z przyszłości.';
  }

  if (endDate && endDate > today) {
    return 'Data zakończenia nie może być z przyszłości.';
  }

  return null;
}

export default function CreateTripForm({
  isDemo,
  onCancel,
  onSubmit,
  initialTrip,
}: TripFormProps) {
  const isEditing = initialTrip !== undefined;

  const [name, setName] = useState(initialTrip?.name ?? '');

  const [startDate, setStartDate] = useState(
    initialTrip?.startDate ?? ''
  );

  const [endDate, setEndDate] = useState(
    initialTrip?.endDate ?? ''
  );

  const [description, setDescription] = useState(
    initialTrip?.description ?? ''
  );

  const [activePicker, setActivePicker] =
    useState<DateField | null>(null);

  const [isSaving, setIsSaving] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const cleanStartDate = startDate.trim();
  const cleanEndDate = endDate.trim();

  const rangeError =
    isValidDate(cleanStartDate) &&
    cleanEndDate &&
    isValidDate(cleanEndDate) &&
    cleanEndDate < cleanStartDate
      ? 'Data zakończenia nie może być wcześniejsza od rozpoczęcia.'
      : null;

  function cancel() {
    if (!isSaving) {
      onCancel();
    }
  }

  function updateDate(field: DateField, date: Date) {
    const formatted = formatDateForApi(date);

    if (field === 'start') {
      setStartDate(formatted);
    } else {
      setEndDate(formatted);
    }

    setError(null);
  }

  function getPickerValue(field: DateField): Date {
    const currentValue =
      field === 'start' ? startDate : endDate;

    const currentDate = parseLocalDate(currentValue);

    if (currentDate) {
      return currentDate;
    }

    if (field === 'end') {
      const start = parseLocalDate(startDate);

      if (start) {
        return start;
      }
    }

    return new Date();
  }

  function openDatePicker(field: DateField) {
    if (isSaving) {
      return;
    }

    setError(null);

    if (Platform.OS === 'android') {
      const minDate =
        field === 'end'
          ? parseLocalDate(startDate) ?? undefined
          : undefined;

      DateTimePickerAndroid.open({
        value: getPickerValue(field),
        mode: 'date',
        display: 'default',
        minimumDate: minDate,
        maximumDate: new Date(),
        onChange: (event, selectedDate) => {
          if (
            event.type === 'set' &&
            selectedDate
          ) {
            updateDate(field, selectedDate);
          }
        },
      });

      return;
    }

    if (Platform.OS === 'ios') {
      setActivePicker(field);
    }
  }

  function clearEndDate() {
    if (isSaving) {
      return;
    }

    setEndDate('');
    setError(null);
  }

  async function submit() {
    if (isSaving) {
      return;
    }

    setError(null);

    const cleanName = name.trim();
    const cleanDescription = description.trim();

    if (!cleanName) {
      setError('Podaj nazwę podróży.');
      return;
    }

    if (cleanName.length > 255) {
      setError('Nazwa nie może przekraczać 255 znaków.');
      return;
    }

    const dateError = validateDates(
      cleanStartDate,
      cleanEndDate
    );

    if (dateError) {
      setError(dateError);
      return;
    }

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
      await onSubmit(payload);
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
            ← {isEditing ? 'Wróć do szczegółów' : 'Anuluj'}
          </Text>
        </Pressable>

        <Text style={styles.title}>
          {isEditing ? 'Edytuj podróż' : 'Nowa podróż'}
        </Text>

        <Text style={styles.subtitle}>
          {isEditing
            ? 'Zmień informacje o swojej podróży.'
            : 'Uzupełnij informacje o swojej podróży.'}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={
          Platform.OS === 'ios' ? 'padding' : undefined
        }
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isDemo && (
            <View style={styles.demoNotice}>
              <Text style={styles.demoText}>
                {isEditing
                  ? 'Tryb demonstracyjny: zmiany nie zostaną zapisane w bazie.'
                  : 'Tryb demonstracyjny: podróż nie zostanie zapisana w bazie.'}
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

          {Platform.OS === 'web' ? (
            <TextInput
              style={styles.input}
              value={startDate}
              onChangeText={(value) => {
                setStartDate(value);
                setError(null);
              }}
              placeholder="RRRR-MM-DD"
              placeholderTextColor="#94A3B8"
              maxLength={10}
              autoCorrect={false}
              editable={!isSaving}
            />
          ) : (
            <Pressable
              style={styles.dateButton}
              onPress={() => openDatePicker('start')}
              disabled={isSaving}
              accessibilityRole="button"
              accessibilityLabel="Wybierz datę rozpoczęcia"
            >
              <Text style={styles.calendarIcon}>
                📅
              </Text>

              <Text
                style={[
                  styles.dateValue,
                  !startDate && styles.datePlaceholder,
                ]}
              >
                {formatDateForDisplay(startDate)}
              </Text>

              <Text style={styles.dateArrow}>
                ›
              </Text>
            </Pressable>
          )}

          <Text style={styles.hint}>
            Wybierz datę rozpoczęcia podróży.
          </Text>

          <Text style={styles.label}>
            Data zakończenia
          </Text>

          {Platform.OS === 'web' ? (
            <TextInput
              style={styles.input}
              value={endDate}
              onChangeText={(value) => {
                setEndDate(value);
                setError(null);
              }}
              placeholder="RRRR-MM-DD"
              placeholderTextColor="#94A3B8"
              maxLength={10}
              autoCorrect={false}
              editable={!isSaving}
            />
          ) : (
            <Pressable
              style={styles.dateButton}
              onPress={() => openDatePicker('end')}
              disabled={isSaving}
              accessibilityRole="button"
              accessibilityLabel="Wybierz datę zakończenia"
            >
              <Text style={styles.calendarIcon}>
                📅
              </Text>

              <Text
                style={[
                  styles.dateValue,
                  !endDate && styles.datePlaceholder,
                ]}
              >
                {formatDateForDisplay(endDate)}
              </Text>

              <Text style={styles.dateArrow}>
                ›
              </Text>
            </Pressable>
          )}

          {endDate ? (
            <Pressable
              style={styles.clearButton}
              onPress={clearEndDate}
              disabled={isSaving}
              accessibilityRole="button"
            >
              <Text style={styles.clearText}>
                Usuń datę zakończenia
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.hint}>
              Opcjonalnie. Możesz pozostawić to pole puste.
            </Text>
          )}

          {Platform.OS === 'ios' &&
            activePicker !== null && (
              <View style={styles.iosPickerBox}>
                <DateTimePicker
                  mode="date"
                  display="spinner"
                  value={getPickerValue(activePicker)}
                  minimumDate={
                    activePicker === 'end'
                      ? parseLocalDate(startDate) ?? undefined
                      : undefined
                  }
                  maximumDate={new Date()}
                  onChange={(_, selectedDate) => {
                    if (
                      selectedDate &&
                      activePicker !== null
                    ) {
                      updateDate(
                        activePicker,
                        selectedDate
                      );
                    }
                  }}
                />

                <Pressable
                  style={styles.pickerDoneButton}
                  onPress={() => setActivePicker(null)}
                  accessibilityRole="button"
                >
                  <Text style={styles.pickerDoneText}>
                    Gotowe
                  </Text>
                </Pressable>
              </View>
            )}

          {rangeError && (
            <View style={styles.rangeErrorBox}>
              <Text style={styles.rangeErrorText}>
                {rangeError}
              </Text>
            </View>
          )}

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
              (isSaving || Boolean(rangeError)) &&
                styles.disabledButton,
            ]}
            onPress={() => void submit()}
            disabled={isSaving || Boolean(rangeError)}
            accessibilityRole="button"
          >
            {isSaving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                {isEditing
                  ? 'Zapisz zmiany'
                  : isDemo
                    ? 'Dodaj do listy demo'
                    : 'Dodaj podróż'}
              </Text>
            )}
          </Pressable>

          <Text style={styles.requiredNote}>
            * Pola wymagane
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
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
  dateButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    minHeight: 55,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  calendarIcon: {
    fontSize: 19,
  },
  dateValue: {
    flex: 1,
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '600',
  },
  datePlaceholder: {
    color: '#94A3B8',
    fontWeight: '400',
  },
  dateArrow: {
    fontSize: 25,
    color: '#64748B',
  },
  clearButton: {
    alignSelf: 'flex-start',
    paddingVertical: 10,
  },
  clearText: {
    color: '#2563EB',
    fontSize: 13,
    fontWeight: '600',
  },
  hint: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  rangeErrorBox: {
    padding: 12,
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    marginTop: 16,
  },
  rangeErrorText: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 19,
  },
  iosPickerBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginTop: 15,
    padding: 12,
  },
  pickerDoneButton: {
    backgroundColor: '#EFF6FF',
    borderRadius: 9,
    padding: 13,
    alignItems: 'center',
  },
  pickerDoneText: {
    color: '#1D4ED8',
    fontSize: 15,
    fontWeight: '700',
  },
  descriptionInput: {
    minHeight: 110,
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
