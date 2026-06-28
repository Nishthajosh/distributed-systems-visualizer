'use client';

import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8080/ws';

let client: Client | null = null;
let connected = false;
const subscriptions = new Map<string, StompSubscription>();
const pendingSubscriptions: Array<{ topic: string; callback: (msg: unknown) => void }> = [];

export function getStompClient(): Client {
  if (!client) {
    client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      reconnectDelay: 3000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
      onConnect: () => {
        connected = true;
        pendingSubscriptions.forEach(({ topic, callback }) => {
          doSubscribe(topic, callback);
        });
        pendingSubscriptions.length = 0;
      },
      onDisconnect: () => {
        connected = false;
        subscriptions.clear();
      },
      onStompError: (frame) => {
        console.error('STOMP error:', frame);
      },
    });
    client.activate();
  }
  return client;
}

function doSubscribe(topic: string, callback: (msg: unknown) => void) {
  if (!client) return;
  const sub = client.subscribe(topic, (message: IMessage) => {
    try {
      const data = JSON.parse(message.body);
      callback(data);
    } catch {
      callback(message.body);
    }
  });
  subscriptions.set(topic, sub);
}

export function subscribe(topic: string, callback: (msg: unknown) => void): () => void {
  const c = getStompClient();
  if (connected) {
    doSubscribe(topic, callback);
  } else {
    pendingSubscriptions.push({ topic, callback });
  }
  return () => {
    const sub = subscriptions.get(topic);
    if (sub) {
      sub.unsubscribe();
      subscriptions.delete(topic);
    }
  };
}

export function isConnected(): boolean {
  return connected;
}
