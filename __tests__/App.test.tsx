import React from 'react';
import { render } from '@testing-library/react-native';

import App from '../App';
import { LIFE_AREA_COLORS } from '../src/constants/colors';

const appConfig = require('../app.json');

describe('RemoteMom app shell', () => {
  it('uses RemoteMom app identity in Expo config', () => {
    expect(appConfig.expo.name).toBe('RemoteMom');
    expect(appConfig.expo.slug).toBe('remotemom');
    expect(appConfig.expo.scheme).toBe('remotemom');
    expect(appConfig.expo.splash.backgroundColor).toBe('#F6EBDD');
  });

  it('renders the core bottom tab labels and the beta trust area', async () => {
    const { getAllByText, getByText } = await render(<App />);

    expect(getAllByText('Today').length).toBeGreaterThan(0);
    expect(getAllByText('Health').length).toBeGreaterThan(0);
    expect(getAllByText('Kid').length).toBeGreaterThan(0);
    expect(getAllByText('Grocery').length).toBeGreaterThan(0);
    expect(getByText('To-Dos')).toBeOnTheScreen();
    expect(getByText('More')).toBeOnTheScreen();
  });

  it('starts on the Today Dashboard screen', async () => {
    const { getByText } = await render(<App />);

    expect(getByText('Daily command center')).toBeOnTheScreen();
    expect(getByText('Morning')).toBeOnTheScreen();
  });

  it('exports the Brand Guide v1.0 life-area color system', () => {
    expect(LIFE_AREA_COLORS).toEqual({
      work: '#173D32',
      kid: '#6E342A',
      health: '#3E6352',
      household: '#555E59'
    });
  });
});
