import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet, Text, View } from 'react-native';

import {
  BRAND_COLORS,
  BRAND_FONTS,
  LIFE_AREA_COLORS,
  SURFACE_COLORS
} from './src/constants/colors';
import { GroceryScreen } from './src/screens/GroceryScreen';
import { HealthScreen } from './src/screens/HealthScreen';
import { KidScreen } from './src/screens/KidScreen';
import { MoreScreen } from './src/screens/MoreScreen';
import { TodayScreen } from './src/screens/TodayScreen';
import { TodosScreen } from './src/screens/TodosScreen';
import { AppStateProvider } from './src/state/AppState';

type RootTabParamList = {
  Today: undefined;
  Health: undefined;
  Kid: undefined;
  Grocery: undefined;
  'To-Dos': undefined;
  More: undefined;
};

const Tab = createBottomTabNavigator<RootTabParamList>();

const TAB_ICON_LABELS: Record<keyof RootTabParamList, string> = {
  Today: 'T',
  Health: 'H',
  Kid: 'K',
  Grocery: 'G',
  'To-Dos': '✓',
  More: 'M'
};

const TAB_COLORS: Record<keyof RootTabParamList, string> = {
  Today: LIFE_AREA_COLORS.work,
  Health: LIFE_AREA_COLORS.health,
  Kid: LIFE_AREA_COLORS.kid,
  Grocery: LIFE_AREA_COLORS.household,
  'To-Dos': LIFE_AREA_COLORS.work,
  More: LIFE_AREA_COLORS.work
};

const VALID_TABS: ReadonlyArray<keyof RootTabParamList> = [
  'Today',
  'Health',
  'Kid',
  'Grocery',
  'To-Dos',
  'More'
];

function getInitialWebTab(): keyof RootTabParamList {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return 'Today';
  }
  const requested = new URLSearchParams(window.location.search).get('tab');
  if (requested && VALID_TABS.includes(requested as keyof RootTabParamList)) {
    return requested as keyof RootTabParamList;
  }
  return 'Today';
}

export default function App() {
  const isWeb = Platform.OS === 'web';
  const initialRouteName = getInitialWebTab();

  return (
    <View style={isWeb ? styles.webOuter : styles.nativeOuter}>
      <View style={isWeb ? styles.webShell : styles.nativeOuter}>
        <AppStateProvider>
          <NavigationContainer>
            <Tab.Navigator
              initialRouteName={initialRouteName}
              screenOptions={({ route }) => ({
                headerStyle: {
                  backgroundColor: SURFACE_COLORS.card,
                  borderBottomColor: SURFACE_COLORS.border,
                  borderBottomWidth: 1
                },
                headerTitleStyle: {
                  color: BRAND_COLORS.forest,
                  fontFamily: BRAND_FONTS.heading,
                  fontSize: 19,
                  fontWeight: '600'
                },
                tabBarActiveTintColor: TAB_COLORS[route.name],
                tabBarInactiveTintColor: SURFACE_COLORS.muted,
                tabBarLabelStyle: {
                  fontFamily: BRAND_FONTS.heading,
                  fontSize: 11,
                  fontWeight: '600'
                },
                tabBarStyle: {
                  backgroundColor: SURFACE_COLORS.card,
                  borderTopColor: SURFACE_COLORS.border
                },
                tabBarIcon: ({ color }) => (
                  <Text
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                    style={{
                      color,
                      fontFamily: BRAND_FONTS.heading,
                      fontSize: 15,
                      fontWeight: '700'
                    }}
                  >
                    {TAB_ICON_LABELS[route.name]}
                  </Text>
                )
              })}
            >
              <Tab.Screen component={TodayScreen} name="Today" />
              <Tab.Screen component={HealthScreen} name="Health" />
              <Tab.Screen component={KidScreen} name="Kid" />
              <Tab.Screen component={GroceryScreen} name="Grocery" />
              <Tab.Screen component={TodosScreen} name="To-Dos" />
              <Tab.Screen component={MoreScreen} name="More" />
            </Tab.Navigator>
          </NavigationContainer>
        </AppStateProvider>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nativeOuter: {
    flex: 1
  },
  webOuter: {
    backgroundColor: '#ECE0D0',
    flex: 1,
    alignItems: 'center'
  },
  webShell: {
    backgroundColor: SURFACE_COLORS.background,
    flex: 1,
    maxWidth: 480,
    width: '100%',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: SURFACE_COLORS.border
  }
});
