import {
    Box,
    Button,
    Expandable,
    Stack
} from '@greysole/spooder-component-library';
import React from 'react';
import useTwitch from '../../useTwitch';
import TwitchEventSubList from './TwitchEventSubList';
import TwitchEventSubWebhook from './TwitchEventSubWebhook';

export default function TwitchEventSub() {
  const { getRefreshEventSubs, getEventSubs } = useTwitch();
  const { refreshEventSubs } = getRefreshEventSubs();
  const { refetch } = getEventSubs();

  return (
    <Expandable label='EventSubs'>
      <Stack spacing='small'>
        <TwitchEventSubWebhook />
        <Box>
          <Button
            label='Refresh Eventsubs'
            onClick={() => {
              refreshEventSubs().then(() => {
                refetch();
              });
            }}
          />
        </Box>
        <TwitchEventSubList />
      </Stack>
    </Expandable>
  );
}
