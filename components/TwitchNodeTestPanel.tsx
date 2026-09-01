import { faPlay } from '@fortawesome/free-solid-svg-icons';
import {
  BoolSwitch,
  Border,
  Box,
  Button,
  Expandable,
  NumberInput,
  SelectDropdown,
  Stack,
  TextInput,
  TypeFace,
  useToast,
} from '@spooder/webui-component-library';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { ModuleNodeTestPanelProps } from '@spooder/webui-module-sdk';
import { buildNodeValueKey } from '@spooder/webui-module-sdk';
import { KeyedObject, SelectOption, TriggerTestParam } from '@spooder/webui-module-sdk';
import useTwitch from '../useTwitch';

// Fires a real EventSub notification at Spooder through the Twitch CLI, so a graph can be run
// end to end without waiting for someone to actually follow, cheer, or redeem.
//
// The panel never names an event or a CLI flag: it posts the node's own type plus the values
// for the params the node's def declared, and the backend turns that into a command. Which
// params exist - and their labels - come from `test`, so this one component serves every
// Twitch trigger node and a new node needs no change here.
export default function TwitchNodeTestPanel(props: ModuleNodeTestPanelProps) {
  const { eventName, nodeIndex, nodeTypeId, test } = props;
  const { watch } = useFormContext();
  const { showError, showSuccess } = useToast();

  const { getCliInstalled, getInstallCli, getTestTriggerNode, getStopTestServer } = useTwitch();
  // Polled only while the local test server owns the EventSub connection - that state ends on
  // a server-side timer the browser is never told about, and the banner below has to stop
  // claiming events are paused once they aren't.
  const [testServerSeen, setTestServerSeen] = useState(false);
  const { data: cliStatus, isLoading: statusLoading } = getCliInstalled(
    testServerSeen ? 5000 : undefined,
  );
  const { installCli, isLoading: isInstalling } = getInstallCli();
  const { testTriggerNode, isLoading: isTesting } = getTestTriggerNode();
  const { stopTestServer } = getStopTestServer();

  // Seeded from the def rather than left blank, so pressing Test straight away sends the
  // sensible event the labels describe instead of the CLI's randomized one.
  const [values, setValues] = useState<KeyedObject>(() => {
    const initial: KeyedObject = {};
    for (const param of test.params) {
      if (param.default != null) {
        initial[param.id] = param.default;
      }
    }
    return initial;
  });

  // The node's own field values travel with the request: a redemption test has to name the
  // reward the node filters on, and the freeform node has to name the type the user typed.
  const nodeValues: KeyedObject = watch(buildNodeValueKey(eventName, nodeIndex)) ?? {};

  const testServerRunning = cliStatus?.testServerRunning === true;
  if (testServerRunning !== testServerSeen) {
    setTestServerSeen(testServerRunning);
  }

  if (statusLoading) {
    return null;
  }

  if (cliStatus?.loggedIn === false) {
    return (
      <TestSection>
        <TypeFace>Log in to Twitch to test this trigger.</TypeFace>
      </TestSection>
    );
  }

  if (!cliStatus?.installed) {
    return (
      <TestSection>
        <TypeFace>
          Testing a trigger fires a real EventSub notification using Twitch's official CLI. Spooder
          can download it for you - about 10MB, straight from twitchdev/twitch-cli.
        </TypeFace>
        <Button
          label={isInstalling ? 'Installing…' : 'Install Twitch CLI'}
          disabled={isInstalling}
          onClick={async () => {
            const result: KeyedObject = await installCli();
            if (result?.data?.installed) {
              showSuccess('Twitch CLI installed.');
            } else {
              showError(
                `Could not install the Twitch CLI: ${result?.data?.error ?? 'unknown error'}`,
              );
            }
          }}
        />
      </TestSection>
    );
  }

  async function runTest() {
    try {
      const result = await testTriggerNode({ nodeTypeId, values, nodeValues });
      showSuccess(`Sent ${result.subscriptionType}.`);
    } catch (e: any) {
      showError(`Test failed: ${e?.data?.error ?? e?.message ?? String(e)}`);
    }
  }

  function setParam(id: string, value: any) {
    setValues((current) => ({ ...current, [id]: value }));
  }

  return (
    <TestSection>
      {test.note ? <TypeFace>{test.note}</TypeFace> : null}
      {test.params.length ? (
        <Expandable label='Test Payload'>
          <Stack spacing='small'>
            {test.params.map((param) => (
              <TestParamInput
                key={param.id}
                param={param}
                value={values[param.id]}
                onChange={(value) => setParam(param.id, value)}
              />
            ))}
          </Stack>
        </Expandable>
      ) : null}
      <Button
        label={isTesting ? 'Sending…' : 'Test Trigger'}
        icon={faPlay}
        disabled={isTesting}
        onClick={runTest}
      />
      {testServerRunning ? (
        // WebSocket transport can't receive a mock event from Twitch, so the CLI hosts a local
        // EventSub server and Spooder listens to that instead - meaning real events are not
        // arriving right now. It times out on its own, but saying so beats a stream where
        // nothing fires and nobody knows why.
        <Box justifyContent='space-between' alignItems='center'>
          <TypeFace color='orange'>
            Test mode: live Twitch events are paused while the local test server runs. It stops on
            its own about a minute after the last test.
          </TypeFace>
          <Button label='Go Live' onClick={() => stopTestServer()} />
        </Box>
      ) : null}
    </TestSection>
  );
}

function TestSection(props: { children: React.ReactNode }) {
  return (
    <Border borderTop>
      <Stack spacing='small' paddingTop='small' width='100%'>
        <TypeFace fontWeight='bold'>Test</TypeFace>
        {props.children}
      </Stack>
    </Border>
  );
}

interface TestParamInputProps {
  param: TriggerTestParam;
  value: any;
  onChange: (value: any) => void;
}

function TestParamInput(props: TestParamInputProps) {
  const { param, value, onChange } = props;
  const label = `${param.label}:`;

  let input;
  switch (param.type) {
    case 'boolean':
      input = <BoolSwitch label={param.label} value={value === true} onChange={onChange} />;
      break;
    case 'number':
      input = <NumberInput label={label} value={Number(value ?? 0)} onInput={onChange} />;
      break;
    case 'select': {
      // A blank first option is deliberate: leaving a param unset lets the CLI pick its own
      // default, which is a different - and often more realistic - test than any fixed choice.
      const options: SelectOption[] = [{ label: 'Default', value: '' }];
      for (const key in param.selections ?? {}) {
        options.push({ label: param.selections![key], value: key });
      }
      input = (
        <SelectDropdown
          label={label}
          value={String(value ?? '')}
          options={options}
          onChange={onChange}
        />
      );
      break;
    }
    default:
      input = <TextInput label={label} value={String(value ?? '')} onChange={onChange} />;
  }

  return (
    <Stack spacing='none'>
      {input}
      {param.description ? <TypeFace fontSize='small'>{param.description}</TypeFace> : null}
    </Stack>
  );
}
