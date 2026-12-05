import mqtt from 'mqtt';
import { MQTT_URL } from '../config.js';

export function createMqttService(sendEvent) {
  const mqttClient = mqtt.connect(MQTT_URL);

  mqttClient.on('connect', () => {
    console.log(`[MQTT] connected to ${MQTT_URL}`);
    mqttClient.subscribe('station/#', (err) => {
      if (err) {
        console.error('[MQTT] subscribe error', err.message);
        return;
      }
      console.log('[MQTT] nasłuch na topicach: station/#');
    });
  });

  mqttClient.on('error', (err) => {
    console.error('[MQTT] error', err.message);
  });

  mqttClient.on('message', (topic, message) => {
    const text = message.toString();
    let payload;
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }

    sendEvent('mqtt_message', {
      topic,
      payload,
      ts: new Date().toISOString()
    });
  });

  function publish(topic, payload) {
    if (!mqttClient.connected) return;
    mqttClient.publish(topic, JSON.stringify(payload));
  }

  return { publish };
}
