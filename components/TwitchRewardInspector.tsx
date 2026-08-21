import { faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';
import {
  Box,
  Button,
  CircleLoader,
  Columns,
  Stack,
  TypeFace,
  useDialog,
  useToast,
} from '@spooder/webui-component-library';
import { useEffect, useRef, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { buildNodeValueKey } from '../../../../ui/tabs/eventsTab/FormKeys';
import { KeyedObject } from '../../../../ui/Types';
import useTwitch from '../useTwitch';
import TwitchRewardForm, {
  draftToPayload,
  NEW_REWARD_DRAFT,
  RewardDraft,
  rewardToDraft,
} from './TwitchRewardForm';

interface TwitchRewardInspectorProps {
  eventName: string;
  nodeIndex: number;
}

// Inspector panel for the Channel Point Redeem node: edit the picked reward's attributes on
// Twitch, or create, disable, and delete rewards without leaving the graph.
//
// The reward the node points at is picked on the card itself, not here - binding a second
// control to the same form key would give two inputs the same DOM id (see NodeInspector's note).
// This panel only reads that id, and writes it once, when a reward it just created should
// become the node's trigger.
export default function TwitchRewardInspector(props: TwitchRewardInspectorProps) {
  const { eventName, nodeIndex } = props;
  const { watch, setValue } = useFormContext();
  const { showError, showSuccess } = useToast();
  const { openDialog, closeDialog } = useDialog();

  const {
    getChannelPointRewards,
    getCreateChannelPointReward,
    getUpdateChannelPointReward,
    getDeleteChannelPointReward,
  } = useTwitch();
  const { rewards, manageable, rewardsError, isLoading, error } = getChannelPointRewards();
  const { createChannelPointReward, isLoading: isCreating } = getCreateChannelPointReward();
  const { updateChannelPointReward, isLoading: isUpdating } = getUpdateChannelPointReward();
  const { deleteChannelPointReward, isLoading: isDeleting } = getDeleteChannelPointReward();

  const rewardIdKey = buildNodeValueKey(eventName, nodeIndex, 'rewardId');
  const rewardId: string = watch(rewardIdKey, '');

  const reward = rewards.find((r: KeyedObject) => r.id === rewardId);
  const isManageable = manageable.includes(rewardId);

  const [draft, setDraft] = useState<RewardDraft | undefined>(undefined);
  const [newDraft, setNewDraft] = useState<RewardDraft | undefined>(undefined);
  // What the server last told us this reward looked like. Editing is local until Save, so the
  // draft is only re-seeded when the reward actually changed underneath us - a refetch that
  // returns identical data must not throw away what the user is typing.
  const serverSnapshot = useRef<string>('');

  useEffect(() => {
    const snapshot = reward ? JSON.stringify(reward) : '';
    if (snapshot === serverSnapshot.current) {
      return;
    }
    serverSnapshot.current = snapshot;
    setDraft(reward ? rewardToDraft(reward) : undefined);
  }, [reward]);

  const isBusy = isCreating || isUpdating || isDeleting;
  const isDirty = draft != null && reward != null && !sameDraft(draft, rewardToDraft(reward));

  async function saveReward() {
    if (!draft) {
      return;
    }
    try {
      await updateChannelPointReward(rewardId, draftToPayload(draft, false));
      showSuccess(`Saved '${draft.title}'.`);
    } catch (e: any) {
      showError(`Could not save reward: ${errorText(e)}`);
    }
  }

  async function setEnabled(enabled: boolean) {
    try {
      await updateChannelPointReward(rewardId, { is_enabled: enabled });
      showSuccess(`${enabled ? 'Enabled' : 'Disabled'} '${reward?.title}'.`);
    } catch (e: any) {
      showError(`Could not ${enabled ? 'enable' : 'disable'} reward: ${errorText(e)}`);
    }
  }

  async function createReward() {
    if (!newDraft) {
      return;
    }
    try {
      const created = (await createChannelPointReward(draftToPayload(newDraft, true))).reward;
      if (!created) {
        showError('Twitch accepted the reward but returned nothing to select.');
        return;
      }
      // Point the node at what was just made - creating a reward from inside a redeem node is
      // only ever a step towards triggering off it.
      setValue(rewardIdKey, created.id, { shouldDirty: true });
      setNewDraft(undefined);
      showSuccess(`Created '${created.title}'. Remember to save the event.`);
    } catch (e: any) {
      showError(`Could not create reward: ${errorText(e)}`);
    }
  }

  function confirmDelete() {
    openDialog(
      `Delete ${reward?.title}?`,
      <TypeFace>
        This deletes the reward from your channel for good, along with its redemption history. Any
        event using it will stop firing. Is that okay?
      </TypeFace>,
      [
        <Button label='Cancel' onClick={closeDialog} />,
        <Button
          label='Delete'
          className='delete-button'
          onClick={async () => {
            closeDialog();
            try {
              await deleteChannelPointReward(rewardId);
              setValue(rewardIdKey, '', { shouldDirty: true });
              showSuccess('Reward deleted.');
            } catch (e: any) {
              showError(`Could not delete reward: ${errorText(e)}`);
            }
          }}
        />,
      ],
    );
  }

  if (isLoading) {
    return <CircleLoader />;
  }
  if (error || rewardsError) {
    return (
      <TypeFace>
        Could not reach Twitch for your channel point rewards
        {rewardsError ? `: ${rewardsError}` : '.'} Check the broadcaster login on the Twitch tab.
      </TypeFace>
    );
  }

  // The create form takes over the panel while it's open: it's a different reward from the one
  // the node points at, and showing both sets of fields at once invites editing the wrong one.
  if (newDraft) {
    return (
      <Stack spacing='small'>
        <TypeFace fontWeight='bold'>New Reward</TypeFace>
        <TwitchRewardForm draft={newDraft} onChange={setNewDraft} forCreate />
        <Columns spacing='small'>
          <Button label='Cancel' onClick={() => setNewDraft(undefined)} />
          <Button label='Create Reward' disabled={isBusy} onClick={createReward} />
        </Columns>
      </Stack>
    );
  }

  return (
    <Stack spacing='small'>
      {rewardId === '' ? (
        <TypeFace>
          Pick a reward on the node to trigger off it, or create one below. Its settings can be
          edited here.
        </TypeFace>
      ) : !reward ? (
        <TypeFace>
          This node points at a reward that no longer exists on your channel ({rewardId}). Pick
          another on the node, or create a replacement.
        </TypeFace>
      ) : !isManageable ? (
        <TypeFace>
          '{reward.title}' was created by Twitch or another app, so only its creator can change it.
          Redemptions still trigger this event - to manage a reward from here, create it with
          Spooder.
        </TypeFace>
      ) : null}

      {reward && isManageable && draft ? (
        <>
          <TwitchRewardForm draft={draft} onChange={setDraft} />
          <Columns spacing='small'>
            <Button
              label='Revert'
              disabled={!isDirty || isBusy}
              onClick={() => setDraft(rewardToDraft(reward))}
            />
            <Button label='Save Reward' disabled={!isDirty || isBusy} onClick={saveReward} />
          </Columns>
          <Box justifyContent='space-between' alignItems='center'>
            <Button
              label={draft.is_enabled ? 'Disable Now' : 'Enable Now'}
              // A one-click toggle writes straight to Twitch, so it would silently discard
              // whatever else is half-edited above. Saving or reverting first keeps the two
              // paths from fighting over the same reward.
              disabled={isDirty || isBusy}
              tooltipText={
                isDirty ? 'Save or revert your changes first.' : 'Applies to Twitch immediately.'
              }
              onClick={() => setEnabled(!draft.is_enabled)}
            />
            <Button
              label='Delete Reward'
              icon={faTrash}
              className='delete-button'
              disabled={isBusy}
              onClick={confirmDelete}
            />
          </Box>
        </>
      ) : null}

      <Button
        label='Create New Reward'
        icon={faPlus}
        disabled={isBusy}
        onClick={() => setNewDraft({ ...NEW_REWARD_DRAFT })}
      />
    </Stack>
  );
}

// Twitch's reason for refusing, dug out of whichever layer surfaced it: the route body for a
// call that reached Twitch, RTK's own error for one that didn't.
function errorText(e: any): string {
  return e?.data?.error ?? e?.error ?? e?.message ?? String(e);
}

function sameDraft(a: RewardDraft, b: RewardDraft): boolean {
  return (Object.keys(a) as (keyof RewardDraft)[]).every((key) => a[key] === b[key]);
}
