// server/src/config/mqtt.ts
import mqtt, { MqttClient } from 'mqtt';
import { env } from './env';

export const TOPICS = {
  EVENTS: 'lab/events',
  ALERTS: 'lab/alerts',
  STATUS: 'lab/status',
} as const;

let client: MqttClient | null = null;

export async function connectMQTT(): Promise<MqttClient> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      client?.end();
      reject(new Error('MQTT connection timed out after 10 seconds'));
    }, 10_000);

    client = mqtt.connect(env.MQTT_BROKER, {
      clientId: `smart-lab-server-${process.pid}-${Date.now()}`,
      username: env.MQTT_USER || undefined,
      password: env.MQTT_PASSWORD || undefined,
      reconnectPeriod: 5000,
      connectTimeout: 8000,
      clean: true,
    });

    client.on('connect', () => {
      clearTimeout(timeout);
      console.log(`✅ MQTT connected: ${env.MQTT_BROKER}`);

      client!.subscribe(Object.values(TOPICS), { qos: 1 }, (err) => {
        if (err) {
          reject(err);
          return;
        }

        console.log(
          '✅ MQTT subscribed:',
          Object.values(TOPICS).join(', ')
        );

        resolve(client!);
      });
    });

    client.on('error', (err) =>
      console.error('MQTT error:', err.message)
    );

    client.on('reconnect', () =>
      console.log('MQTT reconnecting...')
    );

    client.on('offline', () =>
      console.warn('MQTT offline')
    );

    client.on('close', () =>
      console.log('MQTT connection closed')
    );
  });
}

export function getMQTTClient(): MqttClient | null {
  return client;
}

export function publishToDevice(payload: object): void {
  if (!client?.connected) return;

  client.publish(
    TOPICS.ALERTS,
    JSON.stringify(payload),
    { qos: 1, retain: false }
  );
}