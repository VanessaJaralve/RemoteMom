import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { HealthScreen } from '../src/screens/HealthScreen';
import { KidScreen } from '../src/screens/KidScreen';
import { TodayScreen } from '../src/screens/TodayScreen';
import { AppStateProvider } from '../src/state/AppState';

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn()
  }
}));

function renderWithAppState(ui: React.ReactElement) {
  return render(<AppStateProvider>{ui}</AppStateProvider>);
}

describe('multi-child support', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
  });

  it('adds a second child, assigns a schedule item, and shows child names on Today and Health', async () => {
    const { getAllByText, getByLabelText, getByText } = await renderWithAppState(
      <>
        <KidScreen />
        <HealthScreen />
        <TodayScreen />
      </>
    );

    await fireEvent.press(getByLabelText('Add another child'));
    await fireEvent.changeText(getByLabelText('New child name'), 'Emma');
    await fireEvent.press(getByLabelText('Save new child'));

    expect(getAllByText('Emma').length).toBeGreaterThan(0);
    expect(getByLabelText('Select Emma medicine person')).toBeOnTheScreen();

    await fireEvent.press(getByLabelText('Assign schedule to Emma'));
    await fireEvent.changeText(getByLabelText('Schedule title'), 'Piano lesson');
    await fireEvent.changeText(getByLabelText('Start time'), '4:00 PM');
    await fireEvent.changeText(getByLabelText('End time'), '5:00 PM');
    await fireEvent.press(getByText('Add Schedule Item'));

    expect(getAllByText('Piano lesson').length).toBeGreaterThan(0);
    expect(getByText('Emma • 4:00 PM - 5:00 PM')).toBeOnTheScreen();

    await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalled());
    const savedState = JSON.parse((AsyncStorage.setItem as jest.Mock).mock.calls.at(-1)[1]);
    expect(savedState.children.map((child: { name: string }) => child.name)).toEqual([
      'Child',
      'Emma'
    ]);
  });

  it('renames a child and updates linked medicine person names', async () => {
    const { getAllByText, getByLabelText, queryByText } = await renderWithAppState(
      <>
        <KidScreen />
        <HealthScreen />
      </>
    );

    await fireEvent.press(getByLabelText('Rename Child'));
    await fireEvent.changeText(getByLabelText('Edit child name'), 'Lucas');
    await fireEvent.press(getByLabelText('Save child name'));

    expect(getAllByText('Lucas').length).toBeGreaterThan(0);
    expect(getByLabelText('Select Lucas medicine person')).toBeOnTheScreen();
    expect(queryByText('Rename Child')).toBeNull();
  });

  it('filters schedules by child and preserves items when removing a second child', async () => {
    const { getByLabelText, getByText, queryByText } = await renderWithAppState(<KidScreen />);

    await fireEvent.press(getByLabelText('Add another child'));
    await fireEvent.changeText(getByLabelText('New child name'), 'Maya');
    await fireEvent.press(getByLabelText('Save new child'));

    await fireEvent.changeText(getByLabelText('Schedule title'), 'Ballet class');
    await fireEvent.changeText(getByLabelText('Start time'), '5:00 PM');
    await fireEvent.changeText(getByLabelText('End time'), '6:00 PM');
    await fireEvent.press(getByText('Add Schedule Item'));

    // Filtered to Maya: Ballet class visible, default child's Soccer practice hidden
    expect(getByText('Ballet class')).toBeOnTheScreen();
    expect(queryByText('Soccer practice')).toBeNull();

    // Remove Maya — Ballet class is reassigned to remaining child rather than lost
    await fireEvent.press(getByLabelText('Remove Maya'));

    expect(getByText('Ballet class')).toBeOnTheScreen();
    expect(getByText('Soccer practice')).toBeOnTheScreen();
  });
});
