import { FieldValues } from 'react-hook-form';
import { KeyedObject } from '@spooder/webui-module-sdk';
import {
  useConvertEventSubToSpooderMutation,
  useCreateChannelPointRewardMutation,
  useDeleteChannelPointRewardMutation,
  useDeleteEventSubMutation,
  useDisableTestEventsubMutation,
  useEnableTestEventsubMutation,
  useGetAvailableEventSubsQuery,
  useGetAvailableScopesQuery,
  useGetPermissionsQuery,
  useGetChannelPointRewardsQuery,
  useGetCliInstalledQuery,
  useGetConfigQuery,
  useGetEventSubsByUserQuery,
  useGetEventSubsQuery,
  useGetLinkedAccountsQuery,
  useGetTestEventsubStatusQuery,
  useGetUseWebhookTransportQuery,
  useInitEventSubMutation,
  useInstallCliMutation,
  useRefreshEventSubsMutation,
  useRevokeTokenMutation,
  useSaveAuthToBroadcasterMutation,
  useSaveTwitchConfigMutation,
  useSetUseWebhookTransportMutation,
  useStopTestServerMutation,
  useTestEventsubMutation,
  useTestTriggerNodeMutation,
  useUpdateChannelPointRewardMutation,
} from './twitchSlice';

export default function useTwitch() {
  function getTwitchConfig() {
    const { data, isLoading, error, refetch } = useGetConfigQuery(null);

    return { data, isLoading, error, refetch };
  }

  function getChannelPointRewards() {
    const { data, isLoading, error, refetch } = useGetChannelPointRewardsQuery(null);

    return {
      // Defaulted here rather than at every call site: the reward pickers and the editor all
      // want to map over the list without first proving the query has resolved.
      rewards: data?.rewards ?? [],
      manageable: data?.manageable ?? [],
      // Twitch's own complaint (no broadcaster token, revoked scope) travels in the body, so
      // it isn't in RTK's `error` - the pickers report either.
      rewardsError: data?.error,
      isLoading,
      error,
      refetch,
    };
  }

  // The reward routes answer 200 with `{ error }` when Twitch refuses (a duplicate title, a
  // missing scope), so an awaited call would otherwise look like a success carrying an error
  // field. Rejecting here means every caller handles both failures in one catch.
  function unwrapReward(response: KeyedObject): KeyedObject {
    if (response?.error) {
      throw new Error(response.error);
    }
    return response;
  }

  function getCreateChannelPointReward() {
    const [createRewardMutation, { isLoading }] = useCreateChannelPointRewardMutation();
    async function createChannelPointReward(reward: KeyedObject) {
      return unwrapReward(await createRewardMutation(reward).unwrap());
    }
    return { createChannelPointReward, isLoading };
  }

  function getUpdateChannelPointReward() {
    const [updateRewardMutation, { isLoading }] = useUpdateChannelPointRewardMutation();
    async function updateChannelPointReward(id: string, reward: KeyedObject) {
      return unwrapReward(await updateRewardMutation({ id, ...reward }).unwrap());
    }
    return { updateChannelPointReward, isLoading };
  }

  function getDeleteChannelPointReward() {
    const [deleteRewardMutation, { isLoading }] = useDeleteChannelPointRewardMutation();
    async function deleteChannelPointReward(id: string) {
      return unwrapReward(await deleteRewardMutation(id).unwrap());
    }
    return { deleteChannelPointReward, isLoading };
  }

  function getEventSubs() {
    const { data, isLoading, error, refetch } = useGetEventSubsQuery(null);

    return { data, isLoading, error, refetch };
  }

  function getAvailableEventSubs() {
    const { data, isLoading, error } = useGetAvailableEventSubsQuery(null);

    return { data, isLoading, error };
  }

  function getPermissions() {
    // Authorizing happens in another tab and plugins change elsewhere, so never trust the cache.
    const { data, isLoading, error } = useGetPermissionsQuery(null, {
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
    });

    return { data, isLoading, error };
  }

  function getAvailableScopes() {
    const { data, isLoading, error } = useGetAvailableScopesQuery(null);

    return { data, isLoading, error };
  }

  function getLinkedAccounts() {
    const { data, isLoading, error } = useGetLinkedAccountsQuery(null);

    return { data, isLoading, error };
  }

  function getEventSubsByUser(twitchId: string) {
    const { data, isLoading, error, refetch } = useGetEventSubsByUserQuery(twitchId);

    return { data, isLoading, error, refetch };
  }

  function getEventsubTestStatus() {
    const { data, isLoading, error, refetch } = useGetTestEventsubStatusQuery(null);

    return { data, isLoading, error, refetch };
  }

  function getUseWebhookTransport() {
    const { data, isLoading, error, refetch } = useGetUseWebhookTransportQuery(null);

    return { data, isLoading, error, refetch };
  }

  // `pollingInterval` is for the node test panel: the CLI's local test server stops itself
  // once it goes idle, and nothing pushes that to the browser - without a poll the panel would
  // keep warning that live events are paused long after they resumed.
  function getCliInstalled(pollingInterval?: number) {
    const { data, isLoading, error, refetch } = useGetCliInstalledQuery(null, { pollingInterval });

    return { data, isLoading, error, refetch };
  }

  function getTestTriggerNode() {
    const [testTriggerNodeMutation, { isLoading }] = useTestTriggerNodeMutation();
    // Same rule as the reward mutations: the route answers 200 with `{ error }` when the CLI
    // refuses, so that has to become a rejection or every caller would have to check twice.
    async function testTriggerNode(body: KeyedObject) {
      const response = await testTriggerNodeMutation(body).unwrap();
      if (response?.error) {
        throw new Error(response.error);
      }
      return response;
    }
    return { testTriggerNode, isLoading };
  }

  function getStopTestServer() {
    const [stopTestServerMutation, { isLoading }] = useStopTestServerMutation();
    function stopTestServer() {
      return stopTestServerMutation(null);
    }
    return { stopTestServer, isLoading };
  }

  function getInstallCli() {
    const [installCliMutation, { isLoading, isSuccess, error }] = useInstallCliMutation();
    function installCli() {
      return installCliMutation(null);
    }
    return { installCli, isLoading, isSuccess, error };
  }

  function getSetUseWebhookTransport() {
    const [setUseWebhookTransportMutation, { isLoading, isSuccess, error }] =
      useSetUseWebhookTransportMutation();

    function setUseWebhookTransport(useWebhookTransport: boolean) {
      return setUseWebhookTransportMutation({ useWebhookTransport });
    }

    return { setUseWebhookTransport, isLoading, isSuccess, error };
  }

  function getEnableTestEventsub(host: string, port: number) {
    const [enableTestEventsubMutation, { isLoading, isSuccess, error }] =
      useEnableTestEventsubMutation();
    function triggerEnableTestEventsub() {
      return enableTestEventsubMutation({ host, port });
    }
    return { triggerEnableTestEventsub, isLoading, isSuccess, error };
  }

  function getDisableTestEventsub() {
    const [disableTestEventsubMutation, { isLoading, isSuccess, error }] =
      useDisableTestEventsubMutation();
    function triggerDisableTestEventsub() {
      return disableTestEventsubMutation(null);
    }
    return { triggerDisableTestEventsub, isLoading, isSuccess, error };
  }

  function getTestEventsub() {
    const [testEventsubMutation, { isLoading, isSuccess, error }] = useTestEventsubMutation();
    function testEventsub(eventType: string, args?: string) {
      return testEventsubMutation({ type: eventType, args });
    }
    return { testEventsub, isLoading, isSuccess, error };
  }

  function getRevokeToken() {
    const [revokeTokenMutation, { isLoading, isSuccess, error }] = useRevokeTokenMutation();
    function revokeToken() {
      revokeTokenMutation(null);
    }
    return { revokeToken, isLoading, isSuccess, error };
  }

  function getSaveAuthToBroadcaster() {
    const [saveAuthToBroadcasterMutation, { isLoading, isSuccess, error }] =
      useSaveAuthToBroadcasterMutation();
    function saveAuthToBroadcaster() {
      saveAuthToBroadcasterMutation(null);
    }
    return { saveAuthToBroadcaster, isLoading, isSuccess, error };
  }

  function getSaveTwitchConfig() {
    const [saveTwitchConfigMutation, { isLoading, isSuccess, error }] =
      useSaveTwitchConfigMutation();
    function saveTwitchConfig(form: FieldValues) {
      return saveTwitchConfigMutation(form);
    }
    return { saveTwitchConfig, isLoading, isSuccess, error };
  }

  function getConvertEventSubToSpooder() {
    const [convertEventSubToSpooderMutation, { isLoading, isSuccess, error }] =
      useConvertEventSubToSpooderMutation();
    function convertEventSubToSpooder() {
      convertEventSubToSpooderMutation(null);
    }
    return { convertEventSubToSpooder, isLoading, isSuccess, error };
  }

  function getInitEventSub() {
    const [initEventSubMutation, { isLoading, isSuccess, error }] = useInitEventSubMutation();
    function initEventSub(type: string, user_id: string) {
      return initEventSubMutation({ type, user_id });
    }
    return { initEventSub, isLoading, isSuccess, error };
  }

  function getRefreshEventSubs() {
    const [refreshEventSubsMutation, { isLoading, isSuccess, error }] =
      useRefreshEventSubsMutation();
    function refreshEventSubs() {
      return refreshEventSubsMutation(null);
    }
    return { refreshEventSubs, isLoading, isSuccess, error };
  }

  function getDeleteEventSub() {
    const [deleteEventSubMutation, { isLoading, isSuccess, error }] = useDeleteEventSubMutation();
    function deleteEventSub(subId: string) {
      return deleteEventSubMutation(subId);
    }
    return { deleteEventSub, isLoading, isSuccess, error };
  }

  return {
    getTestEventsub,
    getUseWebhookTransport,
    getSetUseWebhookTransport,
    getTwitchConfig,
    getChannelPointRewards,
    getCreateChannelPointReward,
    getUpdateChannelPointReward,
    getDeleteChannelPointReward,
    getAvailableEventSubs,
    getAvailableScopes,
    getPermissions,
    getLinkedAccounts,
    getEventSubs,
    getEventSubsByUser,
    getRevokeToken,
    getEventsubTestStatus,
    getCliInstalled,
    getInstallCli,
    getTestTriggerNode,
    getStopTestServer,
    getEnableTestEventsub,
    getDisableTestEventsub,
    getSaveAuthToBroadcaster,
    getSaveTwitchConfig,
    getConvertEventSubToSpooder,
    getInitEventSub,
    getRefreshEventSubs,
    getDeleteEventSub,
  };
}
