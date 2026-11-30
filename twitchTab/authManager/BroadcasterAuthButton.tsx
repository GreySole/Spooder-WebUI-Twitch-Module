import { LinkButton, TypeFace } from '@spooder/webui-component-library';
import React from 'react';
import { useConfig } from '@spooder/webui-module-sdk';
import useTwitch from '../../useTwitch';

export default function BroadcasterAuthButton() {
  const { getConfig } = useConfig();
  const { getTwitchConfig, getPermissions } = useTwitch();
  const { data: config, isLoading: configLoading } = getConfig();
  const { data: twitchConfig, isLoading: twitchConfigLoading } = getTwitchConfig();
  const { data: permissions, isLoading: permissionsLoading } = getPermissions();

  const isLocalhost = window.location.hostname === 'localhost';

  if (twitchConfigLoading || permissionsLoading || configLoading) {
    return null;
  }

  // Only what is needed right now. Never fall back to asking for everything.
  const scopes: string[] | undefined = permissions?.['broadcaster']?.scopes;

  if (!isLocalhost) {
    return <TypeFace>Authorization only works on localhost</TypeFace>;
  }

  if (!scopes) {
    return <TypeFace>Could not work out which permissions to ask for.</TypeFace>;
  }

  return (
    <LinkButton
      label={twitchConfig['broadcaster_token'] != null ? 'Replace' : 'Authorize'}
      link={
        'https://id.twitch.tv/oauth2/authorize?client_id=' +
        twitchConfig['client-id'] +
        '&redirect_uri=http://localhost:' +
        config.network.host_port +
        '/twitch/authorize/broadcaster&response_type=code&scope=' +
        scopes.join('%20')
      }
      mode='newtab'
    />
  );
}
