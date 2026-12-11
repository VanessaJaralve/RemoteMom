import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { GroceryScreen } from '../src/screens/GroceryScreen';
import { KidScreen } from '../src/screens/KidScreen';
import { TodayScreen } from '../src/screens/TodayScreen';
import { TodosScreen } from '../src/screens/TodosScreen';
import { AppStateProvider } from '../src/state/AppState';
import { parseBrainDumpText } from '../src/utils/brainDumpParser';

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

describe('parseBrainDumpText', () => {
  const children = [
    { id: 'child-1', name: 'Emma' },
    { id: 'child-2', name: 'Lucas' }
  ];

  it('splits a multi-part WFH mom ramble into tasks, partner delegation, groceries, schedules, and medicine', () => {
    const result = parseBrainDumpText(
      "Remind Mark to pack Emma's soccer cleats tonight, buy oat milk and diapers, Emma has piano lesson at 4:00 PM, and give Lucas allergy syrup 5 ml at 8:00 PM.",
      children
    );

    expect(result.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          kind: 'task',
          title: "Pack Emma's soccer cleats",
          assignedTo: 'Mark',
          dueDate: 'Tonight',
          lifeArea: 'kid'
        }),
        expect.objectContaining({
          kind: 'grocery',
          itemName: 'Oat milk',
          category: 'dairy'
        }),
        expect.objectContaining({
          kind: 'grocery',
          itemName: 'Diapers',
          category: 'household'
        }),
        expect.objectContaining({
          kind: 'schedule',
          title: 'Piano lesson',
          childId: 'child-1',
          childName: 'Emma',
          startTime: '4:00 PM',
          endTime: '5:00 PM'
        }),
        expect.objectContaining({
          kind: 'medicine',
          personName: 'Lucas',
          childId: 'child-2',
          dosage: '5 ml',
          times: ['8:00 PM']
        })
      ])
    );
  });
  it('parses full natural dates like Dec 19 2026 without leaving the day and year in the title', () => {
    expect(parseBrainDumpText('Neuro Dec 19 2026', children).items).toEqual([
      expect.objectContaining({
        kind: 'task',
        title: 'Neuro',
        dueDate: '2026-12-19'
      })
    ]);

    expect(parseBrainDumpText('Neuro appointment 19 Dec 2026', children).items).toEqual([
      expect.objectContaining({
        kind: 'task',
        title: 'Neuro appointment',
        dueDate: '2026-12-19'
      })
    ]);

    expect(parseBrainDumpText('Call clinic 12/19/2026', children).items).toEqual([
      expect.objectContaining({
        kind: 'task',
        title: 'Call clinic',
        dueDate: '2026-12-19'
      })
    ]);
  });
});

describe('1-Tap Voice Brain Dump UI flow', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (AsyncStorage.getItem as jest.Mock).mockResolvedValue(null);
    (AsyncStorage.setItem as jest.Mock).mockResolvedValue(undefined);
  });

  it('opens from Today, sorts a ramble, and saves delegated tasks, groceries, and kid schedules into shared state', async () => {
    const { getAllByText, getByLabelText, getByText } = await renderWithAppState(
      <>
        <TodayScreen />
        <TodosScreen />
        <GroceryScreen />
        <KidScreen />
      </>
    );

    await fireEvent.press(getByLabelText('Open 1-Tap Voice Brain Dump'));
    await fireEvent.changeText(
      getByLabelText('Brain dump text'),
      'Remind Mark to pay school tuition tonight, buy bananas and yogurt, swim practice at 4:30 PM'
    );
    await fireEvent.press(getByLabelText('Sort brain dump'));

    await waitFor(() => expect(getByText('Review sorted items (4 selected)')).toBeOnTheScreen());
    expect(getByText('For Mark')).toBeOnTheScreen();

    await fireEvent.press(getByLabelText('Save sorted brain dump items'));

    await waitFor(() =>
      expect(getByText('Sorted 4 items out of your head and into RemoteMom.')).toBeOnTheScreen()
    );

    expect(getAllByText('Pay school tuition').length).toBeGreaterThan(0);
    expect(getAllByText('For Mark').length).toBeGreaterThan(0);
    expect(getByText('Due Tonight • For Mark')).toBeOnTheScreen();
    expect(getByText('Bananas')).toBeOnTheScreen();
    expect(getByText('Yogurt')).toBeOnTheScreen();
    expect(getAllByText('Swim practice').length).toBeGreaterThan(0);

    await waitFor(() => expect(AsyncStorage.setItem).toHaveBeenCalled());
    const savedState = JSON.parse((AsyncStorage.setItem as jest.Mock).mock.calls.at(-1)[1]);
    expect(savedState.tasks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          title: 'Pay school tuition',
          assignedTo: 'Mark'
        })
      ])
    );
  });

  it('parses a month without an exact date into Coming up later and allows switching tags before saving', async () => {
    const { getByLabelText, getByText } = await renderWithAppState(<TodayScreen />);

    await fireEvent.press(getByLabelText('Open 1-Tap Voice Brain Dump'));
    await fireEvent.changeText(
      getByLabelText('Brain dump text'),
      'Renew car registration in January'
    );
    await fireEvent.press(getByLabelText('Sort brain dump'));

    await waitFor(() => expect(getByText('Saves to To-Dos tab')).toBeOnTheScreen());
    expect(getByText('Tag in To-Dos: Household • Due January')).toBeOnTheScreen();

    await fireEvent.press(getByLabelText('Set Renew car registration tag to Work'));
    expect(getByText('Tag in To-Dos: Work • Due January')).toBeOnTheScreen();

    await fireEvent.changeText(
      getByLabelText('Edit due date for Renew car registration'),
      '2027-01-19'
    );
    expect(getByText('Tag in To-Dos: Work • Due 2027-01-19')).toBeOnTheScreen();

    await fireEvent.press(getByLabelText('Save sorted brain dump items'));

    await waitFor(() => expect(getByText('Coming up later')).toBeOnTheScreen());
    expect(getByText('Renew car registration')).toBeOnTheScreen();
    expect(getByText('Due 2027-01-19')).toBeOnTheScreen();
  });
});
