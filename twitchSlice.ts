import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { KeyedObject } from '@spooder/webui-module-sdk';

export const twitchApi = createApi({
  reducerPath: 'twitchApi',
  baseQuery: fetchBaseQuery({ baseUrl: window.location.origin + '/twitch' }),
  // Rewards are edited from the node graph while the list is on screen, so every mutation
  // below invalidates the list rather than each caller refetching by hand.
  tagTypes: ['ChannelPointRewards', 'TwitchCliStatus'],
  endpoints: (builder) => ({
    getEventSubs: builder.query({
      query: () => '/get_eventsubs',
    }),
    getAvailableEventSubs: builder.query({
      query: () => '/get_available_eventsubs',
    }),
    getPermissions: builder.query({
      query: () => '/permissions',
    }),
    getAvailableScopes: builder.query({
      query: () => '/get_available_scopes',
    }),
    getLinkedAccounts: builder.query({
      query: () => '/get_linked_accounts',
    }),
    getUseWebhookTransport: builder.query({
      query: () => '/get_eventsub_use_webhook',
    }),
    getConfig: builder.query({
      query: () => '/get_config',
    }),
    getChannelPointRewards: builder.query({
      query: () => '/get_channelpoint_rewards',
      // `manageable` is the subset of ids this Spooder created and may therefore edit or
      // delete; every other reward on the channel is read-only to us but still redeemable,
      // so both travel together rather than as two queries the UI would have to join.
      transformResponse: (response: KeyedObject) => ({
        rewards: (response.data ?? []) as KeyedObject[],
        manageable: (response.manageable ?? []) as string[],
        error: response.error as string | undefined,
      }),
      providesTags: ['ChannelPointRewards'],
    }),
    getEventSubsByUser: builder.query({
      query: (twitchId: string) => `/get_eventsubs_by_user?twitchid=${twitchId}`,
    }),
    getTestEventsubStatus: builder.query({
      query: () => '/get_test_eventsub_status',
    }),
    getCliInstalled: builder.query({
      query: () => '/is_cli_installed',
      providesTags: ['TwitchCliStatus'],
    }),
    installCli: builder.mutation({
      query: () => ({
        url: '/install_cli',
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
      invalidatesTags: ['TwitchCliStatus'],
    }),
    stopTestServer: builder.mutation({
      query: () => ({
        url: '/stop_test_server',
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
      invalidatesTags: ['TwitchCliStatus'],
    }),
    testTriggerNode: builder.mutation({
      query: (body: KeyedObject) => ({
        url: '/test_trigger_node',
        method: 'post',
        body: JSON.stringify(body),
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
      // A websocket-transport test starts the local test server on first use, which the panel
      // reports as a live state - so the status query has to be re-read after every run.
      invalidatesTags: ['TwitchCliStatus'],
    }),
    setUseWebhookTransport: builder.mutation({
      query: ({ useWebhookTransport }) => ({
        url: `/set_eventsub_use_webhook`,
        method: 'POST',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
        body: JSON.stringify({ useWebhookTransport }),
      }),
    }),
    enableTestEventsub: builder.mutation({
      query: ({ host, port }) => ({
        url: `/enable_test_eventsub?host=${host}&port=${port}`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    disableTestEventsub: builder.mutation({
      query: () => ({
        url: `/disable_test_eventsub`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    testEventsub: builder.mutation({
      query: ({ type, args }) => ({
        url: `/test_eventsub`,
        method: 'post',
        body: JSON.stringify({ type, args }),
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    revokeToken: builder.mutation({
      query: () => ({
        url: `/revoke`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    saveAuthToBroadcaster: builder.mutation({
      query: () => ({
        url: `/save_auth_to_broadcaster`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    convertEventSubToSpooder: builder.mutation({
      query: () => ({
        url: `/convertEventSubToSpooder`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    saveTwitchConfig: builder.mutation({
      query: (form) => ({
        url: '/saveConfig',
        method: 'post',
        body: form,
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    refreshEventSubs: builder.mutation({
      query: () => ({
        url: `/refresh_eventsubs`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    initEventSub: builder.mutation({
      query: ({ type, user_id }) => ({
        url: `/init_eventsub?type=${type}&user_id=${user_id}`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    deleteEventSub: builder.mutation({
      query: (subId: string) => ({
        url: `/delete_eventsub?id=${subId}`,
        method: 'get',
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
    }),
    createChannelPointReward: builder.mutation({
      query: (reward: KeyedObject) => ({
        url: '/create_channelpoint_reward',
        method: 'post',
        body: JSON.stringify(reward),
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
      invalidatesTags: ['ChannelPointRewards'],
    }),
    updateChannelPointReward: builder.mutation({
      query: ({ id, ...reward }: KeyedObject) => ({
        url: '/update_channelpoint_reward',
        method: 'post',
        body: JSON.stringify({ id, ...reward }),
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
      invalidatesTags: ['ChannelPointRewards'],
    }),
    deleteChannelPointReward: builder.mutation({
      query: (id: string) => ({
        url: '/delete_channelpoint_reward',
        method: 'post',
        body: JSON.stringify({ id }),
        headers: {
          'Content-type': 'application/json; charset=UTF-8',
        },
      }),
      invalidatesTags: ['ChannelPointRewards'],
    }),
  }),
});

export const {
  useTestEventsubMutation,
  useGetUseWebhookTransportQuery,
  useSetUseWebhookTransportMutation,
  useConvertEventSubToSpooderMutation,
  useGetEventSubsQuery,
  useGetAvailableEventSubsQuery,
  useGetAvailableScopesQuery,
  useGetPermissionsQuery,
  useGetLinkedAccountsQuery,
  useGetConfigQuery,
  useGetChannelPointRewardsQuery,
  useGetEventSubsByUserQuery,
  useGetCliInstalledQuery,
  useInstallCliMutation,
  useGetTestEventsubStatusQuery,
  useEnableTestEventsubMutation,
  useDisableTestEventsubMutation,
  useRevokeTokenMutation,
  useSaveAuthToBroadcasterMutation,
  useSaveTwitchConfigMutation,
  useRefreshEventSubsMutation,
  useDeleteEventSubMutation,
  useInitEventSubMutation,
  useStopTestServerMutation,
  useTestTriggerNodeMutation,
  useCreateChannelPointRewardMutation,
  useUpdateChannelPointRewardMutation,
  useDeleteChannelPointRewardMutation,
} = twitchApi;
