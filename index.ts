import { TwitchIcon } from '../../../ui/common/icons/icons';
import type { ModuleDefinition } from '../../types';
import FormTwitchRewardSelect from './components/FormTwitchRewardSelect';
import TwitchNodeTestPanel from './components/TwitchNodeTestPanel';
import TwitchRewardInspector from './components/TwitchRewardInspector';
import { twitchApi } from './twitchSlice';
import TwitchTab from './twitchTab/TwitchTab';

const TwitchModule: ModuleDefinition = {
  key: 'twitch',
  tabConfig: {
    label: 'Twitch',
    icon: TwitchIcon,
    parentTab: 'module',
  },
  Component: TwitchTab,
  api: twitchApi,
  fieldRenderers: {
    // One dropdown, so the same height a plain 'select' field row gets.
    rewardSelect: { component: FormTwitchRewardSelect, height: 40 },
  },
  nodeInspectors: {
    // Editing the picked reward on Twitch - and creating, disabling, or deleting rewards -
    // alongside the node that triggers off one.
    channel_point_redeem: TwitchRewardInspector,
  },
  // Drawn for every Twitch trigger node whose backend def declares `test` - which is all of
  // the EventSub ones. See moduleNodeTestPanels.ts.
  nodeTestPanel: TwitchNodeTestPanel,
};

export default TwitchModule;
