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
import type { GroceryItem } from '../models/GroceryItem';
import { useAppState } from '../state/AppState';
import { formatReminderLabel } from '../utils/reminders';

type GrocerySection = {
  category: string;
  items: GroceryItem[];
};

const COMPACT_HIT_SLOP = 10;

const GROCERY_CATEGORY_OPTIONS = [
  'produce',
  'dairy',
  'bakery',
  'pantry',
  'frozen',
  'household'
];

function normalizeCategory(category: string) {
  return category.trim().toLowerCase();
}

function groupItemsByCategory(items: GroceryItem[]): GrocerySection[] {
  const groupedItems = items.reduce<Record<string, GroceryItem[]>>((groups, item) => {
    const category = normalizeCategory(item.category);
    return {
      ...groups,
      [category]: [...(groups[category] ?? []), item]
    };
  }, {});

  return Object.keys(groupedItems)
    .sort((leftCategory, rightCategory) => leftCategory.localeCompare(rightCategory))
    .map((category) => ({
      category,
      items: groupedItems[category].sort((leftItem, rightItem) =>
        leftItem.itemName.localeCompare(rightItem.itemName)
      )
    }));
}

export function GroceryScreen() {
  const {
    addGroceryItem,
    deleteGroceryItem,
    groceryItems,
    toggleGroceryItemChecked,
    updateGroceryItem
  } = useAppState();
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [confirmingDeleteItemId, setConfirmingDeleteItemId] = useState<string | null>(null);

  const grocerySections = useMemo(() => groupItemsByCategory(groceryItems), [groceryItems]);
  const remainingCount = useMemo(
    () => groceryItems.filter((item) => !item.isChecked).length,
    [groceryItems]
  );

  const resetForm = () => {
    setItemName('');
    setCategory('');
    setIsRecurring(false);
    setEditingItemId(null);
    setConfirmingDeleteItemId(null);
  };

  const handleSubmitItem = () => {
    const trimmedItemName = itemName.trim();
    const trimmedCategory = normalizeCategory(category);

    if (!trimmedItemName || !trimmedCategory) {
      return;
    }

    const groceryInput = {
      itemName: trimmedItemName,
      category: trimmedCategory,
      isRecurring
    };

    if (editingItemId) {
      updateGroceryItem(editingItemId, groceryInput);
    } else {
      addGroceryItem(groceryInput);
    }

    resetForm();
  };

  const startEditingItem = (item: GroceryItem) => {
    setEditingItemId(item.id);
    setItemName(item.itemName);
    setCategory(item.category);
    setIsRecurring(item.isRecurring);
    setConfirmingDeleteItemId(null);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      style={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Household</Text>
        <Text style={styles.title}>Grocery List</Text>
        <Text style={styles.summary}>
          {remainingCount} unchecked {remainingCount === 1 ? 'item' : 'items'}
        </Text>
      </View>

      <View style={styles.form}>
        <TextInput
          accessibilityLabel="Grocery item name"
          onChangeText={setItemName}
          placeholder="Item name"
          style={styles.input}
          value={itemName}
        />
        <TextInput
          accessibilityLabel="Grocery category"
          onChangeText={setCategory}
          placeholder="Category or aisle"
          style={styles.input}
          value={category}
        />
        <View style={styles.categorySelector}>
          <Text style={styles.categorySelectorLabel}>Quick category</Text>
          <View style={styles.categoryOptionRow}>
            {GROCERY_CATEGORY_OPTIONS.map((categoryOption) => {
              const isSelected = normalizeCategory(category) === categoryOption;

              return (
                <Pressable
                  accessibilityLabel={`Select ${categoryOption} grocery category`}
                  accessibilityRole="button"
                  key={categoryOption}
                  onPress={() => setCategory(categoryOption)}
                  style={[
                    styles.categoryOption,
                    isSelected && styles.categoryOptionSelected
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryOptionText,
                      isSelected && styles.categoryOptionTextSelected
                    ]}
                  >
                    {categoryOption}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Pressable
          accessibilityLabel="Mark item recurring"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: isRecurring }}
          hitSlop={COMPACT_HIT_SLOP}
          onPress={() => setIsRecurring((currentValue) => !currentValue)}
          style={[styles.recurringToggle, isRecurring && styles.recurringToggleActive]}
          testID="grocery-recurring-toggle"
        >
          <Text
            style={[
              styles.recurringToggleText,
              isRecurring && styles.recurringToggleTextActive
            ]}
          >
            {isRecurring ? 'Recurring item' : 'Make recurring'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={handleSubmitItem}
          style={styles.addButton}
        >
          <Text style={styles.addButtonText}>
            {editingItemId ? 'Save Grocery Item' : 'Add Grocery Item'}
          </Text>
        </Pressable>
        {editingItemId ? (
          <Pressable
            accessibilityLabel="Cancel grocery edit"
            accessibilityRole="button"
            onPress={resetForm}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.sections}>
        {groceryItems.length === 0 ? (
          <EmptyState
            detail="Add staples, errands, or recurring items when the next shop starts to form."
            message="Your grocery list is clear."
          />
        ) : null}
        {grocerySections.map((section) => (
          <View key={section.category} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.category}</Text>
            <View style={styles.itemList}>
              {section.items.map((item) => (
                <View key={item.id} style={styles.itemCard}>
                  <View style={styles.itemMainRow}>
                    <Pressable
                      accessibilityLabel={`${item.isChecked ? 'Uncheck' : 'Check'} ${item.itemName}`}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: item.isChecked }}
                      hitSlop={COMPACT_HIT_SLOP}
                      onPress={() => toggleGroceryItemChecked(item.id)}
                      style={[styles.checkbox, item.isChecked && styles.checkboxChecked]}
                    >
                      <Text style={styles.checkboxText}>{item.isChecked ? '✓' : ''}</Text>
                    </Pressable>

                    <View style={styles.itemBody}>
                      <Text style={[styles.itemName, item.isChecked && styles.itemNameChecked]}>
                        {item.itemName}
                      </Text>
                      <View style={styles.itemMeta}>
                        {item.isRecurring ? (
                          <View style={styles.recurringBadge}>
                            <Text style={styles.recurringBadgeText}>Recurring</Text>
                          </View>
                        ) : null}
                        {item.isChecked ? <Text style={styles.checkedText}>Checked</Text> : null}
                      </View>
                      <Text style={styles.reminderText}>{formatReminderLabel(item)}</Text>
                    </View>
                  </View>
                  <View style={styles.itemActions}>
                    {confirmingDeleteItemId === item.id ? (
                      <>
                        <Pressable
                          accessibilityLabel={`Cancel delete ${item.itemName}`}
                          accessibilityRole="button"
                          onPress={() => setConfirmingDeleteItemId(null)}
                          style={styles.secondaryButton}
                        >
                          <Text style={styles.secondaryButtonText}>Cancel</Text>
                        </Pressable>
                        <Pressable
                          accessibilityLabel={`Confirm delete ${item.itemName}`}
                          accessibilityRole="button"
                          onPress={() => {
                            deleteGroceryItem(item.id);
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
                          accessibilityLabel={`Edit ${item.itemName}`}
                          accessibilityRole="button"
                          onPress={() => startEditingItem(item)}
                          style={styles.secondaryButton}
                        >
                          <Text style={styles.secondaryButtonText}>Edit</Text>
                        </Pressable>
                        <Pressable
                          accessibilityLabel={`Delete ${item.itemName}`}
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
  checkbox: {
    alignItems: 'center',
    borderColor: SURFACE_COLORS.muted,
    borderRadius: 6,
    borderWidth: 2,
    height: 26,
    justifyContent: 'center',
    width: 26
  },
  checkboxChecked: {
    backgroundColor: BRAND_COLORS.forest,
    borderColor: BRAND_COLORS.forest
  },
  checkboxText: {
    color: BRAND_COLORS.cream,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18
  },
  categoryOption: {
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
  categoryOptionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  categoryOptionSelected: {
    backgroundColor: BRAND_COLORS.forest,
    borderColor: BRAND_COLORS.forest
  },
  categoryOptionText: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'lowercase'
  },
  categoryOptionTextSelected: {
    color: BRAND_COLORS.cream
  },
  categorySelector: {
    gap: 8
  },
  categorySelectorLabel: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 13,
    fontWeight: '600'
  },
  checkedText: {
    color: LIFE_AREA_COLORS.health,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    fontWeight: '600'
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
  container: {
    backgroundColor: SURFACE_COLORS.background,
    flex: 1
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
  itemBody: {
    flex: 1,
    gap: 6
  },
  itemActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  itemList: {
    gap: 8
  },
  itemMeta: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8
  },
  itemName: {
    color: SURFACE_COLORS.text,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600'
  },
  itemNameChecked: {
    color: SURFACE_COLORS.muted,
    textDecorationLine: 'line-through'
  },
  itemCard: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 13
  },
  itemMainRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12
  },
  recurringBadge: {
    backgroundColor: BRAND_COLORS.sage,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3
  },
  recurringBadgeText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase'
  },
  recurringToggle: {
    alignItems: 'center',
    backgroundColor: SURFACE_COLORS.card,
    borderColor: BRAND_COLORS.forest,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  recurringToggleActive: {
    backgroundColor: BRAND_COLORS.forest
  },
  recurringToggleText: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 14,
    fontWeight: '600'
  },
  recurringToggleTextActive: {
    color: BRAND_COLORS.cream
  },
  reminderText: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 13,
    fontWeight: '600'
  },
  section: {
    gap: 8
  },
  sectionTitle: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'lowercase'
  },
  sections: {
    gap: 16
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
  title: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 28,
    fontWeight: '600',
    letterSpacing: -0.3
  }
});
