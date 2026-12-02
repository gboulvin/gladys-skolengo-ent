// -----------------------------------------------------------------------------
// Entry point of the Skolengo (ENT) integration: SDK wiring only. The logic
// lives in src/ (client, sync, devices, scenes, widgets).
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import { buildDiscoveredDevices, createPoller } from './src/devices/index.js';
import { msg } from './src/i18n.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { describeError, refreshData } from './src/sync.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

async function publishDevices() {
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
}

// Discovery: the pupil's device, once the student id is configured.
gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

// Polling: Gladys polls once a minute, the poller keeps the user's interval.
const pollDevice = createPoller(async (g, cfg) => {
  await refreshData(g, cfg);
});
gladys.onPoll(async (device) => {
  if (!isConfigured(config)) {
    return;
  }
  if (!(await pollDevice(gladys, device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// Configuration button: check the credentials by reading the data.
gladys.onAction('test_connection', async () => {
  const summary = await refreshData(gladys, config);
  const homework = summary.pendingHomework.length;
  const lessons = summary.lessonsToday;
  return msg(
    `Connected: ${homework} pending homework, ${lessons} lessons today.`,
    `Connecté : ${homework} devoirs à faire, ${lessons} cours aujourd'hui.`,
    `Verbunden: ${homework} offene Hausaufgaben, ${lessons} Stunden heute.`,
    `Conectado: ${homework} deberes pendientes, ${lessons} clases hoy.`,
  );
});

// Scene actions (the triggers are fired by src/sync.js).
for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, () => handler(gladys, { config }));
}

// Dashboard widgets.
for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    refreshWidgets(gladys);
    if (!isConfigured(config)) {
      await gladys.setConnectionStatus(
        false,
        msg(
          'Fill in the Skolengo credentials in the configuration.',
          'Renseignez les identifiants Skolengo dans la configuration.',
          'Trage die Skolengo-Zugangsdaten in der Konfiguration ein.',
          'Introduce las credenciales de Skolengo en la configuración.',
        ),
      );
      return;
    }
    // refreshData reports the connection status itself.
    await refreshData(gladys, config).catch((err) => {
      logger.warn(`First read failed: ${err.message}`);
    });
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
    await gladys.setConnectionStatus(false, describeError(err)).catch(() => {});
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Skolengo (ENT) integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
