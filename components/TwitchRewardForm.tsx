import {
  BoolSwitch,
  ColorInput,
  NumberInput,
  Stack,
  TextAreaInput,
  TextInput,
  TypeFace,
} from '@spooder/webui-component-library';
import { KeyedObject } from '@spooder/webui-module-sdk';

// The attribute set Twitch's custom-reward endpoints accept, and the shape this form edits.
// Kept as a plain object rather than react-hook-form state: these values live on Twitch, not
// in the event file, so they're fetched, edited locally, and PATCHed - the event form must not
// think it has unsaved changes because someone renamed a reward.
export interface RewardDraft {
  title: string;
  prompt: string;
  cost: number;
  background_color: string;
  is_enabled: boolean;
  is_paused: boolean;
  is_user_input_required: boolean;
  is_max_per_stream_enabled: boolean;
  max_per_stream: number;
  is_max_per_user_per_stream_enabled: boolean;
  max_per_user_per_stream: number;
  is_global_cooldown_enabled: boolean;
  global_cooldown_seconds: number;
  should_redemptions_skip_request_queue: boolean;
}

// Twitch's own defaults for a brand new reward. The cost is deliberately not 1: a reward that
// appears on the channel the instant it's created is better off priced high enough that nobody
// redeems it before the user has finished setting it up.
export const NEW_REWARD_DRAFT: RewardDraft = {
  title: 'New Spooder Reward',
  prompt: '',
  cost: 1000,
  background_color: '#9147FF',
  is_enabled: false,
  is_paused: false,
  is_user_input_required: false,
  is_max_per_stream_enabled: false,
  max_per_stream: 0,
  is_max_per_user_per_stream_enabled: false,
  max_per_user_per_stream: 0,
  is_global_cooldown_enabled: false,
  global_cooldown_seconds: 0,
  should_redemptions_skip_request_queue: false,
};

// A reward as Twitch returns it nests its limits ({ max_per_stream_setting: { is_enabled,
// max_per_stream } }) but accepts them flat on create/update. This flattens the read shape into
// the write shape so the form has one vocabulary.
export function rewardToDraft(reward: KeyedObject): RewardDraft {
  return {
    title: reward.title ?? '',
    prompt: reward.prompt ?? '',
    cost: Number(reward.cost ?? 0),
    background_color: reward.background_color || '#9147FF',
    is_enabled: reward.is_enabled ?? true,
    is_paused: reward.is_paused ?? false,
    is_user_input_required: reward.is_user_input_required ?? false,
    is_max_per_stream_enabled: reward.max_per_stream_setting?.is_enabled ?? false,
    max_per_stream: Number(reward.max_per_stream_setting?.max_per_stream ?? 0),
    is_max_per_user_per_stream_enabled: reward.max_per_user_per_stream_setting?.is_enabled ?? false,
    max_per_user_per_stream: Number(
      reward.max_per_user_per_stream_setting?.max_per_user_per_stream ?? 0,
    ),
    is_global_cooldown_enabled: reward.global_cooldown_setting?.is_enabled ?? false,
    global_cooldown_seconds: Number(reward.global_cooldown_setting?.global_cooldown_seconds ?? 0),
    should_redemptions_skip_request_queue: reward.should_redemptions_skip_request_queue ?? false,
  };
}

// The payload for create/update. Twitch rejects a limit of 0 while its toggle is on (the
// minimum is 1), and rejects `is_paused` entirely on create - so a disabled limit sends its
// count as 1 rather than 0, and pausing is left to `forCreate: false`.
export function draftToPayload(draft: RewardDraft, forCreate: boolean): KeyedObject {
  const payload: KeyedObject = {
    title: draft.title,
    prompt: draft.prompt,
    cost: Math.max(1, Math.round(draft.cost)),
    background_color: draft.background_color,
    is_enabled: draft.is_enabled,
    is_user_input_required: draft.is_user_input_required,
    is_max_per_stream_enabled: draft.is_max_per_stream_enabled,
    max_per_stream: Math.max(1, Math.round(draft.max_per_stream)),
    is_max_per_user_per_stream_enabled: draft.is_max_per_user_per_stream_enabled,
    max_per_user_per_stream: Math.max(1, Math.round(draft.max_per_user_per_stream)),
    is_global_cooldown_enabled: draft.is_global_cooldown_enabled,
    global_cooldown_seconds: Math.max(1, Math.round(draft.global_cooldown_seconds)),
    should_redemptions_skip_request_queue: draft.should_redemptions_skip_request_queue,
  };
  if (!forCreate) {
    payload.is_paused = draft.is_paused;
  }
  return payload;
}

interface TwitchRewardFormProps {
  draft: RewardDraft;
  onChange: (draft: RewardDraft) => void;
  // Create mode drops the fields Twitch's create endpoint doesn't accept.
  forCreate?: boolean;
}

// The reward attribute editor itself, shared by the edit and create flows so the two can't
// drift on which fields exist or what they're called.
export default function TwitchRewardForm(props: TwitchRewardFormProps) {
  const { draft, onChange, forCreate } = props;

  function set<K extends keyof RewardDraft>(key: K, value: RewardDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  return (
    <Stack spacing='small'>
      <TextInput label='Title:' value={draft.title} onChange={(value) => set('title', value)} />
      <NumberInput label='Cost:' value={draft.cost} onInput={(value) => set('cost', value)} />
      <ColorInput
        label='Background Color:'
        value={draft.background_color}
        onChange={(value) => set('background_color', value)}
      />
      <BoolSwitch
        label='Enabled'
        value={draft.is_enabled}
        onChange={(value) => set('is_enabled', value)}
      />
      {forCreate ? null : (
        <BoolSwitch
          label='Paused'
          value={draft.is_paused}
          onChange={(value) => set('is_paused', value)}
          tooltipText='A paused reward still shows in the channel points menu but cannot be redeemed.'
        />
      )}
      <BoolSwitch
        label='Require Viewer Text'
        value={draft.is_user_input_required}
        onChange={(value) => set('is_user_input_required', value)}
        tooltipText="Viewers type a message when redeeming. It arrives on the node's Message output."
      />
      {draft.is_user_input_required ? (
        <TextAreaInput
          label='Prompt:'
          value={draft.prompt}
          onChange={(value) => set('prompt', value)}
        />
      ) : null}
      <BoolSwitch
        label='Skip Request Queue'
        value={draft.should_redemptions_skip_request_queue}
        onChange={(value) => set('should_redemptions_skip_request_queue', value)}
        tooltipText='Auto-fulfil redemptions instead of queueing them for the broadcaster to accept.'
      />

      <TypeFace fontWeight='bold'>Limits</TypeFace>
      <BoolSwitch
        label='Limit Per Stream'
        value={draft.is_max_per_stream_enabled}
        onChange={(value) => set('is_max_per_stream_enabled', value)}
      />
      {draft.is_max_per_stream_enabled ? (
        <NumberInput
          label='Max Per Stream:'
          value={draft.max_per_stream}
          onInput={(value) => set('max_per_stream', value)}
        />
      ) : null}
      <BoolSwitch
        label='Limit Per User Per Stream'
        value={draft.is_max_per_user_per_stream_enabled}
        onChange={(value) => set('is_max_per_user_per_stream_enabled', value)}
      />
      {draft.is_max_per_user_per_stream_enabled ? (
        <NumberInput
          label='Max Per User Per Stream:'
          value={draft.max_per_user_per_stream}
          onInput={(value) => set('max_per_user_per_stream', value)}
        />
      ) : null}
      <BoolSwitch
        label='Global Cooldown'
        value={draft.is_global_cooldown_enabled}
        onChange={(value) => set('is_global_cooldown_enabled', value)}
      />
      {draft.is_global_cooldown_enabled ? (
        <NumberInput
          label='Cooldown (Seconds):'
          value={draft.global_cooldown_seconds}
          onInput={(value) => set('global_cooldown_seconds', value)}
        />
      ) : null}
    </Stack>
  );
}
