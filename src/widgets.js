// -----------------------------------------------------------------------------
// Dashboard widget `school_overview`: counters, next lesson and homework, the
// pending homework list and a refresh button. The content is declarative; the
// core renders it. Check it in the tests with `validateWidgetContent`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { msg } from './i18n.js';
import { describeHomework, describeLesson, featureExternalId, FEATURE } from './devices/student.js';
import { dayIn } from './skolengo.js';
import { getSnapshot, refreshData } from './sync.js';

const logger = createLogger({ name: 'widgets' });

export const SCHOOL_OVERVIEW_WIDGET = 'school_overview';
const ACTIONS = { REFRESH: 'refresh' };
const MAX_HOMEWORK_ITEMS = 5;

const L = {
  homework: msg('Homework', 'Devoirs', 'Hausaufgaben', 'Deberes'),
  lessons: msg('Lessons', 'Cours', 'Stunden', 'Clases'),
  nextLesson: msg('Next lesson', 'Prochain cours', 'Nächste Stunde', 'Próxima clase'),
  nextHomework: msg('Next homework', 'Prochain devoir', 'Nächste Hausaufgabe', 'Próximo deber'),
  updated: msg('Updated', 'Mis à jour', 'Aktualisiert', 'Actualizado'),
  notConfigured: msg('Not configured', 'Non configuré', 'Nicht konfiguriert', 'Sin configurar'),
  refresh: msg('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
  refreshed: msg(
    'Data refreshed.',
    'Données actualisées.',
    'Daten aktualisiert.',
    'Datos actualizados.',
  ),
  today: msg('Today', "Aujourd'hui", 'Heute', 'Hoy'),
};

export const WIDGETS = {
  [SCHOOL_OVERVIEW_WIDGET]: {
    async get(gladys, { config, language = 'en' }) {
      logger.debug(`onWidgetGet <- ${SCHOOL_OVERVIEW_WIDGET}`);
      if (!isConfigured(config)) {
        return {
          components: [
            {
              type: 'status',
              items: [{ label: L.homework, value: L.notConfigured, color: WIDGET_COLORS.WARNING }],
            },
          ],
        };
      }
      const summary = getSnapshot();
      const tile = (label, key, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: featureExternalId(gladys, config, key),
      });
      const components = [
        // Device-bound tiles are live: no TTL or nudge involved.
        tile(L.homework, FEATURE.HOMEWORK_PENDING, 'book'),
        tile(L.lessons, FEATURE.LESSONS_TODAY, 'clock'),
      ];
      if (summary) {
        components.push({
          type: 'status',
          items: [
            {
              label: L.nextLesson,
              icon: 'calendar',
              value: describeLesson(summary.nextLesson, config.timezone).slice(0, 40),
              color: WIDGET_COLORS.PRIMARY,
            },
            {
              label: L.nextHomework,
              icon: 'edit-3',
              value: describeHomework(summary.nextHomework).slice(0, 40),
              color: WIDGET_COLORS.NEUTRAL,
            },
          ],
        });
        const today = dayIn(summary.updatedAt, config.timezone);
        const items = summary.pendingHomework.slice(0, MAX_HOMEWORK_ITEMS).map((item) => {
          const dueDay = dayIn(item.due, config.timezone);
          const entry = {
            title: item.title.slice(0, 60) || '-',
            subtitle: item.subject.slice(0, 60),
            date: item.due,
          };
          if (dueDay === today) {
            entry.badge = { text: L.today[language] ?? L.today.en, color: WIDGET_COLORS.WARNING };
          }
          return entry;
        });
        if (items.length > 0) {
          components.push({ type: 'card-list', display: 'list', items });
        }
      }
      components.push({
        type: 'button',
        label: L.refresh,
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: ACTIONS.REFRESH },
      });
      // Safety net: index.js also nudges the widget after every refresh.
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config, refresh = refreshData }) {
      logger.info(`onWidgetAction <- ${SCHOOL_OVERVIEW_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refresh(gladys, config);
        return L.refreshed;
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (config changed, reconnection). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
