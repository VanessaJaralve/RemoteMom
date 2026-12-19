import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BRAND_COLORS, BRAND_FONTS, SURFACE_COLORS } from '../constants/colors';

type EmptyStateProps = {
  message: string;
  detail: string;
};

export function EmptyState({ message, detail }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.message}>{message}</Text>
      <Text style={styles.detail}>{detail}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: SURFACE_COLORS.card,
    borderColor: SURFACE_COLORS.border,
    borderRadius: 14,
    borderWidth: 1,
    gap: 6,
    padding: 15
  },
  detail: {
    color: SURFACE_COLORS.muted,
    fontFamily: BRAND_FONTS.body,
    fontSize: 14,
    lineHeight: 20
  },
  message: {
    color: BRAND_COLORS.forest,
    fontFamily: BRAND_FONTS.heading,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22
  }
});
