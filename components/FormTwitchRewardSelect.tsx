import { FormSelectDropdown } from '@spooder/webui-component-library';
import { useFormContext } from 'react-hook-form';
import { KeyedObject, SelectOption } from '@spooder/webui-module-sdk';
import useTwitch from '../useTwitch';

interface FormTwitchRewardSelectProps {
  formKey: string;
  label?: string;
}

// The Channel Point Redeem node's reward picker. The value it writes is the reward's Twitch id
// - the same string the node has always stored, and what OnEventSubReceived matches a
// redemption against - so a graph built before this picker existed keeps working and simply
// shows its reward by name.
//
// Every reward on the channel is offered, not just the ones Spooder created: a redeem node can
// trigger off a reward some other app owns, it just can't edit it (see TwitchRewardInspector).
export default function FormTwitchRewardSelect(props: FormTwitchRewardSelectProps) {
  const { formKey, label } = props;
  const { getChannelPointRewards } = useTwitch();
  const { rewards, isLoading, error, rewardsError } = getChannelPointRewards();
  const { watch } = useFormContext();
  const rewardId: string = watch(formKey, '');

  if (isLoading) {
    return <label>{label}Loading rewards…</label>;
  }
  if (error || rewardsError) {
    // The id is still whatever it was; only the names are missing. Saying so beats a picker
    // that looks empty and invites the user to clear a working value.
    return <label>{label}Rewards unavailable. Check your Twitch broadcaster login.</label>;
  }

  return (
    <FormSelectDropdown
      formKey={formKey}
      label={label}
      options={buildRewardOptions(rewards, rewardId)}
    />
  );
}

function buildRewardOptions(rewards: KeyedObject[], selectedId: string): SelectOption[] {
  const options: SelectOption[] = [{ label: 'None', value: '' }];
  const sorted = [...rewards].sort((a, b) => String(a.title).localeCompare(String(b.title)));
  for (const reward of sorted) {
    options.push({ label: reward.title, value: reward.id });
  }
  // A reward that has since been deleted on Twitch - or one belonging to a channel the user
  // isn't currently logged in as - would otherwise render as a blank select and be wiped by
  // the next save. Keeping it listed makes the stale id visible and deliberate to change.
  if (selectedId && !rewards.some((reward) => reward.id === selectedId)) {
    options.push({ label: `Unknown reward (${selectedId})`, value: selectedId });
  }
  return options;
}
