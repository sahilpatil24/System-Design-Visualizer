// import { Client, type IMessage } from '@stomp/stompjs';

// const WS_URL =
//   import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';

// let client: Client | null = null;

// export function connectCollaboration(
//   token: string,
//   onConnected: () => void
// ) {
//   client = new Client({
//     brokerURL: WS_URL,

//     connectHeaders: {
//       Authorization: `Bearer ${token}`,
//     },

//     reconnectDelay: 5000,

//     debug: (message) => {
//       console.log('[STOMP]', message);
//     },

//     onConnect: () => {
//       console.log('🟢 WebSocket connected');

//       onConnected();
//     },

//     onStompError: (frame) => {
//       console.error('STOMP error:', frame);
//     },

//     onWebSocketError: (event) => {
//       console.error('WebSocket error:', event);
//     },
//   });

//   client.activate();
// }

// export function subscribeToTest(
//   callback: (message: IMessage) => void
// ) {
//   if (!client) {
//     throw new Error('WebSocket client is not connected');
//   }

//   return client.subscribe('/topic/test', callback);
// }

// export function sendTestMessage(
//   username: string
// ) {
//   if (!client?.connected) {
//     console.warn('WebSocket is not connected');
//     return;
//   }

//   client.publish({
//     destination: '/app/test',

//     body: JSON.stringify({
//       type: 'TEST',
//       username,
//       payload: {
//         message: `Hello from ${username}`,
//       },
//     }),
//   });
// }

// export function disconnectCollaboration() {
//   if (client) {
//     client.deactivate();
//     client = null;
//   }
// }

import { Client, type IMessage, type StompSubscription } from '@stomp/stompjs';

const WS_URL =
  import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws';

let client: Client | null = null;

export function connectCollaboration(
  token: string,
  onConnected: () => void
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

export function sendTestMessage(
  diagramId: number,
  username: string
) {
  if (!client?.connected) {
    console.warn(
      '[Collaboration] Cannot send - WebSocket not connected'
    );
    return;
  }

  client.publish({
    destination: `/app/diagram/${diagramId}/test`,

    body: JSON.stringify({
      type: 'TEST',
      diagramId,
      username,
      payload: {
        message: `Hello from ${username}`,
      },
    }),
  });
}

export function disconnectCollaboration() {
  if (!client) {
    return;
  }

  console.log(
    '🔌 [Collaboration] Disconnecting'
  );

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

