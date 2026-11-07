// This is the top-level component — it owns all the app's state (the nodes
// and edges on the canvas, the diagram's name, whether the template
// gallery or diagram browser is open) and passes pieces of that state down
// to the smaller components as props. This "state lives at the top, data
// flows down" pattern is the standard way React apps are structured.
//
// As of phase 4, this component is also where the "logged in?" check
// happens: AuthGate below renders <AuthScreen /> if there's no token, or
// the real canvas app (<CanvasApp />) once there is one.


// import { useCallback, useRef, useState } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
// ...
import { BrowserRouter, Routes, Route, useParams, useNavigate } from 'react-router-dom';
import ReactFlow, {
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyNodeChanges,
  useNodesState,
  useEdgesState,
  type Connection,
  type Edge,
  type Node,
  type ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';


//real time collaboration
// add imports:
import ShareModal from './components/ShareModal';
import JoinByCodeModal from './components/JoinByCodeModal';
import JoinPage from './components/JoinPage';

//MIT
import {
  connectCollaboration,
  subscribeToDiagram,
  sendDiagramChange,
  disconnectCollaboration,
} from './collaboration/collaborationClient';
import type { NodeChange } from 'reactflow';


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
import { createDiagram, getDiagram, updateDiagram } from './api/diagrams';
import { exportAsPng, exportAsSvg } from './utils/export';
import { useAuth, AuthProvider } from './context/AuthContext';

// add to imports:
// import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
// import { BrowserRouter, Routes, Route } from 'react-router-dom';
import ProfilePage from './components/ProfilePage';
import ReviewPanel from './components/ReviewPanel';
import { reviewDiagram, type ReviewResponse } from './api/diagrams';
import type { StompSubscription } from '@stomp/stompjs';


const nodeTypes = { diagramNode: DiagramNode };

let idCounter = 1;
const nextId = () => `node-${idCounter++}`;

function CanvasApp() {
  const { token, username, logout } = useAuth();
  //validating App.tsx
  const { id: diagramIdParam } = useParams<{ id: string }>();
  const navigate = useNavigate();


  const [nodes, setNodes, onNodesChange] = useNodesState<DiagramNodeData>([
    { id: 'n1', type: 'diagramNode', position: { x: 60, y: 160 }, data: { label: 'Client', componentType: 'client' } },
    { id: 'n2', type: 'diagramNode', position: { x: 320, y: 160 }, data: { label: 'Server', componentType: 'server' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge[]>([]);

  

  const [diagramName, setDiagramName] = useState('Untitled diagram');
  // null = this diagram hasn't been saved to the backend yet, so Save
  // should create a new one. Once it has an id, Save updates that same one.
  const [currentDiagramId, setCurrentDiagramId] = useState<number | null>(null);
  const [saveStatus, setSaveStatus] = useState('Not saved yet');
  const [showTemplates, setShowTemplates] = useState(false);
  const [showDiagrams, setShowDiagrams] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance | null>(null);

  // Looks up the componentType (e.g. 'server', 'database') stored on a
  // node's data, given its react-flow node id. Both isValidConnection and
  // onConnect need this to translate a Connection's source/target ids into
  // the types checkConnection() actually understands.
  const getNodeComponentType = useCallback(
    (nodeId: string | null) => nodes.find((n) => n.id === nodeId)?.data.componentType,
    [nodes]
  );

  //Mit
  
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

  connectCollaboration(token, () => {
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

          // Only handle node changes here
          if (event.type !== 'NODE_CHANGE') {
            return;
          }

          // Don't apply our own changes again
          if (event.username === username) {
            return;
          }

          const changes = event.payload as NodeChange[];

          console.log(
            '🔄 Applying remote node changes:',
            changes
          );

          setNodes((currentNodes) =>
            applyNodeChanges(
              changes,
              currentNodes
            )
          );

        } catch (error) {
          console.error(
            '❌ Failed to apply collaboration event:',
            error
          );
        }
      }
    );
  });

  // IMPORTANT:
  // This is the React useEffect cleanup.
  return () => {
    console.log(
      `🔌 Leaving collaboration for diagram ${diagramId}`
    );

    if (subscription) {
      subscription.unsubscribe();
      subscription = null;
    }

    disconnectCollaboration();
  };

}, [
  diagramIdParam,
  token,
  username,
  setNodes,
]);


  const handleNodesChange = useCallback(
  (changes: NodeChange[]) => {

    // Apply the change locally immediately.
    onNodesChange(changes);

    // If collaboration isn't active, stop here.
    if (!diagramIdParam || !username) {
      return;
    }

    const diagramId = Number(diagramIdParam);

    sendDiagramChange(
      diagramId,
      username,
      'NODE_CHANGE',
      changes
    );
  },
  [
    onNodesChange,
    diagramIdParam,
    username,
  ]
  //  [currentDiagramId, username, setNodes]
);

//Mit End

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
    setEdges((eds) => addEdge(connection, eds));
  },
  [getNodeComponentType, setEdges]
);

  // add inside CanvasApp, alongside your other useState calls:
const [showReview, setShowReview] = useState(false);
// add state, alongside showReview etc:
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
      setNodes((nds) => nds.concat(newNode));
    },
    [flowInstance, setNodes]
  );

  // --- Toolbar actions --------------------------------------------------

  const handleNew = () => {
    if (!confirm('Start a new diagram? Unsaved changes will be lost.')) return;
    setNodes([]);
    setEdges([]);
    setDiagramName('Untitled diagram');
    setCurrentDiagramId(null);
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
        //validating App.tsx
        const created = await createDiagram(diagramName, nodes, edges, token);
        setCurrentDiagramId(created.id);
        navigate(`/diagram/${created.id}`, { replace: true });
      } else {
        await updateDiagram(currentDiagramId, diagramName, nodes, edges, token);
      }
      setSaveStatus('Saved just now');
    } catch (err) {
      setSaveStatus(err instanceof Error ? err.message : 'Save failed');
    }
  };


// add this handler, near handleSave:
const handleReview = async () => {
  if (!token) return;
  if (currentDiagramId === null) {
    alert('Save the diagram first — the review looks at what\'s actually stored.');
    return;
  }
  setShowReview(true);
  setReviewLoading(true);
  setReviewError(null);
  try {
    const result = await reviewDiagram(currentDiagramId, token);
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
    setSaveStatus(`Loaded (saved ${new Date(diagram.updatedAt).toLocaleString()})`);
  } catch (err) {
    setSaveStatus(err instanceof Error ? err.message : 'Failed to load diagram');
  }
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
      />

      <div style={{ display: 'flex', flex: 1, position: 'relative' }}>
        <ComponentPalette />

        <div ref={wrapperRef} style={{ flex: 1 }} onDrop={onDrop} onDragOver={onDragOver}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            // isValidConnection={isValidConnection}
            onInit={setFlowInstance}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background gap={18} color="#D3D1C7" />
            <Controls />
            <MiniMap pannable zoomable style={{ background: '#F1EFE8' }} />
          </ReactFlow>
        </div>

        {/* // render near the other modals, inside the canvas area's wrapper div: */}
{showShare && currentDiagramId !== null && (
  <ShareModal diagramId={currentDiagramId} onClose={() => setShowShare(false)} />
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
        <ReviewPanel
            open={showReview}
            review={reviewData}
            loading={reviewLoading}
            error={reviewError}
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
  if (!token) return <AuthScreen />;
  return (
    <Routes>
      <Route path="/" element={<ReactFlowProvider><CanvasApp /></ReactFlowProvider>} />
      <Route path="/diagram/:id" element={<ReactFlowProvider><CanvasApp /></ReactFlowProvider>} />
      <Route path="/profile" element={<ProfilePage />} />
      {/* // add the route in AuthGate: */}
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
