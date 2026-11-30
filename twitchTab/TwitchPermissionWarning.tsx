import { Stack, TypeFace } from '@spooder/webui-component-library';
import React from 'react';
import useTwitch from '../useTwitch';

/** Which required permissions each authorized account is missing, and who needs them. */
export default function TwitchPermissionWarning() {
  const { getPermissions } = useTwitch();
  const { data } = getPermissions();

  const accounts = [
    { key: 'broadcaster', label: 'Broadcaster' },
    { key: 'bot', label: 'Chat Bot' },
  ].filter((a) => data?.[a.key]?.missing?.length);

  if (!accounts.length) {
    return null;
  }

  return (
    <Stack spacing='small' padding='small'>
      <TypeFace fontSize='large'>⚠ Permissions needed</TypeFace>
      {accounts.map((a) => (
        <Stack key={a.key} spacing='small'>
          <TypeFace>{a.label}</TypeFace>
          {data[a.key].missing.map((m: any) => (
            <TypeFace key={`${m.neededBy}-${m.anyOf[0]}-${m.reason}`} fontSize='medium'>
              {m.neededBy}: {m.reason || m.anyOf[0]} ({m.anyOf[0]})
            </TypeFace>
          ))}
        </Stack>
      ))}
      <TypeFace fontSize='medium'>
        Click Replace on that account below to authorize them. Authorizing only works on localhost.
      </TypeFace>
    </Stack>
  );
}
