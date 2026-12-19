import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

import { EmptyState } from '../components/EmptyState';
import {
  BRAND_COLORS,
  BRAND_FONTS,
  LIFE_AREA_COLORS,
  SURFACE_COLORS
} from '../constants/colors';
import type { ScheduleItem } from '../models/ScheduleItem';
import { useAppState } from '../state/AppState';
import { getSortMinutes } from '../utils/dateTime';
import { formatReminderLabel } from '../utils/reminders';

const COMPACT_HIT_SLOP = 10;

const SCHEDULE_TIME_PRESETS = [
  { label: 'School morning', startTime: '7:30 AM', endTime: '8:00 AM' },
  { label: 'Afternoon activity', startTime: '3:30 PM', endTime: '4:30 PM' },
  { label: 'Bedtime routine', startTime: '7:30 PM', endTime: '8:00 PM' }
];

function sortByStartTime(items: ScheduleItem[]) {
  return [...items].sort((leftItem, rightItem) => {
    const timeDifference =
      getSortMinutes(leftItem.startTime, 'morning') -
      getSortMinutes(rightItem.startTime, 'morning');

    return timeDifference || leftItem.startTime.localeCompare(rightItem.startTime);
  });
}

export function KidScreen() {
  const {
    addChild,
    addScheduleItem,
    children,
    deleteChild,
    deleteScheduleItem,
    renameChild,
    scheduleItems,
    updateScheduleItem
  } = useAppState();
  const [selectedFilterChildId, setSelectedFilterChildId] = useState<string>('all');
  const [selectedFormChildId, setSelectedFormChildId] = useState<string>(
    children[0]?.id ?? 'child-default'
  );
  const [isAddingChild, setIsAddingChild] = useState(false);
  const [newChildName, setNewChildName] = useState('');
  const [renamingChildId, setRenamingChildId] = useState<string | null>(null);
  const [renamingChildName, setRenamingChildName] = useState('');
  const [title, setTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [confirmingDeleteItemId, setConfirmingDeleteItemId] = useState<string | null>(null);

  const activeFilterChildId =
    selectedFilterChildId === 'all' || children.some((c) => c.id === selectedFilterChildId)
      ? selectedFilterChildId
      : 'all';

  const activeFormChildId = children.some((c) => c.id === selectedFormChildId)
    ? selectedFormChildId
    : children[0]?.id ?? 'child-default';

  const childNameById = useMemo(
    () => new Map(children.map((child) => [child.id, child.name])),
    [children]
  );

  const filteredScheduleItems = useMemo(() => {
    if (activeFilterChildId === 'all') {
      return scheduleItems;
    }

    return scheduleItems.filter(
      (item) => (item.childId ?? children[0]?.id) === activeFilterChildId
    );
  }, [activeFilterChildId, children, scheduleItems]);

  const sortedScheduleItems = useMemo(
    () => sortByStartTime(filteredScheduleItems),
    [filteredScheduleItems]
  );

  const resetForm = () => {
    setTitle('');
    setStartTime('');
    setEndTime('');
    setNotes('');
    setRecurring(false);
    setRecurrenceRule('');
    setEditingItemId(null);
    setConfirmingDeleteItemId(null);
  };

  const handleAddChild = () => {
    const created = addChild(newChildName);

    if (!created) {
      return;
    }

    setNewChildName('');
    setIsAddingChild(false);
    setSelectedFormChildId(created.id);
    setSelectedFilterChildId(created.id);
  };

  const handleSaveRenameChild = () => {
    if (!renamingChildId || !renamingChildName.trim()) {
      return;
    }

    renameChild(renamingChildId, renamingChildName);
    setRenamingChildId(null);
    setRenamingChildName('');
  };

  const handleSubmitScheduleItem = () => {
    const trimmedTitle = title.trim();
    const trimmedStartTime = startTime.trim();
    const trimmedEndTime = endTime.trim();
    const trimmedNotes = notes.trim();
    const trimmedRecurrenceRule = recurrenceRule.trim();

    if (!trimmedTitle || !trimmedStartTime || !trimmedEndTime) {
      return;
    }

    const scheduleInput = {
      title: trimmedTitle,
      childId: activeFormChildId,
      startTime: trimmedStartTime,
      endTime: trimmedEndTime,
      recurring,
      recurrenceRule: recurring ? trimmedRecurrenceRule || 'recurring' : null,
      notes: trimmedNotes || undefined
    };

    if (editingItemId) {
      updateScheduleItem(editingItemId, scheduleInput);
    } else {
      addScheduleItem(scheduleInput);
    }

    resetForm();
  };

  const startEditingScheduleItem = (item: ScheduleItem) => {
    setEditingItemId(item.id);
    setSelectedFormChildId(item.childId ?? children[0]?.id ?? 'child-default');
    setTitle(item.title);
    setStartTime(item.startTime);
    setEndTime(item.endTime);
    setNotes(item.notes ?? '');
    setRecurring(item.recurring);
    setRecurrenceRule(item.recurrenceRule ?? '');
    setConfirmingDeleteItemId(null);
  };

  const getScheduleTagLabel = (item: ScheduleItem) => {
    const childName = item.childId ? childNameById.get(item.childId) : undefined;

    if (children.length > 1 || (childName && childName !== 'Child')) {
      return childName ?? 'Kid';
    }

    return 'Kid';
  };

  const selectedChildForManage =
    activeFilterChildId !== 'all'
      ? children.find((child) => child.id === activeFilterChildId) ?? null
      : children.length === 1
        ? children[0]
        : null;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>{children.length > 1 ? 'Children' : 'Family schedule'}</Text>
        <Text style={styles.title}>Kid&apos;s Schedule</Text>
        <Text style={styles.summary}>
          {children.length} {children.length === 1 ? 'child' : 'children'} • {sortedScheduleItems.length}{' '}
          {sortedScheduleItems.length === 1 ? 'item' : 'items'}
        </Text>
      </View>

      <View style={styles.childrenBar}>
        <View style={styles.presetRow}>
          {children.length > 1 ? (
            <Pressable
              accessibilityLabel="Show all kids schedules"
              accessibilityRole="button"
              onPress={() => setSelectedFilterChildId('all')}
              style={[
                styles.presetButton,
                activeFilterChildId === 'all' && styles.presetButtonActive
              ]}
            >
              <Text
                style={[
                  styles.presetButtonText,
                  activeFilterChildId === 'all' && styles.presetButtonTextActive
                ]}
              >
                All kids
              </Text>
            </Pressable>
          ) : null}
          {children.map((child) => {
            const isSelected =
              children.length === 1 || activeFilterChildId === child.id;

            return (
              <Pressable
                accessibilityLabel={`Filter schedule for ${child.name}`}
                accessibilityRole="button"
                key={child.id}
                onPress={() => {
                  setSelectedFilterChildId(child.id);
                  setSelectedFormChildId(child.id);
                }}
                style={[styles.presetButton, isSelected && styles.presetButtonActive]}
              >
                <Text
                  style={[
                    styles.presetButtonText,
                    isSelected && styles.presetButtonTextActive
                  ]}
                >
                  {child.name}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            accessibilityLabel="Add another child"
            accessibilityRole="button"
            onPress={() => {
              setIsAddingChild((current) => !current);
              setRenamingChildId(null);
            }}
            style={styles.addChildChip}
          >
            <Text style={styles.addChildChipText}>+ Add child</Text>
          </Pressable>
        </View>

        {selectedChildForManage && !isAddingChild && !renamingChildId ? (
          <View style={styles.childManageRow}>
            <Pressable
              accessibilityLabel={`Rename ${selectedChildForManage.name}`}
              accessibilityRole="button"
              onPress={() => {
                setRenamingChildId(selectedChildForManage.id);
                setRenamingChildName(selectedChildForManage.name);
              }}
              style={styles.childManageButton}
            >
              <Text style={styles.childManageText}>
                Rename {selectedChildForManage.name}
              </Text>
            </Pressable>
            {children.length > 1 ? (
              <Pressable
                accessibilityLabel={`Remove ${selectedChildForManage.name}`}
                accessibilityRole="button"
                onPress={() => {
                  deleteChild(selectedChildForManage.id);
                  setSelectedFilterChildId('all');
                }}
                style={styles.childRemoveButton}
              >
                <Text style={styles.childRemoveText}>
                  Remove {selectedChildForManage.name}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {isAddingChild ? (
          <View style={styles.inlineChildForm}>
            <TextInput
              accessibilityLabel="New child name"
              onChangeText={setNewChildName}
              placeholder="Child's name (e.g., Emma)"
              style={styles.input}
              value={newChildName}
            />
            <View style={styles.itemActions}>
              <Pressable
                accessibilityLabel="Save new child"
                accessibilityRole="button"
                onPress={handleAddChild}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>Save Child</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Cancel adding child"
                accessibilityRole="button"
                onPress={() => {
                  setIsAddingChild(false);
                  setNewChildName('');
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {renamingChildId ? (
          <View style={styles.inlineChildForm}>
            <TextInput
              accessibilityLabel="Edit child name"
              onChangeText={setRenamingChildName}
              placeholder="Child's name"
              style={styles.input}
              value={renamingChildName}
            />
            <View style={styles.itemActions}>
              <Pressable
                accessibilityLabel="Save child name"
                accessibilityRole="button"
                onPress={handleSaveRenameChild}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>Save Name</Text>
              </Pressable>
              <Pressable
                accessibilityLabel="Cancel renaming child"
                accessibilityRole="button"
                onPress={() => {
                  setRenamingChildId(null);
                  setRenamingChildName('');
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      <View style={styles.form}>
        {children.length > 1 ? (
          <View style={styles.presetGroup}>
            <Text style={styles.presetLabel}>Which child</Text>
            <View style={styles.presetRow}>
              {children.map((child) => {
                const isSelected = activeFormChildId === child.id;

                return (
                  <Pressable
                    accessibilityLabel={`Assign schedule to ${child.name}`}
                    accessibilityRole="button"
                    key={child.id}
                    onPress={() => setSelectedFormChildId(child.id)}
                    style={[styles.presetButton, isSelected && styles.presetButtonActive]}
                  >
                    <Text
                      style={[
                        styles.presetButtonText,
                        isSelected && styles.presetButtonTextActive
                      ]}
                    >
                      {child.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
        <TextInput
          accessibilityLabel="Schedule title"
          onChangeText={setTitle}
          placeholder="Activity or school item"
          style={styles.input}
          value={title}
        />
        <View style={styles.timeRow}>
          <TextInput
            accessibilityLabel="Start time"
            onChangeText={setStartTime}
            placeholder="Start time"
            style={[styles.input, styles.timeInput]}
            value={startTime}
          />
          <TextInput
            accessibilityLabel="End time"
            onChangeText={setEndTime}
            placeholder="End time"
            style={[styles.input, styles.timeInput]}
            value={endTime}
          />
        </View>
        <View style={styles.presetGroup}>
          <Text style={styles.presetLabel}>Quick time</Text>
          <View style={styles.presetRow}>
            {SCHEDULE_TIME_PRESETS.map((preset) => {
              const isSelected =
                startTime === preset.startTime && endTime === preset.endTime;

              return (
                <Pressable
                  accessibilityLabel={`Use ${preset.label.toLowerCase()} time preset`}
                  accessibilityRole="button"
                  key={preset.label}
                  onPress={() => {
                    setStartTime(preset.startTime);
                    setEndTime(preset.endTime);
                  }}
                  style={[styles.presetButton, isSelected && styles.presetButtonActive]}
                >
                  <Text
                    style={[
                      styles.presetButtonText,
                      isSelected && styles.presetButtonTextActive
                    ]}
                  >
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <TextInput
          accessibilityLabel="Schedule notes"
          onChangeText={setNotes}
          placeholder="Notes"
          style={styles.input}
          value={notes}
        />
        <Pressable
          accessibilityLabel="Mark schedule item recurring"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: recurring }}
          hitSlop={COMPACT_HIT_SLOP}
          onPress={() => setRecurring((currentValue) => !currentValue)}
          style={[styles.recurringToggle, recurring && styles.recurringToggleActive]}
          testID="schedule-recurring-toggle"
        >
          <Text
            style={[
              styles.recurringToggleText,
              recurring && styles.recurringToggleTextActive
            ]}
          >
            {recurring ? 'Recurring activity' : 'Make recurring'}
          </Text>
        </Pressable>
        <TextInput
          accessibilityLabel="Recurrence rule"
          onChangeText={setRecurrenceRule}
          placeholder="Recurrence rule"
          style={styles.input}
          value={recurrenceRule}
        />
        <Pressable
          accessibilityRole="button"
          onPress={handleSubmitScheduleItem}
          style={styles.addButton}
        >
          <Text style={styles.addButtonText}>
            {editingItemId ? 'Save Schedule Item' : 'Add Schedule Item'}
          </Text>
        </Pressable>
        {editingItemId ? (
          <Pressable
            accessibilityLabel="Cancel schedule edit"
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.scheduleList}>
        {sortedScheduleItems.length === 0 ? (
          <EmptyState
            detail="Add school, pickup, practice, or routine items when they need to be visible."
            message="No child schedule items yet."
          />
        ) : null}
        {sortedScheduleItems.map((item) => (
          <View key={item.id} style={styles.scheduleCard}>
            <View style={styles.cardHeader}>
              <View style={styles.categoryTag}>
                <Text style={styles.categoryTagText}>{getScheduleTagLabel(item)}</Text>
              </View>
              {item.recurring ? <Text style={styles.recurringBadge}>Recurring</Text> : null}
            </View>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.timeText}>{item.startTime} - {item.endTime}</Text>
            {item.recurrenceRule ? (
              <Text style={styles.recurrenceText}>{item.recurrenceRule}</Text>
            ) : null}
            {item.notes ? <Text style={styles.notesText}>{item.notes}</Text> : null}
            <Text style={styles.reminderText}>{formatReminderLabel(item)}</Text>
            <View style={styles.itemActions}>
              {confirmingDeleteItemId === item.id ? (
                <>
                  <Pressable
                    accessibilityLabel={`Cancel delete ${item.title}`}
                    accessibilityRole="button"
                    onPress={() => setConfirmingDeleteItemId(null)}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel={`Confirm delete ${item.title}`}
                    accessibilityRole="button"
                    onPress={() => {
                      deleteScheduleItem(item.id);
                      setConfirmingDeleteItemId(null);
                    }}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteButtonText}>Confirm Delete</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    accessibilityLabel={`Edit ${item.title}`}
                    accessibilityRole="button"
                    onPress={() => startEditingScheduleItem(item)}
                    style={styles.secondaryButton}
                  >
                    <Text style={styles.secondaryButtonText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    accessibilityLabel={`Delete ${item.title}`}
                    accessibilityRole="button"
                    onPress={() => setConfirmingDeleteItemId(item.id)}
                    style={styles.deleteButton}
                  >
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  addButton: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.forest,
    borderRadius: 999,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center'
  },
  addButtonText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  addChildChip: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.rustTint,
    borderColor: BRAND_COLORS.rust,
    borderRadius: 999,
    borderStyle: 'dashed',
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  addChildChipText: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  childManageButton: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  childManageRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12
  },
  childManageText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline'
  },
  childRemoveButton: {
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 8,
    paddingVertical: 6
  },
  childRemoveText: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline'
  },
  childrenBar: {
    gap: 10
  },
  inlineChildForm: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    padding: 13
  },
  cancelButton: {
    alignItems: 'center',
    borderColor: SURFACE_COLORS.border,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center'
  },
  cancelButtonText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between'
  },
  categoryTag: {
    alignSelf: 'flex-start',
    backgroundColor: LIFE_AREA_COLORS.kid,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3
  },
  categoryTagText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase'
  },
  container: {
    backgroundColor: SURFACE_COLORS.background,
    flex: 1
  },
  deleteButton: {
    alignItems: 'center',
    borderColor: BRAND_COLORS.rust,
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  deleteButtonText: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  content: {
    gap: 18,
    paddingHorizontal: 20,
    paddingVertical: 24
  },
  eyebrow: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
    textTransform: 'uppercase'
  },
  form: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 15
  },
  header: {
    gap: 6
  },
  input: {
    backgroundColor: SURFACE_COLORS.input,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 10,
    borderWidth: 1,
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.body,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 12
  },
  itemActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  itemTitle: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 17,
    fontWeight: '600'
  },
  notesText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14
  },
  recurrenceText: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    fontWeight: '600'
  },
  presetButton: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.input,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 9
  },
  presetButtonActive: {
    backgroundColor: LIFE_AREA_COLORS.kid,
    borderColor: LIFE_AREA_COLORS.kid
  },
  presetButtonText: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  presetButtonTextActive: {
    color: BRAND_COLORS.cream
  },
  presetGroup: {
    gap: 8
  },
  presetLabel: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  reminderText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    fontWeight: '600'
  },
  recurringBadge: {
    color: LIFE_AREA_COLORS.health,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  recurringToggle: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderColor: LIFE_AREA_COLORS.kid,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  recurringToggleActive: {
    backgroundColor: LIFE_AREA_COLORS.kid
  },
  recurringToggleText: {
    color: LIFE_AREA_COLORS.kid,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 14,
    fontWeight: '600'
  },
  recurringToggleTextActive: {
    color: BRAND_COLORS.cream
  },
  scheduleCard: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 15
  },
  scheduleList: {
    gap: 10
  },
  secondaryButton: {
    alignItems: 'center',
    borderColor: BRAND_COLORS.forest,
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  secondaryButtonText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  summary: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 15
  },
  timeInput: {
    flex: 1
  },
  timeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  timeText: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    fontWeight: '700'
  },
  title: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.3
  }
});
