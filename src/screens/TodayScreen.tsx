import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BrainDumpModal } from '../components/BrainDumpModal';
import { EmptyState } from '../components/EmptyState';
import {
  BRAND_COLORS,
  BRAND_FONTS,
  LIFE_AREA_COLORS,
  SURFACE_COLORS
} from '../constants/colors';
import type { Child } from '../models/Child';
import type { GroceryItem } from '../models/GroceryItem';
import type { Medicine } from '../models/Medicine';
import type { MedicineDoseLog } from '../models/MedicineDoseLog';
import type { ScheduleItem } from '../models/ScheduleItem';
import type { Task, TaskLifeArea } from '../models/Task';
import { useAppState } from '../state/AppState';
import {
  classifyDueDate,
  getLocalDateKey,
  getSortMinutes,
  parseTimeToMinutes
} from '../utils/dateTime';
import { findMedicineDoseLog } from '../utils/medicineDoseLogs';

type TodayLifeArea = TaskLifeArea | 'health';

type TimelineItem = {
  id: string;
  lifeArea: TodayLifeArea;
  label: string;
  priority: 'urgent' | 'overdue' | 'normal';
  isFuture?: boolean;
  title: string;
  detail: string;
  time: string;
  sortMinutes: number;
  action?: {
    accessibilityLabel: string;
    label: string;
    scheduledTime?: string;
    sourceId: string;
    type: 'task' | 'grocery' | 'medicine';
  };
};

const LIFE_AREA_LABELS: Record<TodayLifeArea, string> = {
  work: 'Work',
  kid: 'Kid',
  household: 'Household',
  self: 'Health',
  health: 'Health'
};

const LIFE_AREA_TAG_COLORS: Record<TodayLifeArea, string> = {
  work: LIFE_AREA_COLORS.work,
  kid: LIFE_AREA_COLORS.kid,
  household: LIFE_AREA_COLORS.household,
  self: LIFE_AREA_COLORS.health,
  health: LIFE_AREA_COLORS.health
};

const LEGEND_LIFE_AREAS: TodayLifeArea[] = ['work', 'kid', 'household', 'health'];

type TimelineSource = {
  children: Child[];
  tasks: Task[];
  groceryItems: GroceryItem[];
  scheduleItems: ScheduleItem[];
  medicines: Medicine[];
  medicineDoseLogs: MedicineDoseLog[];
};

type TimelineSection = {
  label: string;
  timeRange: string;
  items: TimelineItem[];
};

function sortTimelineItems(items: TimelineItem[]) {
  return [...items].sort((first, second) => first.sortMinutes - second.sortMinutes);
}

function buildTimelineItems(
  {
    children,
    tasks,
    groceryItems,
    scheduleItems,
    medicines,
    medicineDoseLogs
  }: TimelineSource,
  now = new Date()
): TimelineItem[] {
  const today = getLocalDateKey(now);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const childNameById = new Map(children.map((child) => [child.id, child.name]));
  const medicineItems = medicines.flatMap((medicine) =>
    medicine.times.map((time) => {
      const sortMinutes = getSortMinutes(time, 'morning');
      const scheduledMinutes = parseTimeToMinutes(time);
      const doseLog = findMedicineDoseLog(medicineDoseLogs, medicine.id, time, today);
      const isOverdue =
        !doseLog && scheduledMinutes !== null && scheduledMinutes < currentMinutes;

      return {
        id: `${medicine.id}-${time}`,
        lifeArea: 'health' as const,
        label: LIFE_AREA_LABELS.health,
        priority: isOverdue ? ('overdue' as const) : ('normal' as const),
        title: medicine.medicineName,
        detail: `${medicine.personName} • ${medicine.dosage}${doseLog ? ` • Taken today: ${doseLog.takenAt}` : ''}`,
        time,
        sortMinutes,
        action: doseLog
          ? undefined
          : {
              accessibilityLabel: `Mark ${medicine.medicineName} ${time} taken from Today`,
              label: 'Mark taken',
              scheduledTime: time,
              sourceId: medicine.id,
              type: 'medicine' as const
            }
      };
    })
  );

  const childScheduleItems = scheduleItems.map((item) => {
    const childName = item.childId ? childNameById.get(item.childId) : undefined;
    const showChildName = Boolean(
      childName && (children.length > 1 || childName !== 'Child')
    );

    return {
      id: item.id,
      lifeArea: 'kid' as const,
      label: LIFE_AREA_LABELS.kid,
      priority: 'normal' as const,
      title: item.title,
      detail: `${showChildName ? `${childName} • ` : ''}${item.startTime} - ${item.endTime}${item.notes ? ` • ${item.notes}` : ''}`,
      time: item.startTime,
      sortMinutes: getSortMinutes(item.startTime, 'morning')
    };
  });

  const taskItems = tasks
    .filter((task) => !task.isDone)
    .map((task) => {
      const dueDateStatus = classifyDueDate(task.dueDate, now);
      const baseDetail = task.dueDate ? `Due ${task.dueDate}` : 'Open to-do';

      return {
        id: task.id,
        lifeArea: task.lifeArea,
        label: LIFE_AREA_LABELS[task.lifeArea],
        priority:
          dueDateStatus === 'overdue'
            ? ('overdue' as const)
            : dueDateStatus === 'today'
              ? ('urgent' as const)
              : ('normal' as const),
        isFuture: dueDateStatus === 'future',
        title: task.title,
        detail: task.assignedTo ? `${baseDetail} • For ${task.assignedTo}` : baseDetail,
        time: task.dueDate ?? 'Today',
        sortMinutes: task.dueDate
          ? getSortMinutes(task.dueDate, 'evening')
          : getSortMinutes('Today', 'morning'),
        action: {
          accessibilityLabel: `Mark ${task.title} done from Today`,
          label: 'Mark done',
          sourceId: task.id,
          type: 'task' as const
        }
      };
    });

  const recurringGroceryItems = groceryItems
    .filter((item) => !item.isChecked && item.isRecurring)
    .map((item) => ({
      id: item.id,
      lifeArea: 'household' as const,
      label: LIFE_AREA_LABELS.household,
      priority: 'urgent' as const,
      title: item.itemName,
      detail: `${item.category} • Recurring grocery item`,
      time: '5:30 PM',
      sortMinutes: getSortMinutes('5:30 PM', 'evening'),
      action: {
        accessibilityLabel: `Check ${item.itemName} from Today`,
        label: 'Check item',
        sourceId: item.id,
        type: 'grocery' as const
      }
    }));

  return sortTimelineItems([
    ...medicineItems,
    ...childScheduleItems,
    ...taskItems,
    ...recurringGroceryItems
  ]);
}

function buildTimelineSections(timelineItems: TimelineItem[]): TimelineSection[] {
  const todayItems = timelineItems.filter((item) => !item.isFuture);
  const futureItems = timelineItems.filter((item) => item.isFuture);
  const morningItems = todayItems.filter((item) => item.sortMinutes < 12 * 60);
  const eveningItems = todayItems.filter((item) => item.sortMinutes >= 12 * 60);

  const sections: TimelineSection[] = [
    {
      label: 'Morning',
      timeRange: '6:00 AM - 12:00 PM',
      items: morningItems
    },
    {
      label: 'Evening',
      timeRange: '12:00 PM - 10:00 PM',
      items: eveningItems
    }
  ];

  if (futureItems.length > 0) {
    sections.push({
      label: 'Coming up later',
      timeRange: 'Future dates & months',
      items: futureItems
    });
  }

  return sections;
}

export function TodayScreen() {
  const {
    children,
    groceryItems,
    markMedicineTaken,
    medicineDoseLogs,
    medicines,
    scheduleItems,
    tasks,
    toggleGroceryItemChecked,
    toggleTaskDone
  } = useAppState();
  const [isBrainDumpOpen, setIsBrainDumpOpen] = useState(false);
  const [lastSavedBrainDumpMessage, setLastSavedBrainDumpMessage] = useState<string | null>(null);
  const timelineItems = useMemo(
    () =>
      buildTimelineItems({
        children,
        tasks,
        groceryItems,
        scheduleItems,
        medicines,
        medicineDoseLogs
      }),
    [children, groceryItems, medicineDoseLogs, medicines, scheduleItems, tasks]
  );
  const timelineSections = useMemo(() => buildTimelineSections(timelineItems), [timelineItems]);
  const urgentCount = timelineItems.filter((item) => item.priority === 'urgent').length;
  const overdueCount = timelineItems.filter((item) => item.priority === 'overdue').length;
  const nextUpCount = Math.min(3, timelineItems.length);

  const handleTimelineAction = (action: TimelineItem['action']) => {
    if (!action) {
      return;
    }

    if (action.type === 'task') {
      toggleTaskDone(action.sourceId);
      return;
    }

    if (action.type === 'grocery') {
      toggleGroceryItemChecked(action.sourceId);
      return;
    }

    if (action.scheduledTime) {
      markMedicineTaken(action.sourceId, action.scheduledTime);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      style={styles.container}
    >
      <View style={styles.brandPanel}>
        <View style={styles.brandAccentBar} />
        <View style={styles.brandCopy}>
          <View style={styles.brandWordmarkRow}>
            <Text style={styles.brandName}>RemoteMom</Text>
            <Text style={styles.brandSublabel}>DAILY APP</Text>
          </View>
          <Text style={styles.brandPromise}>
            Manage the day without carrying it all in your head.
          </Text>
        </View>
      </View>

      <View style={styles.header}>
        <Text style={styles.eyebrow}>Today</Text>
        <Text style={styles.title}>Daily command center</Text>
        <Text style={styles.summary}>
          {timelineItems.length} items across work, child, health, and household.
        </Text>
      </View>

      <View style={styles.brainDumpPanel}>
        <View style={styles.brainDumpCopy}>
          <Text style={styles.brainDumpTitle}>1-Tap Voice Brain Dump</Text>
          <Text style={styles.brainDumpText}>
            Unload tasks, partner reminders, groceries, and kid schedules all at once.
          </Text>
        </View>
        <Pressable
          accessibilityLabel="Open 1-Tap Voice Brain Dump"
          accessibilityRole="button"
          onPress={() => {
            setLastSavedBrainDumpMessage(null);
            setIsBrainDumpOpen(true);
          }}
          style={({ pressed }) => [
            styles.brainDumpButton,
            pressed ? styles.actionButtonPressed : null
          ]}
        >
          <Text style={styles.brainDumpButtonText}>Brain Dump</Text>
        </Pressable>
      </View>

      {lastSavedBrainDumpMessage ? (
        <View style={styles.brainDumpBanner}>
          <Text style={styles.brainDumpBannerText}>{lastSavedBrainDumpMessage}</Text>
        </View>
      ) : null}

      <BrainDumpModal
        onClose={() => setIsBrainDumpOpen(false)}
        onSaved={(count) =>
          setLastSavedBrainDumpMessage(
            `Sorted ${count} ${count === 1 ? 'item' : 'items'} out of your head and into RemoteMom.`
          )
        }
        visible={isBrainDumpOpen}
      />

      <View style={styles.priorityStrip}>
        <View style={styles.priorityItem}>
          <Text style={[styles.priorityCount, styles.urgentText]}>{urgentCount}</Text>
          <Text style={styles.priorityLabel}>Urgent</Text>
        </View>
        <View style={styles.priorityDivider} />
        <View style={styles.priorityItem}>
          <Text style={[styles.priorityCount, styles.overdueText]}>{overdueCount}</Text>
          <Text style={styles.priorityLabel}>Overdue</Text>
        </View>
        <View style={styles.priorityDivider} />
        <View style={styles.priorityItem}>
          <Text style={[styles.priorityCount, styles.nextUpText]}>{nextUpCount}</Text>
          <Text style={styles.priorityLabel}>Next up</Text>
        </View>
      </View>

      {timelineItems.length === 0 ? (
        <EmptyState
          detail="Nothing urgent, overdue, or scheduled is waiting in the daily view."
          message="Nothing needs attention right now."
        />
      ) : (
        <>
          <View style={styles.timeline}>
            {timelineSections.map((section) => (
              <View key={section.label} style={styles.timelineSection}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>{section.label}</Text>
                  <Text style={styles.sectionTime}>{section.timeRange}</Text>
                </View>

                {section.items.length > 0 ? (
                  section.items.map((item) => (
                    <View key={item.id} style={styles.timelineRow}>
                      <Text style={styles.timelineTime}>{item.time}</Text>
                      <View
                        style={[
                          styles.timelineDot,
                          { backgroundColor: LIFE_AREA_TAG_COLORS[item.lifeArea] }
                        ]}
                      />
                      <View style={styles.timelineCard}>
                        <View style={styles.cardHeader}>
                          <View
                            style={[
                              styles.lifeAreaTag,
                              { backgroundColor: LIFE_AREA_TAG_COLORS[item.lifeArea] }
                            ]}
                          >
                            <Text style={styles.lifeAreaTagText}>{item.label}</Text>
                          </View>
                          <Text
                            style={[
                              styles.priorityBadge,
                              item.priority === 'urgent' ? styles.urgentBadge : null,
                              item.priority === 'overdue' ? styles.overdueBadge : null
                            ]}
                          >
                            {item.priority === 'normal'
                              ? 'Planned'
                              : item.priority === 'urgent'
                                ? 'Urgent'
                                : 'Overdue'}
                          </Text>
                        </View>
                        <Text style={styles.itemTitle}>{item.title}</Text>
                        <Text style={styles.itemDetail}>{item.detail}</Text>
                        {item.action ? (
                          <Pressable
                            accessibilityLabel={item.action.accessibilityLabel}
                            accessibilityRole="button"
                            onPress={() => handleTimelineAction(item.action)}
                            style={({ pressed }) => [
                              styles.actionButton,
                              pressed ? styles.actionButtonPressed : null
                            ]}
                          >
                            <Text style={styles.actionButtonText}>{item.action.label}</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>No planned items in this part of the day.</Text>
                )}
              </View>
            ))}
          </View>

          <View style={styles.focusPanel}>
            <View style={styles.focusIcon}>
              <Text style={styles.focusIconText}>*</Text>
            </View>
            <View style={styles.focusCopy}>
              <Text style={styles.focusTitle}>Focus for today</Text>
              <Text style={styles.focusText}>
                Stay ahead of {urgentCount} urgent item{urgentCount === 1 ? '' : 's'} and close the
                day with the child and health routines visible.
              </Text>
            </View>
          </View>
        </>
      )}

      <View style={styles.areaLegend}>
        {LEGEND_LIFE_AREAS.map((lifeArea) => (
          <View key={lifeArea} style={styles.legendItem}>
            <View
              style={[
                styles.legendSwatch,
                { backgroundColor: LIFE_AREA_TAG_COLORS[lifeArea] }
              ]}
            />
            <Text style={styles.legendText}>{LIFE_AREA_LABELS[lifeArea]}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  actionButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: BRAND_COLORS.sageTint,
    borderColor: BRAND_COLORS.sageBorder,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  actionButtonPressed: {
    opacity: 0.72
  },
  actionButtonText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  areaLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  brainDumpBanner: {
    backgroundColor: BRAND_COLORS.sageTint,
    borderColor: BRAND_COLORS.sageBorder,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  brainDumpBannerText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    fontWeight: '600'
  },
  brainDumpButton: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.forest,
    borderRadius: 999,
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  brainDumpButtonText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 14,
    fontWeight: '600'
  },
  brainDumpCopy: {
    flex: 1,
    gap: 3
  },
  brainDumpPanel: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.sageTint,
    borderColor: BRAND_COLORS.sage,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 15
  },
  brainDumpText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    lineHeight: 19
  },
  brainDumpTitle: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  brandAccentBar: {
    backgroundColor: BRAND_COLORS.terracotta,
    borderRadius: 999,
    height: 3,
    marginBottom: 8,
    width: 40
  },
  brandCopy: {
    gap: 4
  },
  brandName: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.script,
    fontSize: 32,
    fontWeight: '400',
    letterSpacing: 0,
    lineHeight: 36
  },
  brandPanel: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  brandPromise: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20
  },
  brandSublabel: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2.2,
    textTransform: 'uppercase'
  },
  brandWordmarkRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  cardHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between'
  },
  container: {
    backgroundColor: SURFACE_COLORS.background,
    flex: 1
  },
  content: {
    gap: 18,
    paddingHorizontal: 20,
    paddingVertical: 24
  },
  emptyText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    lineHeight: 20
  },
  eyebrow: {
    color: BRAND_COLORS.rust,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 2,
    textTransform: 'uppercase'
  },
  focusCopy: {
    flex: 1,
    gap: 4
  },
  focusIcon: {
    alignItems: 'center',
    backgroundColor: BRAND_COLORS.sage,
    borderRadius: 12,
    height: 44,
    justifyContent: 'center',
    width: 44
  },
  focusIconText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 22,
    fontWeight: '700'
  },
  focusPanel: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14
  },
  focusText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    lineHeight: 20
  },
  focusTitle: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  header: {
    gap: 6
  },
  itemDetail: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    lineHeight: 20
  },
  itemTitle: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22
  },
  legendItem: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7
  },
  legendSwatch: {
    borderRadius: 5,
    height: 10,
    width: 10
  },
  legendText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600'
  },
  lifeAreaTag: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3
  },
  lifeAreaTagText: {
    color: BRAND_COLORS.cream,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase'
  },
  nextUpText: {
    color: BRAND_COLORS.forest
  },
  overdueBadge: {
    backgroundColor: BRAND_COLORS.rustTint,
    color: BRAND_COLORS.rust
  },
  overdueText: {
    color: BRAND_COLORS.rust
  },
  priorityBadge: {
    backgroundColor: BRAND_COLORS.sageTint,
    borderRadius: 999,
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600',
    overflow: 'hidden',
    paddingHorizontal: 10,
    paddingVertical: 3,
    textTransform: 'capitalize'
  },
  priorityCount: {
    fontFamily: BRAND_FONTS.heading,
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 28
  },
  priorityDivider: {
    backgroundColor: SURFACE_COLORS.border,
    height: 52,
    width: 1
  },
  priorityItem: {
    alignItems: 'center',
    flex: 1,
    gap: 4
  },
  priorityLabel: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 12,
    fontWeight: '600'
  },
  priorityStrip: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 14
  },
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  sectionTime: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    fontWeight: '600'
  },
  sectionTitle: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 18,
    fontWeight: '600'
  },
  summary: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 15,
    lineHeight: 21
  },
  timeline: {
    gap: 18
  },
  timelineCard: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    gap: 8,
    padding: 14
  },
  timelineDot: {
    borderRadius: 5,
    height: 10,
    marginTop: 18,
    width: 10
  },
  timelineRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8
  },
  timelineSection: {
    gap: 10
  },
  timelineTime: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 20,
    paddingTop: 13,
    width: 58
  },
  title: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.3,
    lineHeight: 34
  },
  urgentBadge: {
    backgroundColor: BRAND_COLORS.rustTint,
    color: BRAND_COLORS.rust
  },
  urgentText: {
    color: BRAND_COLORS.rust
  }
});
