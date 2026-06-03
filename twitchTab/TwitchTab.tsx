import { Stack } from '@greysole/spooder-component-library';
import React from 'react';
import PageCircleLoader from '../../../../ui/common/input/general/PageCircleLoader';
import useTwitch from '../useTwitch';
import TwitchTabFormContextProvider from './context/TwitchFormContext';
import TwitchEventSub from './eventsub/TwitchEventSub';
import TwitchAuthManager from './TwitchAuthManager';
import TwitchCredentials from './TwitchCredentials';

export default function TwitchTab() {
  const { getTwitchConfig } = useTwitch();

  const { data: twitchConfig, isLoading: isLoadingTwitchConfig } = getTwitchConfig();

  if (isLoadingTwitchConfig) {
    return <PageCircleLoader />;
  }

  return (
    <Stack spacing='medium' width='100%'>
      <TwitchTabFormContextProvider
        twitchConfig={{
          'client-id': twitchConfig['client-id'],
          'client-secret': twitchConfig['client-secret'],
        }}
      >
        <TwitchCredentials />
      </TwitchTabFormContextProvider>
      <TwitchAuthManager />
      {twitchConfig['client-id'] && twitchConfig['client-secret'] ? <TwitchEventSub /> : null}
    </Stack>
  );
}
