import { TwitchIcon } from '../../../ui/common/icons/icons';
import type { ModuleDefinition } from '../../types';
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
};

export default TwitchModule;