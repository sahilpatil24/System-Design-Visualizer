import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';

const WS_URL =
  import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';

let client: Client | null = null;

export function connectCollaboration(
  token: string,
  onConnected: () => void,
  onDisconnected: () => void = () => undefined
) {
  if (client?.active) {
    console.log('[Collaboration] Already connecting/connected');
    return;
  }

  client = new Client({
    brokerURL: WS_URL,

    connectHeaders: {
      Authorization: `Bearer ${token}`,
    },

    reconnectDelay: 5000,

    debug: (message) => {
      console.log('[STOMP]', message);
    },

    onConnect: () => {
      console.log('🟢 [Collaboration] Connected');

      onConnected();
    },

    onStompError: (frame) => {
      console.error(
        '🔴 [Collaboration] STOMP error:',
        frame.headers['message'],
        frame.body
      );
    },

    onWebSocketError: (event) => {
      console.error(
        '🔴 [Collaboration] WebSocket error:',
        event
      );
    },

    onWebSocketClose: () => {
      console.log('🟠 [Collaboration] WebSocket closed');
      onDisconnected();
    },
  });

  client.activate();
}

export function subscribeToDiagram(
  diagramId: number,
  callback: (message: IMessage) => void
): StompSubscription | null {

  if (!client?.connected) {
    console.warn(
      '[Collaboration] Cannot subscribe - WebSocket not connected'
    );

    return null;
  }

  const destination = `/topic/diagram/${diagramId}`;

  console.log(
    `📡 [Collaboration] Subscribing to ${destination}`
  );

  return client.subscribe(
    destination,
    callback
  );
}

export function disconnectCollaboration() {
  if (!client) {
    return;
  }

  console.log(
    '🔌 [Collaboration] Disconnecting'
  );

  // This is an intentional route change/logout, not a connection failure.
  // Avoid running a stale disconnect callback after a new diagram connects.
  client.onWebSocketClose = () => undefined;
  client.deactivate();
  client = null;
}

export function sendDiagramChange(
  diagramId: number,
  username: string,
  type: string,
  payload: unknown
) {
  if (!client?.connected) {
    console.warn(
      '[Collaboration] Cannot send change - WebSocket not connected'
    );
    return;
  }

  client.publish({
    destination: `/app/diagram/${diagramId}/change`,

    body: JSON.stringify({
      type,
      diagramId,
      username,
      payload,
    }),
  });
}

export function sendCursorMove(diagramId: number, username: string, x: number, y: number) {
  if (!client?.connected) return;
  sendDiagramChange(diagramId, username, 'CURSOR_MOVE', { x, y });
}

export function sendCursorLeave(diagramId: number, username: string) {
  if (!client?.connected) return;
  sendDiagramChange(diagramId, username, 'CURSOR_LEAVE', null);
}

export function sendPresence(diagramId: number, username: string, status: 'online' | 'offline') {
  if (!client?.connected) return;
  sendDiagramChange(diagramId, username, 'PRESENCE', { status });
}

