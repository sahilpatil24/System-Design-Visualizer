// This is the top-level component — it owns all the app's state (the nodes
// and edges on the canvas, the diagram's name, whether the template
// gallery or diagram browser is open) and passes pieces of that state down
// to the smaller components as props. This "state lives at the top, data
// flows down" pattern is the standard way React apps are structured.
//
// As of phase 4, this component is also where the "logged in?" check
// happens: AuthGate below renders <AuthScreen /> if there's no token, or
// the real canvas app (<CanvasApp />) once there is one.


import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Routes, Route, useParams, useNavigate, useLocation } from 'react-router-dom';
import ReactFlow, {
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Panel,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
  type ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';


import ShareModal from './components/ShareModal';
import JoinByCodeModal from './components/JoinByCodeModal';
import JoinPage from './components/JoinPage';

import {
  connectCollaboration,
  subscribeToDiagram,
  sendDiagramChange,
  sendCursorMove,
  sendCursorLeave,
  sendPresence,
  disconnectCollaboration,
} from './collaboration/collaborationClient';
import type { NodeChange, EdgeChange } from 'reactflow';


import ComponentPalette from './components/ComponentPalette';
import Toolbar from './components/Toolbar';
import TemplateGallery from './components/TemplateGallery';
import DiagramBrowser from './components/DiagramBrowser';
import AuthScreen from './components/AuthScreen';
import ConnectionErrorToast from './components/ConnectionErrorToast';
import DiagramNode, { type DiagramNodeData } from './components/DiagramNode';
import { getComponentType } from './data/componentTypes';
import { checkConnection } from './data/connectionRules';
import { TEMPLATES } from './data/templates';
import { createDiagram, getDiagram, updateDiagram, setDiagramVisibility as updateDiagramVisibility, type DiagramPayload } from './api/diagrams';
import { exportAsPng, exportAsSvg } from './utils/export';
import { useAuth, AuthProvider } from './context/AuthContext';

import ProfilePage from './components/ProfilePage';
import ReviewPanel from './components/ReviewPanel';
import GlobalSearch from './components/GlobalSearch';
import VersionsModal from './components/VersionsModal';
import PublicDiagramPage from './components/PublicDiagramPage';
import { getDiagramReview, reviewDiagram, type ReviewResponse } from './api/diagrams';
import type { StompSubscription } from '@stomp/stompjs';


const nodeTypes = { diagramNode: DiagramNode };

const nextId = () => `node-${crypto.randomUUID()}`;

interface RemoteCursor {
  x: number;
  y: number;
  updatedAt: number;
}

interface CanvasSnapshot {
  nodes: Node<DiagramNodeData>[];
  edges: Edge[];
}

function cursorColor(username: string): string {
  let hash = 0;
  for (const character of username) hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return `hsl(${Math.abs(hash) % 360} 68% 43%)`;
}

function CanvasApp() {
  const { token, username, logout } = useAuth();
  const { id: diagramIdParam } = useParams<{ id: string }>();
  const navigate = useNavigate();


  const [nodes, setNodes, onNodesChange] = useNodesState<DiagramNodeData>([
    { id: 'n1', type: 'diagramNode', position: { x: 60, y: 160 }, data: { label: 'Client', componentType: 'client' } },
    { id: 'n2', type: 'diagramNode', position: { x: 320, y: 160 }, data: { label: 'Server', componentType: 'server' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);
  const [remoteCursors, setRemoteCursors] = useState<Record<string, RemoteCursor>>({});
  const [remoteParticipants, setRemoteParticipants] = useState<Record<string, number>>({});
  const [collaborationConnected, setCollaborationConnected] = useState(false);
  const [historyButtons, setHistoryButtons] = useState({ canUndo: false, canRedo: false });
  const historyRef = useRef({ past: [] as CanvasSnapshot[], future: [] as CanvasSnapshot[] });
  const nodeDragActive = useRef(false);

  

  const [diagramName, setDiagramName] = useState('Untitled diagram');
  // null = this diagram hasn't been saved to the backend yet, so Save
  // should create a new one. Once it has an id, Save updates that same one.
  const [currentDiagramId, setCurrentDiagramId] = useState<number | null>(null);
  const [currentVersion, setCurrentVersion] = useState<number | undefined>(undefined);
  const [diagramIsPublic, setDiagramIsPublic] = useState(false);
  const [diagramIsOwner, setDiagramIsOwner] = useState(false);
  const [saveStatus, setSaveStatus] = useState('Not saved yet');
  const [showTemplates, setShowTemplates] = useState(false);
  const [showDiagrams, setShowDiagrams] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance | null>(null);
  const [viewport, setViewport] = useState({ x: 0, y: 0, zoom: 1 });

  // Looks up the componentType (e.g. 'server', 'database') stored on a
  // node's data, given its react-flow node id. Both isValidConnection and
  // onConnect need this to translate a Connection's source/target ids into
  // the types checkConnection() actually understands.
  const getNodeComponentType = useCallback(
    (nodeId: string | null) => nodes.find((n) => n.id === nodeId)?.data.componentType,
    [nodes]
  );

  const lastDragSent = useRef(0);
  const lastCursorSent = useRef(0);

  const syncHistoryButtons = useCallback(() => {
    setHistoryButtons({
      canUndo: historyRef.current.past.length > 0,
      canRedo: historyRef.current.future.length > 0,
    });
  }, []);

  const recordHistory = useCallback(() => {
    historyRef.current.past.push({ nodes: [...nodes], edges: [...edges] });
    if (historyRef.current.past.length > 100) historyRef.current.past.shift();
    historyRef.current.future = [];
    syncHistoryButtons();
  }, [nodes, edges, syncHistoryButtons]);

  const resetHistory = useCallback(() => {
    historyRef.current = { past: [], future: [] };
    syncHistoryButtons();
  }, [syncHistoryButtons]);

  const handleUndo = useCallback(() => {
    const target = historyRef.current.past.pop();
    if (!target) return;
    historyRef.current.future.push({ nodes: [...nodes], edges: [...edges] });
    setNodes(target.nodes);
    setEdges(target.edges);
    setSaveStatus('Unsaved changes');
    if (diagramIdParam && username) {
      sendDiagramChange(Number(diagramIdParam), username, 'DIAGRAM_STATE', target);
    }
    syncHistoryButtons();
  }, [nodes, edges, setNodes, setEdges, diagramIdParam, username, syncHistoryButtons]);

  const handleRedo = useCallback(() => {
    const target = historyRef.current.future.pop();
    if (!target) return;
    historyRef.current.past.push({ nodes: [...nodes], edges: [...edges] });
    setNodes(target.nodes);
    setEdges(target.edges);
    setSaveStatus('Unsaved changes');
    if (diagramIdParam && username) {
      sendDiagramChange(Number(diagramIdParam), username, 'DIAGRAM_STATE', target);
    }
    syncHistoryButtons();
  }, [nodes, edges, setNodes, setEdges, diagramIdParam, username, syncHistoryButtons]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key === 'z') {
        event.preventDefault();
        if (event.shiftKey) handleRedo();
        else handleUndo();
      } else if (key === 'y') {
        event.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [handleUndo, handleRedo]);

  const handleFlowInit = useCallback((instance: ReactFlowInstance) => {
    setFlowInstance(instance);
    setViewport(instance.toObject().viewport);
  }, []);

  const handleCursorMove = useCallback((event: React.MouseEvent<HTMLDivElement>) => {
    if (!diagramIdParam || !username || !flowInstance || !wrapperRef.current) return;
    const now = Date.now();
    if (now - lastCursorSent.current < 40) return;
    lastCursorSent.current = now;

    const position = flowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    sendCursorMove(Number(diagramIdParam), username, position.x, position.y);
  }, [diagramIdParam, username, flowInstance]);

  const handleCursorLeave = useCallback(() => {
    if (diagramIdParam && username) {
      sendCursorLeave(Number(diagramIdParam), username);
    }
    lastCursorSent.current = 0;
  }, [diagramIdParam, username]);

  useEffect(() => {
    const expireInactiveCursors = () => {
      const cutoff = Date.now() - 15_000;
      setRemoteCursors((current) => {
        const active = Object.fromEntries(
          Object.entries(current).filter(([, cursor]) => cursor.updatedAt >= cutoff)
        );
        return Object.keys(active).length === Object.keys(current).length ? current : active;
      });
    };
    const timer = window.setInterval(expireInactiveCursors, 5_000);
    const presenceTimer = window.setInterval(() => {
      const cutoff = Date.now() - 45_000;
      setRemoteParticipants((current) => {
        const active = Object.fromEntries(Object.entries(current).filter(([, lastSeen]) => lastSeen >= cutoff));
        return Object.keys(active).length === Object.keys(current).length ? current : active;
      });
    }, 5_000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(presenceTimer);
    };
  }, []);
  
  useEffect(() => {
  if (!diagramIdParam || !token || !username) {
    return;
  }

  const diagramId = Number(diagramIdParam);

  if (!Number.isFinite(diagramId)) {
    console.warn(
      '[Collaboration] Invalid diagram ID:',
      diagramIdParam
    );
    return;
  }

  console.log(
    `🔌 Connecting to collaboration for diagram ${diagramId}`
  );

  let subscription: StompSubscription | null = null;
  let heartbeatTimer: number | null = null;

  connectCollaboration(token, () => {
    setCollaborationConnected(true);
    if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
    subscription?.unsubscribe();
    console.log(
      `🟢 Connected to diagram ${diagramId}`
    );

    subscription = subscribeToDiagram(
      diagramId,
      (message) => {
        try {
          const event = JSON.parse(message.body);

          console.log(
            '📨 Collaboration event:',
            event
          );

          if (event.type === 'PRESENCE' && typeof event.username === 'string') {
            if (event.payload?.status === 'offline') {
              setRemoteParticipants((current) => {
                const next = { ...current };
                delete next[event.username];
                return next;
              });
            } else {
              setRemoteParticipants((current) => ({ ...current, [event.username]: Date.now() }));
            }
            return;
          }
          if (event.username === username) {
            return;
          }
          if (event.type === 'CURSOR_MOVE') {
            const { x, y } = event.payload ?? {};
            if (typeof event.username === 'string' && Number.isFinite(x) && Number.isFinite(y)) {
              setRemoteCursors((current) => ({
                ...current,
                [event.username]: { x, y, updatedAt: Date.now() },
              }));
            }
          } else if (event.type === 'CURSOR_LEAVE') {
            if (typeof event.username === 'string') {
              setRemoteCursors((current) => {
                const next = { ...current };
                delete next[event.username];
                return next;
              });
            }
          } else if (event.type === 'NODE_CHANGE') {
            const changes = event.payload as NodeChange[];
            setNodes((current) => applyNodeChanges(
              changes.filter((change) => change.type !== 'add' || !current.some((node) => node.id === change.item.id)), current));
          } else if (event.type === 'EDGE_CHANGE') {
            const changes = event.payload as EdgeChange[];
            setEdges((current) => applyEdgeChanges(
              changes.filter((change) => change.type !== 'add' || !current.some((edge) => edge.id === change.item.id)), current));
          } else if (event.type === 'EDGE_LABEL') {
            const { id: edgeId, label } = event.payload ?? {};
            if (typeof edgeId === 'string') {
              setEdges((current) => current.map((edge) => edge.id === edgeId ? { ...edge, label: label || undefined } : edge));
            }
          } else if (event.type === 'DIAGRAM_STATE') {
            if (Array.isArray(event.payload?.nodes) && Array.isArray(event.payload?.edges)) {
              setNodes(event.payload.nodes);
              setEdges(event.payload.edges);
            }
          } else if (event.type === 'RELOAD') {
            loadDiagram(diagramId);
          }

        } catch (error) {
          console.error(
            '❌ Failed to apply collaboration event:',
            error
          );
        }
      }
    );
    sendPresence(diagramId, username, 'online');
    heartbeatTimer = window.setInterval(() => sendPresence(diagramId, username, 'online'), 15_000);
  }, () => {
    setCollaborationConnected(false);
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    setRemoteParticipants({});
    setRemoteCursors({});
  });

  // IMPORTANT:
  // This is the React useEffect cleanup.
  return () => {
    console.log(
      `🔌 Leaving collaboration for diagram ${diagramId}`
    );

    if (heartbeatTimer !== null) window.clearInterval(heartbeatTimer);
    setCollaborationConnected(false);
    sendPresence(diagramId, username, 'offline');
    sendCursorLeave(diagramId, username);
    if (subscription) {
      subscription.unsubscribe();
      subscription = null;
    }

    setRemoteCursors({});
    setRemoteParticipants({});
    disconnectCollaboration();
  };

}, [
  diagramIdParam,
  token,
  username,
  setNodes,
  setEdges,
]);


  const handleNodesChange = useCallback(
  (changes: NodeChange[]) => {
    const beginsNodeDrag = changes.some((change) => change.type === 'position' && change.dragging === true);
    const endsNodeDrag = changes.some((change) => change.type === 'position' && change.dragging === false);
    const discreteChange = changes.some((change) => change.type === 'add' || change.type === 'remove');
    if ((beginsNodeDrag && !nodeDragActive.current) || (discreteChange && !nodeDragActive.current)) {
      recordHistory();
    }
    if (beginsNodeDrag) nodeDragActive.current = true;
    if (endsNodeDrag) nodeDragActive.current = false;

    // Apply the change locally immediately.
    onNodesChange(changes);

    // If collaboration isn't active, stop here.
    if (!diagramIdParam || !username) {
      return;
    }

    const diagramId = Number(diagramIdParam);

    const syncable = changes.filter((change) =>
      change.type === 'position' || change.type === 'remove' || change.type === 'add');
    if (syncable.length === 0) return;
    const dragging = syncable.every((change) => change.type === 'position' && change.dragging);
    const now = Date.now();
    if (dragging && now - lastDragSent.current < 50) return;
    lastDragSent.current = now;
    sendDiagramChange(diagramId, username, 'NODE_CHANGE', syncable);
  },
  [
    onNodesChange,
    recordHistory,
    diagramIdParam,
    username,
    lastDragSent,
  ]
);


  // Called continuously by react-flow while the user is dragging a
  // connection line, before they release the mouse. Returning false shows
  // the in-progress line as invalid (react-flow's built-in red/dashed
  // styling) and blocks the drop — the fastest possible feedback, since the
  // user sees the rejection before they even let go.

  // Second layer of defense behind isValidConnection: if a connection ever
  // reaches here despite failing validation (e.g. a future programmatic
  // path that doesn't go through the drag gesture), reject it here too and
  // surface the reason as a toast instead of silently adding the edge.

 const onConnect = useCallback(
  (connection: Connection) => {
    const sourceType = getNodeComponentType(connection.source);
    const targetType = getNodeComponentType(connection.target);

    console.log("CONNECTION ATTEMPT:", {
      source: connection.source,
      target: connection.target,
      sourceType,
      targetType,
    });

    if (!sourceType || !targetType) {
      setConnectionError(
        "Unable to determine the component types for this connection."
      );
      return;
    }

    const result = checkConnection(sourceType, targetType);

    console.log("VALIDATION RESULT:", result);

    if (!result.valid) {
      setConnectionError(
        result.reason ?? "These components cannot be connected directly."
      );
      return;
    }

    // Only valid connections reach here
    const newEdge: Edge = {
      id: `e-${crypto.randomUUID()}`,
      source: connection.source!,
      target: connection.target!,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle,
    };
    recordHistory();
    setEdges((eds) => addEdge(newEdge, eds));
    if (diagramIdParam && username) {
      sendDiagramChange(Number(diagramIdParam), username, 'EDGE_CHANGE', [{ type: 'add', item: newEdge }]);
    }
  },
  [getNodeComponentType, setEdges, diagramIdParam, username, recordHistory]
);

  const handleEdgesChange = useCallback((changes: EdgeChange[]) => {
    if (changes.some((change) => change.type === 'remove' || change.type === 'add')) recordHistory();
    onEdgesChange(changes);
    if (!diagramIdParam || !username) return;
    const syncable = changes.filter((change) => change.type === 'remove' || change.type === 'add');
    if (syncable.length) sendDiagramChange(Number(diagramIdParam), username, 'EDGE_CHANGE', syncable);
  }, [onEdgesChange, diagramIdParam, username, recordHistory]);

const handleEdgeDoubleClick = useCallback((_event: React.MouseEvent, edge: Edge) => {
  const currentLabel = typeof edge.label === 'string' ? edge.label : '';
  const value = window.prompt('Connection label', currentLabel);
  if (value === null) return;
  const label = value.trim();
  recordHistory();
  setEdges((current) => current.map((item) => item.id === edge.id ? { ...item, label: label || undefined } : item));
  setSaveStatus('Unsaved changes');
  if (diagramIdParam && username) {
    sendDiagramChange(Number(diagramIdParam), username, 'EDGE_LABEL', { id: edge.id, label });
  }
}, [recordHistory, setEdges, diagramIdParam, username]);

const [showReview, setShowReview] = useState(false);
const [showShare, setShowShare] = useState(false);
const [showJoin, setShowJoin] = useState(false);

const [reviewData, setReviewData] = useState<ReviewResponse | null>(null);
const [reviewLoading, setReviewLoading] = useState(false);
const [reviewError, setReviewError] = useState<string | null>(null);


  // --- Drag and drop from the palette onto the canvas -----------------

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow');
      if (!type || !flowInstance || !wrapperRef.current) return;

      const def = getComponentType(type);
      if (!def) return;

      const position = flowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode: Node<DiagramNodeData> = {
        id: nextId(),
        type: 'diagramNode',
        position,
        data: { label: def.label, componentType: type },
      };
      recordHistory();
      setNodes((nds) => nds.concat(newNode));
      if (diagramIdParam && username) {
        sendDiagramChange(Number(diagramIdParam), username, 'NODE_CHANGE', [{ type: 'add', item: newNode }]);
      }
    },
    [flowInstance, setNodes, diagramIdParam, username, recordHistory]
  );

  // --- Toolbar actions --------------------------------------------------

  const handleNew = () => {
    if (!confirm('Start a new diagram? Unsaved changes will be lost.')) return;
    setNodes([]);
    setEdges([]);
    setDiagramName('Untitled diagram');
    setCurrentDiagramId(null);
    setCurrentVersion(undefined);
    setDiagramIsPublic(false);
    setDiagramIsOwner(false);
    resetHistory();
    setSaveStatus('Not saved yet');
    navigate('/');
  };

  // Create vs. update: the first Save on a fresh diagram creates it on the
  // backend and remembers the id it comes back with; every Save after that
  // updates that same row instead of creating duplicates.
  const handleSave = async () => {
    if (!token) return;
    setSaveStatus('Saving…');
    try {
      if (currentDiagramId === null) {
        const created = await createDiagram(diagramName, nodes, edges, token);
        setCurrentDiagramId(created.id);
        setCurrentVersion(created.version);
        setDiagramIsPublic(created.isPublic);
        setDiagramIsOwner(created.isOwner);
        navigate(`/diagram/${created.id}`, { replace: true });
      } else {
        const updated = await updateDiagram(currentDiagramId, diagramName, nodes, edges, token, currentVersion);
        setCurrentVersion(updated.version);
        setDiagramIsPublic(updated.isPublic);
        setDiagramIsOwner(updated.isOwner);
      }
      setSaveStatus('Saved just now');
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : 'Save failed');
    }
  };


const handleReview = async () => {
  if (!token) return;
  if (currentDiagramId === null) {
    alert('Save the diagram first — the review looks at what\'s actually stored.');
    return;
  }
  setShowReview(true);
  setReviewLoading(true);
  setReviewData(null);
  setReviewError(null);
  try {
    const result = await getDiagramReview(currentDiagramId, token);
    setReviewData(result);
  } catch (err) {
    setReviewError(err instanceof Error ? err.message : 'Could not load the saved review');
  } finally {
    setReviewLoading(false);
  }
};

const runReview = async (force = false) => {
  if (!token || currentDiagramId === null) return;
  setReviewLoading(true);
  setReviewError(null);
  try {
    const result = await reviewDiagram(currentDiagramId, token, force);
    setReviewData(result);
  } catch (err) {
    setReviewError(err instanceof Error ? err.message : 'Review failed');
  } finally {
    setReviewLoading(false);
  }
};


  const handleLoadTemplate = (templateId: string) => {
    const template = TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;

    const newNodes: Node<DiagramNodeData>[] = template.nodes.map((n) => ({
      id: n.id,
      type: 'diagramNode',
      position: { x: n.x, y: n.y },
      data: { label: n.label, componentType: n.type },
    }));
    const newEdges: Edge[] = template.edges.map((e) => ({
      id: `${e.source}-${e.target}`,
      source: e.source,
      target: e.target,
      label: e.label,
    }));

    setNodes(newNodes);
    setEdges(newEdges);
    setDiagramName(template.name);
    setCurrentDiagramId(null); // a template is a starting point, not a saved diagram yet
    setCurrentVersion(undefined);
    setDiagramIsPublic(false);
    setDiagramIsOwner(false);
    resetHistory();
    setSaveStatus('Not saved yet');
    setShowTemplates(false);
    navigate('/');
  };

const loadDiagram = async (id: number) => {
  if (!token) return;
  setSaveStatus('Loading…');
  try {
    const diagram = await getDiagram(id, token);
    setNodes(diagram.nodes);
    setEdges(diagram.edges);
    setDiagramName(diagram.name);
    setCurrentDiagramId(diagram.id);
    setCurrentVersion(diagram.version);
    setDiagramIsPublic(diagram.isPublic);
    setDiagramIsOwner(diagram.isOwner);
    resetHistory();
    setSaveStatus(`Loaded (saved ${new Date(diagram.updatedAt).toLocaleString()})`);
  } catch (err) {
    setSaveStatus(err instanceof Error ? err.message : 'Failed to load diagram');
  }
};

const refreshDiagramVersion = async (id: number) => {
  if (!token) return;
  try {
    const diagram = await getDiagram(id, token);
    setCurrentVersion(diagram.version);
  } catch {
    // The next save will report any version conflict directly.
  }
};

const handleToggleVisibility = async () => {
  if (!token || currentDiagramId === null || !diagramIsOwner) return;
  try {
    const updated = await updateDiagramVisibility(currentDiagramId, !diagramIsPublic, token);
    setDiagramIsPublic(updated.isPublic);
    setCurrentVersion(updated.version);
    setSaveStatus(updated.isPublic ? 'Diagram is public' : 'Diagram is private');
  } catch (error) {
    setSaveStatus(error instanceof Error ? error.message : 'Could not update visibility');
  }
};

const handleCopyPublicLink = async () => {
  if (currentDiagramId === null) return;
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/public/diagram/${currentDiagramId}`);
    setSaveStatus('Public link copied');
  } catch {
    setSaveStatus('Clipboard access was denied');
  }
};

const handleVersionRestored = (diagram: DiagramPayload) => {
  setNodes(diagram.nodes);
  setEdges(diagram.edges);
  setDiagramName(diagram.name);
  setCurrentVersion(diagram.version);
  setSaveStatus('Restored saved version');
  resetHistory();
};

useEffect(() => {
  if (!diagramIdParam) return;
  const id = Number(diagramIdParam);
  if (!Number.isNaN(id)) loadDiagram(id);
}, [diagramIdParam]);

const handleSelectDiagram = (id: number) => {
  setShowDiagrams(false);
  navigate(`/diagram/${id}`);
};

const handleSelectSearchDiagram = (id: number, isPublic: boolean) => {
  setShowSearch(false);
  navigate(isPublic ? `/public/diagram/${id}` : `/diagram/${id}`);
};

const handleSelectSearchUser = (profileUsername: string) => {
  setShowSearch(false);
  navigate(`/profile/${encodeURIComponent(profileUsername)}`);
};

const participants = diagramIdParam && collaborationConnected
  ? Object.keys(remoteParticipants)
  : [];


  const handleExportPng = () => {
    if (wrapperRef.current) exportAsPng(wrapperRef.current, `${diagramName}.png`);
  };
  const handleExportSvg = () => {
    if (wrapperRef.current) exportAsSvg(wrapperRef.current, `${diagramName}.svg`);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        fontFamily: 'Inter, -apple-system, sans-serif',
        background: '#FAFAF8',
      }}
    >
      <Toolbar
        diagramName={diagramName}
        onDiagramNameChange={setDiagramName}
        onNew={handleNew}
        onOpenTemplates={() => setShowTemplates(true)}
        onOpenDiagrams={() => setShowDiagrams(true)}
        onSave={handleSave}
        onExportPng={handleExportPng}
        onExportSvg={handleExportSvg}
        saveStatus={saveStatus}
        username={username}
        onLogout={logout}
        onReview={handleReview}
        // pass to Toolbar:
        onShare={() => {
          if (currentDiagramId === null) {
            alert('Save the diagram first — there\'s nothing to share yet.');
            return;
          }
          setShowShare(true);
        }}
        onJoin={() => setShowJoin(true)}
        onSearch={() => setShowSearch(true)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={historyButtons.canUndo}
        canRedo={historyButtons.canRedo}
        onShowVersions={() => setShowVersions(true)}
        hasSavedDiagram={currentDiagramId !== null}
        isOwner={diagramIsOwner}
        isPublic={diagramIsPublic}
        onToggleVisibility={handleToggleVisibility}
        onCopyPublicLink={handleCopyPublicLink}
        participants={participants}
      />

      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        <ComponentPalette />

        <div
          ref={wrapperRef}
          style={{ flex: 1, position: 'relative', minWidth: 0 }}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onMouseMove={handleCursorMove}
          onMouseLeave={handleCursorLeave}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            onEdgeDoubleClick={handleEdgeDoubleClick}
            // isValidConnection={isValidConnection}
            onInit={handleFlowInit}
            onMove={(_, nextViewport) => setViewport(nextViewport)}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background gap={18} color="#D3D1C7" />
            <Controls />
            <MiniMap pannable zoomable style={{ background: '#F1EFE8' }} />
            <Panel position="bottom-left"><span style={{ padding: '5px 8px', borderRadius: 7, background: 'rgba(255,255,255,.86)', color: '#778397', fontSize: 10 }}>Double-click a connection to edit its label</span></Panel>
          </ReactFlow>
          <div
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 10 }}
          >
            {Object.entries(remoteCursors).map(([remoteUsername, cursor]) => {
              const color = cursorColor(remoteUsername);
              const displayName = Array.from(remoteUsername).slice(0, 7).join('');
              return (
                <div
                  key={remoteUsername}
                  style={{
                    position: 'absolute',
                    left: cursor.x * viewport.zoom + viewport.x,
                    top: cursor.y * viewport.zoom + viewport.y,
                    color,
                    transform: 'translate(-1px, -1px)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  <svg width="19" height="24" viewBox="0 0 19 24" style={{ display: 'block' }}>
                    <path d="M1 1v18l5-4 3 7 3-1.5-3-6.5h7L1 1Z" fill={color} stroke="white" strokeWidth="1.5" strokeLinejoin="round" />
                  </svg>
                  <span
                    style={{
                      display: 'inline-block',
                      marginLeft: 12,
                      padding: '3px 7px',
                      borderRadius: 5,
                      background: color,
                      color: 'white',
                      fontSize: 11,
                      fontWeight: 600,
                      lineHeight: 1.2,
                      boxShadow: '0 1px 4px rgba(0,0,0,.18)',
                    }}
                  >
                    {displayName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

{showShare && currentDiagramId !== null && (
  <ShareModal diagramId={currentDiagramId} onClose={() => { setShowShare(false); void refreshDiagramVersion(currentDiagramId); }} />
)}
{showJoin && <JoinByCodeModal onClose={() => setShowJoin(false)} />}

        {showTemplates && (
          <TemplateGallery onSelect={handleLoadTemplate} onClose={() => setShowTemplates(false)} />
        )}
        {showDiagrams && (
          <DiagramBrowser
  onSelect={handleSelectDiagram}
  onClose={() => setShowDiagrams(false)}
  onDiagramRenamed={(id, newName) => {
    if (id === currentDiagramId) setDiagramName(newName);
    void refreshDiagramVersion(id);
  }}
  onDiagramDeleted={(id) => {
    if (id === currentDiagramId) {
      setCurrentDiagramId(null);
      setDiagramName('Untitled diagram');
      setSaveStatus('This diagram was deleted');
      navigate('/');
    }
  }}
/>
        )}
        {showSearch && token && <GlobalSearch token={token} onClose={() => setShowSearch(false)} onSelectDiagram={handleSelectSearchDiagram} onSelectUser={handleSelectSearchUser} />}
        {showVersions && currentDiagramId !== null && token && <VersionsModal diagramId={currentDiagramId} token={token} onClose={() => setShowVersions(false)} onRestore={handleVersionRestored} />}
        <ReviewPanel
            open={showReview}
            review={reviewData}
            loading={reviewLoading}
            error={reviewError}
            token={token}
            onRunReview={() => void runReview(false)}
            onForceReview={() => void runReview(true)}
            onClose={() => setShowReview(false)}
        />
        <ConnectionErrorToast
          message={connectionError}
          onDismiss={() => setConnectionError(null)}
        />
      </div>
    </div>
  );
}

// Renders the login/register screen until there's a token, then hands off
// to the real app. Splitting this out keeps CanvasApp free of any
// "am I logged in?" branching — by the time it renders, token is guaranteed
// to exist.
function AuthGate() {
  const { token } = useAuth();
  const location = useLocation();
  if (!token && !location.pathname.startsWith('/public/diagram/')) return <AuthScreen />;
  return (
    <Routes>
      <Route path="/" element={<ReactFlowProvider><CanvasApp /></ReactFlowProvider>} />
      <Route path="/diagram/:id" element={<ReactFlowProvider><CanvasApp /></ReactFlowProvider>} />
      <Route path="/public/diagram/:id" element={<PublicDiagramPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/profile/:username" element={<ProfilePage />} />
    <Route path="/join" element={<JoinPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ReactFlowProvider>
          <AuthGate />
        </ReactFlowProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
