import React, { useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

import {
  BRAND_COLORS,
  BRAND_FONTS,
  LIFE_AREA_COLORS,
  SURFACE_COLORS
} from '../constants/colors';
import type { Child } from '../models/Child';
import type { TaskLifeArea } from '../models/Task';
import { useAppState } from '../state/AppState';
import {
  parseBrainDumpText,
  type BrainDumpItemDraft
} from '../utils/brainDumpParser';
import { getLocalDateKey } from '../utils/dateTime';

type SpeechRecognitionEventLike = {
  results?: ArrayLike<{
    0?: { transcript?: string };
  }>;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type BrainDumpModalProps = {
  visible: boolean;
  onClose: () => void;
  onSaved?: (savedCount: number) => void;
  apiEndpoint?: string;
};

const KIND_LABELS: Record<BrainDumpItemDraft['kind'], string> = {
  task: 'Saves to To-Dos tab',
  grocery: 'Saves to Grocery tab',
  schedule: 'Saves to Kid tab',
  medicine: 'Saves to Health tab'
};

const TASK_LIFE_AREAS: TaskLifeArea[] = ['work', 'kid', 'household', 'self'];

const TASK_LIFE_AREA_LABELS: Record<TaskLifeArea, string> = {
  work: 'Work',
  kid: 'Kid',
  household: 'Household',
  self: 'Self'
};

const TASK_LIFE_AREA_COLORS: Record<TaskLifeArea, string> = {
  work: LIFE_AREA_COLORS.work,
  kid: LIFE_AREA_COLORS.kid,
  household: LIFE_AREA_COLORS.household,
  self: LIFE_AREA_COLORS.health
};

const KIND_COLORS: Record<BrainDumpItemDraft['kind'], string> = {
  task: LIFE_AREA_COLORS.work,
  grocery: LIFE_AREA_COLORS.household,
  schedule: LIFE_AREA_COLORS.kid,
  medicine: LIFE_AREA_COLORS.health
};

function buildExamplePrompt(children: Child[]) {
  const firstChild = children[0]?.name && children[0].name !== 'Child' ? children[0].name : 'Emma';
  const secondChild = children[1]?.name;

  if (secondChild) {
    return `Remind Mark to pack ${firstChild}'s soccer cleats tonight, buy milk and diapers, ${firstChild} has piano lesson at 4:00 PM, and ${secondChild} has swim practice at 5:30 PM.`;
  }

  return `Remind Mark to pack ${firstChild}'s soccer cleats tonight, buy milk and diapers, ${firstChild} has piano lesson at 4:00 PM, and send client update tomorrow.`;
}

function getWebSpeechRecognitionConstructor(): (new () => SpeechRecognitionLike) | null {
  const globalTarget = globalThis as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };

  return globalTarget.SpeechRecognition ?? globalTarget.webkitSpeechRecognition ?? null;
}

function convertRemoteResponseToDrafts(
  parsed: Record<string, unknown>,
  children: Child[]
): BrainDumpItemDraft[] {
  const drafts: BrainDumpItemDraft[] = [];
  let counter = 0;
  const nextId = () => {
    counter += 1;
    return `remote-draft-${counter}`;
  };

  const childByLowerName = new Map(
    children.map((child) => [child.name.trim().toLowerCase(), child])
  );

  if (Array.isArray(parsed.tasks)) {
    for (const raw of parsed.tasks) {
      if (raw && typeof raw === 'object' && typeof (raw as { title?: unknown }).title === 'string') {
        const task = raw as {
          title: string;
          lifeArea?: string;
          dueDate?: string;
          assignedTo?: string;
        };
        const lifeArea =
          task.lifeArea === 'work' ||
          task.lifeArea === 'kid' ||
          task.lifeArea === 'household' ||
          task.lifeArea === 'self'
            ? task.lifeArea
            : 'household';
        drafts.push({
          id: nextId(),
          kind: 'task',
          title: task.title.trim(),
          lifeArea,
          dueDate: task.dueDate?.trim() || undefined,
          assignedTo: task.assignedTo?.trim() || undefined,
          selected: true
        });
      }
    }
  }

  if (Array.isArray(parsed.groceryItems)) {
    for (const raw of parsed.groceryItems) {
      if (
        raw &&
        typeof raw === 'object' &&
        typeof (raw as { itemName?: unknown }).itemName === 'string'
      ) {
        const item = raw as { itemName: string; category?: string; isRecurring?: boolean };
        drafts.push({
          id: nextId(),
          kind: 'grocery',
          itemName: item.itemName.trim(),
          category: (item.category || 'pantry').trim().toLowerCase(),
          isRecurring: Boolean(item.isRecurring),
          selected: true
        });
      }
    }
  }

  if (Array.isArray(parsed.scheduleItems)) {
    for (const raw of parsed.scheduleItems) {
      if (raw && typeof raw === 'object' && typeof (raw as { title?: unknown }).title === 'string') {
        const item = raw as {
          title: string;
          childName?: string;
          startTime?: string;
          endTime?: string;
          recurring?: boolean;
          recurrenceRule?: string;
          notes?: string;
        };
        const matchedChild = item.childName
          ? childByLowerName.get(item.childName.trim().toLowerCase())
          : children[0];
        drafts.push({
          id: nextId(),
          kind: 'schedule',
          title: item.title.trim(),
          childId: matchedChild?.id ?? children[0]?.id,
          childName: matchedChild?.name ?? item.childName?.trim() ?? children[0]?.name,
          startTime: item.startTime?.trim() || '3:30 PM',
          endTime: item.endTime?.trim() || '4:30 PM',
          recurring: Boolean(item.recurring),
          recurrenceRule: item.recurrenceRule?.trim() || null,
          notes: item.notes?.trim() || undefined,
          selected: true
        });
      }
    }
  }

  if (Array.isArray(parsed.medicines)) {
    for (const raw of parsed.medicines) {
      if (
        raw &&
        typeof raw === 'object' &&
        typeof (raw as { medicineName?: unknown }).medicineName === 'string'
      ) {
        const med = raw as {
          personName?: string;
          medicineName: string;
          dosage?: string;
          times?: string[];
        };
        const personName = med.personName?.trim() || 'Mom';
        const matchedChild = childByLowerName.get(personName.toLowerCase());
        drafts.push({
          id: nextId(),
          kind: 'medicine',
          personName,
          childId: matchedChild?.id,
          medicineName: med.medicineName.trim(),
          dosage: med.dosage?.trim() || 'Confirm dosage',
          times: Array.isArray(med.times) && med.times.length > 0 ? med.times : ['8:00 AM'],
          refillReminderThreshold: 3,
          selected: true
        });
      }
    }
  }

  return drafts;
}

export function BrainDumpModal({
  visible,
  onClose,
  onSaved,
  apiEndpoint
}: BrainDumpModalProps) {
  const {
    addGroceryItem,
    addMedicine,
    addScheduleItem,
    addTask,
    children
  } = useAppState();
  const [transcript, setTranscript] = useState('');
  const [drafts, setDrafts] = useState<BrainDumpItemDraft[]>([]);
  const [isSorting, setIsSorting] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const selectedCount = useMemo(
    () => drafts.filter((item) => item.selected).length,
    [drafts]
  );

  const hasMedicineDraft = useMemo(
    () => drafts.some((item) => item.selected && item.kind === 'medicine'),
    [drafts]
  );

  const speechSupported = Boolean(getWebSpeechRecognitionConstructor());
  const envEndpoint = (
    globalThis as unknown as {
      process?: { env?: Record<string, string | undefined> };
    }
  ).process?.env?.EXPO_PUBLIC_BRAIN_DUMP_API_URL;
  const resolvedEndpoint = apiEndpoint ?? envEndpoint;

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors if recognition already ended.
    }
    recognitionRef.current = null;
    setIsListening(false);
  };

  const handleToggleVoice = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRecognitionCtor = getWebSpeechRecognitionConstructor();

    if (!SpeechRecognitionCtor) {
      setStatusMessage(
        'Tap the text box and use your phone keyboard microphone to speak your brain dump.'
      );
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';
      recognition.onresult = (event) => {
        const spokenParts: string[] = [];
        if (event.results) {
          for (let index = 0; index < event.results.length; index += 1) {
            const text = event.results[index]?.[0]?.transcript;
            if (text) {
              spokenParts.push(text.trim());
            }
          }
        }
        const combined = spokenParts.join(' ').trim();
        if (combined) {
          setTranscript((current) => (current ? `${current} ${combined}` : combined));
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setStatusMessage('Voice capture paused. You can finish dictating or typing below.');
      };
      recognition.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = recognition;
      setIsListening(true);
      setStatusMessage('Listening... speak naturally, then tap Stop.');
      recognition.start();
    } catch {
      setIsListening(false);
      setStatusMessage('Use your phone keyboard microphone or type below to capture your thoughts.');
    }
  };

  const handleSortBrainDump = async () => {
    const trimmed = transcript.trim();

    if (!trimmed) {
      setStatusMessage('Speak or type at least one thought before sorting.');
      return;
    }

    setIsSorting(true);
    setStatusMessage(null);

    try {
      if (resolvedEndpoint && typeof fetch === 'function') {
        const response = await fetch(resolvedEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ transcript: trimmed, children })
        });

        if (response.ok) {
          const payload = (await response.json()) as {
            ok?: boolean;
            parsed?: Record<string, unknown>;
          };
          if (payload.ok && payload.parsed) {
            const remoteDrafts = convertRemoteResponseToDrafts(payload.parsed, children);
            if (remoteDrafts.length > 0) {
              setDrafts(remoteDrafts);
              setStatusMessage('Sorted with Gemini AI. Review before saving.');
              return;
            }
          }
        }
      }
    } catch {
      // Gracefully fall back to instant on-device parsing.
    } finally {
      setIsSorting(false);
    }

    const localResult = parseBrainDumpText(trimmed, children);
    setDrafts(localResult.items);
    setStatusMessage(
      localResult.items.length > 0
        ? 'Sorted on this device. Uncheck anything you do not want to save.'
        : 'Nothing could be parsed yet. Try separating thoughts with commas.'
    );
  };

  const toggleDraftSelected = (draftId: string) => {
    setDrafts((current) =>
      current.map((draft) =>
        draft.id === draftId ? { ...draft, selected: !draft.selected } : draft
      )
    );
  };

  const updateTaskDraftLifeArea = (draftId: string, lifeArea: TaskLifeArea) => {
    setDrafts((current) =>
      current.map((draft) =>
        draft.id === draftId && draft.kind === 'task' ? { ...draft, lifeArea } : draft
      )
    );
  };

  const updateTaskDraftDueDate = (draftId: string, dueDate: string) => {
    setDrafts((current) =>
      current.map((draft) =>
        draft.id === draftId && draft.kind === 'task'
          ? { ...draft, dueDate: dueDate || undefined }
          : draft
      )
    );
  };

  const todayDateKey = getLocalDateKey();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrowDateKey = getLocalDateKey(tomorrowDate);

  const handleSaveSelected = () => {
    const selectedItems = drafts.filter((item) => item.selected);

    if (selectedItems.length === 0) {
      return;
    }

    for (const item of selectedItems) {
      if (item.kind === 'task') {
        addTask({
          title: item.title,
          lifeArea: item.lifeArea,
          dueDate: item.dueDate,
          assignedTo: item.assignedTo
        });
      } else if (item.kind === 'grocery') {
        addGroceryItem({
          itemName: item.itemName,
          category: item.category,
          isRecurring: item.isRecurring
        });
      } else if (item.kind === 'schedule') {
        addScheduleItem({
          title: item.title,
          childId: item.childId,
          startTime: item.startTime,
          endTime: item.endTime,
          recurring: item.recurring,
          recurrenceRule: item.recurrenceRule,
          notes: item.notes
        });
      } else if (item.kind === 'medicine') {
        addMedicine({
          personName: item.personName,
          childId: item.childId,
          medicineName: item.medicineName,
          dosage: item.dosage,
          times: item.times,
          refillReminderThreshold: item.refillReminderThreshold
        });
      }
    }

    stopListening();
    setTranscript('');
    setDrafts([]);
    setStatusMessage(null);
    onSaved?.(selectedItems.length);
    onClose();
  };

  const handleClose = () => {
    stopListening();
    onClose();
  };

  if (!visible) {
    return null;
  }

  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHeader}>
        <View style={styles.sheetHeaderCopy}>
          <Text style={styles.eyebrow}>1-Tap Brain Dump</Text>
          <Text style={styles.title}>Clear your head in 20 seconds</Text>
        </View>
        <Pressable
          accessibilityLabel="Close brain dump"
          accessibilityRole="button"
          onPress={handleClose}
          style={styles.closeButton}
        >
          <Text style={styles.closeButtonText}>Close</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.sheetContent}>
            <Text style={styles.helperText}>
              Say or dictate everything on your mind—tasks, partner reminders, groceries, or kid
              schedules—and RemoteMom sorts each item into the right tab.
            </Text>

            <View style={styles.captureActions}>
              <Pressable
                accessibilityLabel={isListening ? 'Stop voice capture' : 'Start voice capture'}
                accessibilityRole="button"
                onPress={handleToggleVoice}
                style={[styles.voiceButton, isListening && styles.voiceButtonActive]}
              >
                <Text style={styles.voiceButtonText}>
                  {isListening
                    ? 'Stop Listening'
                    : speechSupported
                      ? 'Tap to Speak'
                      : 'Voice Mic Tip'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Fill example brain dump"
                accessibilityRole="button"
                onPress={() => {
                  setTranscript(buildExamplePrompt(children));
                  setStatusMessage(null);
                }}
                style={styles.exampleButton}
              >
                <Text style={styles.exampleButtonText}>Try example</Text>
              </Pressable>
            </View>

            <TextInput
              accessibilityLabel="Brain dump text"
              multiline
              numberOfLines={4}
              onChangeText={setTranscript}
              placeholder="e.g., Remind Mark to pack Emma's soccer cleats tonight, buy milk and diapers, Emma has piano at 4pm..."
              style={styles.textArea}
              textAlignVertical="top"
              value={transcript}
            />

            <Pressable
              accessibilityLabel="Sort brain dump"
              accessibilityRole="button"
              disabled={isSorting}
              onPress={() => void handleSortBrainDump()}
              style={styles.sortButton}
            >
              <Text style={styles.sortButtonText}>
                {isSorting ? 'Sorting...' : 'Sort my brain dump'}
              </Text>
            </Pressable>

            {statusMessage ? <Text style={styles.statusText}>{statusMessage}</Text> : null}

            {drafts.length > 0 ? (
              <View style={styles.previewSection}>
                <Text style={styles.previewHeading}>
                  Review sorted items ({selectedCount} selected)
                </Text>

                {hasMedicineDraft ? (
                  <View style={styles.medicineNotice}>
                    <Text style={styles.medicineNoticeText}>
                      Double-check medicine name, dosage, and times after saving—RemoteMom only
                      organizes routines you confirm.
                    </Text>
                  </View>
                ) : null}

                {drafts.map((item) => (
                  <View
                    key={item.id}
                    style={[styles.draftCard, !item.selected && styles.draftCardUnselected]}
                  >
                    <View style={styles.draftHeader}>
                      <View
                        style={[
                          styles.kindBadge,
                          { backgroundColor: KIND_COLORS[item.kind] }
                        ]}
                      >
                        <Text style={styles.kindBadgeText}>{KIND_LABELS[item.kind]}</Text>
                      </View>
                      {item.kind === 'task' && item.assignedTo ? (
                        <View style={styles.assigneeBadge}>
                          <Text style={styles.assigneeBadgeText}>For {item.assignedTo}</Text>
                        </View>
                      ) : null}
                      {item.kind === 'schedule' && item.childName ? (
                        <View style={styles.childBadge}>
                          <Text style={styles.childBadgeText}>{item.childName}</Text>
                        </View>
                      ) : null}
                      <Pressable
                        accessibilityLabel={`${item.selected ? 'Deselect' : 'Select'} parsed item`}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: item.selected }}
                        onPress={() => toggleDraftSelected(item.id)}
                        style={styles.includeToggle}
                      >
                        <Text style={styles.checkIndicator}>
                          {item.selected ? 'Included' : 'Skipped'}
                        </Text>
                      </Pressable>
                    </View>

                    {item.kind === 'task' ? (
                      <>
                        <Text style={styles.draftTitle}>{item.title}</Text>
                        <Text style={styles.draftMeta}>
                          Tag in To-Dos: {TASK_LIFE_AREA_LABELS[item.lifeArea]}
                          {item.dueDate ? ` • Due ${item.dueDate}` : ' • No due date'}
                        </Text>
                        <View style={styles.lifeAreaRow}>
                          {TASK_LIFE_AREAS.map((area) => {
                            const isActive = item.lifeArea === area;
                            return (
                              <Pressable
                                accessibilityLabel={`Set ${item.title} tag to ${TASK_LIFE_AREA_LABELS[area]}`}
                                accessibilityRole="button"
                                key={area}
                                onPress={() => updateTaskDraftLifeArea(item.id, area)}
                                style={[
                                  styles.lifeAreaChip,
                                  {
                                    backgroundColor: isActive
                                      ? TASK_LIFE_AREA_COLORS[area]
                                      : SURFACE_COLORS.input,
                                    borderColor: TASK_LIFE_AREA_COLORS[area]
                                  }
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.lifeAreaChipText,
                                    {
                                      color: isActive
                                        ? BRAND_COLORS.cream
                                        : TASK_LIFE_AREA_COLORS[area]
                                    }
                                  ]}
                                >
                                  {TASK_LIFE_AREA_LABELS[area]}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                        <View style={styles.dateEditor}>
                          <TextInput
                            accessibilityLabel={`Edit due date for ${item.title}`}
                            onChangeText={(value) => updateTaskDraftDueDate(item.id, value)}
                            placeholder="Due date (YYYY-MM-DD or Month)"
                            style={styles.dateInput}
                            value={item.dueDate ?? ''}
                          />
                          <View style={styles.lifeAreaRow}>
                            <Pressable
                              accessibilityLabel={`Set ${item.title} due date to today`}
                              accessibilityRole="button"
                              onPress={() => updateTaskDraftDueDate(item.id, todayDateKey)}
                              style={styles.dateQuickChip}
                            >
                              <Text style={styles.dateQuickChipText}>Today</Text>
                            </Pressable>
                            <Pressable
                              accessibilityLabel={`Set ${item.title} due date to tomorrow`}
                              accessibilityRole="button"
                              onPress={() => updateTaskDraftDueDate(item.id, tomorrowDateKey)}
                              style={styles.dateQuickChip}
                            >
                              <Text style={styles.dateQuickChipText}>Tomorrow</Text>
                            </Pressable>
                            <Pressable
                              accessibilityLabel={`Clear due date for ${item.title}`}
                              accessibilityRole="button"
                              onPress={() => updateTaskDraftDueDate(item.id, '')}
                              style={styles.dateQuickChip}
                            >
                              <Text style={styles.dateQuickChipText}>No date</Text>
                            </Pressable>
                          </View>
                        </View>
                      </>
                    ) : null}

                    {item.kind === 'grocery' ? (
                      <>
                        <Text style={styles.draftTitle}>{item.itemName}</Text>
                        <Text style={styles.draftMeta}>
                          Aisle: {item.category}
                          {item.isRecurring ? ' • Recurring' : ''}
                        </Text>
                      </>
                    ) : null}

                    {item.kind === 'schedule' ? (
                      <>
                        <Text style={styles.draftTitle}>{item.title}</Text>
                        <Text style={styles.draftMeta}>
                          {item.startTime} - {item.endTime}
                          {item.recurrenceRule ? ` • ${item.recurrenceRule}` : ''}
                        </Text>
                      </>
                    ) : null}

                    {item.kind === 'medicine' ? (
                      <>
                        <Text style={styles.draftTitle}>{item.medicineName}</Text>
                        <Text style={styles.draftMeta}>
                          {item.personName} • {item.dosage} • {item.times.join(', ')}
                        </Text>
                      </>
                    ) : null}
                  </View>
                ))}

                <Pressable
                  accessibilityLabel="Save sorted brain dump items"
                  accessibilityRole="button"
                  disabled={selectedCount === 0}
                  onPress={handleSaveSelected}
                  style={[
                    styles.saveAllButton,
                    selectedCount === 0 && styles.saveAllButtonDisabled
                  ]}
                >
                  <Text style={styles.saveAllButtonText}>
                    Save {selectedCount} {selectedCount === 1 ? 'item' : 'items'} to RemoteMom
                  </Text>
                </Pressable>
              </View>
            ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  assigneeBadge: {
    backgroundColor: BRAND_COLORS.sageTint,
    borderColor: BRAND_COLORS.sageBorder,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  assigneeBadgeText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600'
  },
  backdrop: {
    backgroundColor: BRAND_COLORS.backdrop,
    flex: 1,
    justifyContent: 'flex-end'
  },
  captureActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  checkIndicator: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 'auto'
  },
  childBadge: {
    backgroundColor: BRAND_COLORS.rustTint,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  childBadgeText: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600'
  },
  closeButton: {
    alignItems: 'center',
    borderColor: SURFACE_COLORS.border,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16
  },
  closeButtonText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 14,
    fontWeight: '600'
  },
  dateEditor: {
    gap: 6,
    marginTop: 6
  },
  dateInput: {
    backgroundColor: SURFACE_COLORS.input,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 10,
    borderWidth: 1,
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  dateQuickChip: {
    backgroundColor: BRAND_COLORS.cream,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5
  },
  dateQuickChipText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600'
  },
  draftCard: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    padding: 13
  },
  draftCardUnselected: {
    opacity: 0.48
  },
  draftHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6
  },
  draftMeta: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13
  },
  draftTitle: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  exampleButton: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16
  },
  exampleButtonText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 14,
    fontWeight: '600'
  },
  eyebrow: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.8,
    textTransform: 'uppercase'
  },
  helperText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    lineHeight: 20
  },
  includeToggle: {
    marginLeft: 'auto',
    paddingHorizontal: 6,
    paddingVertical: 4
  },
  kindBadge: {
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 3
  },
  kindBadgeText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase'
  },
  lifeAreaChip: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 5
  },
  lifeAreaChipText: {
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600'
  },
  lifeAreaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4
  },
  medicineNotice: {
    backgroundColor: BRAND_COLORS.rustTint,
    borderColor: BRAND_COLORS.rustBorder,
    borderRadius: 10,
    borderWidth: 1,
    padding: 10
  },
  medicineNoticeText: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    lineHeight: 18
  },
  previewHeading: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  previewSection: {
    gap: 10,
    marginTop: 6
  },
  saveAllButton: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.forest,
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  saveAllButtonDisabled: {
    opacity: 0.45
  },
  saveAllButtonText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  sheet: {
    backgroundColor: SURFACE_COLORS.background,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden'
  },
  sheetContent: {
    gap: 14,
    padding: 20
  },
  sheetHeader: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderBottomColor: SURFACE_COLORS.border,
    borderBottomWidth: 1,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
    padding: 16
  },
  sheetHeaderCopy: {
    flex: 1,
    gap: 2
  },
  sortButton: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.forest,
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  sortButtonText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  statusText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20
  },
  textArea: {
    backgroundColor: SURFACE_COLORS.input,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 12,
    borderWidth: 1,
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.body,
    fontSize: 16,
    minHeight: 108,
    padding: 12
  },
  title: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 20,
    fontWeight: '600'
  },
  voiceButton: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.rust,
    borderRadius: 999,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14
  },
  voiceButtonActive: {
    backgroundColor: BRAND_COLORS.forestDark
  },
  voiceButtonText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 15,
    fontWeight: '600'
  }
});
