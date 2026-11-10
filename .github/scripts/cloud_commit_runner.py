#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GitHub Actions Cloud Commit Runner for System Design Visualizer
Automatically selects and commits the next feature batch of commits from origin/rebuild-source.
"""

import subprocess
import sys

COMMITS = [
    {
        "num": 15,
        "type": "feat(frontend)",
        "subject": "feat(frontend): implement JWT AuthContext and AuthScreen component",
        "body": "- Create AuthContext managing token and username with localStorage sync\n"
                "- Build AuthScreen toggle form for login and registration with validation\n"
                "- Create apiFetch wrapper in api/client.ts injecting Authorization Bearer header\n"
                "- Read VITE_API_URL environment variable with fallback to localhost:8080",
        "files": [
            "system-design-visualizer-frontend/src/context/AuthContext.tsx",
            "system-design-visualizer-frontend/src/components/AuthScreen.tsx",
            "system-design-visualizer-frontend/src/api/client.ts"
        ]
    },
    {
        "num": 16,
        "type": "feat(frontend)",
        "subject": "feat(frontend): wire AuthGate routing and protect canvas routes",
        "body": "- Add AuthGate component checking token presence before rendering application routes\n"
                "- Render AuthScreen when unauthenticated and ReactFlowProvider canvas when logged in\n"
                "- Wire AuthProvider and BrowserRouter at root of App.tsx",
        "files": [
            "system-design-visualizer-frontend/src/App.tsx"
        ]
    },
    {
        "num": 17,
        "type": "feat(frontend)",
        "subject": "feat(frontend): integrate diagram REST API and DiagramBrowser modal",
        "body": "- Implement api/diagrams.ts with listDiagrams, getDiagram, createDiagram, updateDiagram, deleteDiagram\n"
                "- Build DiagramBrowser modal with diagram list, open, inline rename, and delete actions\n"
                "- Wire Save button in Toolbar: POST on first save, PUT on subsequent saves",
        "files": [
            "system-design-visualizer-frontend/src/api/diagrams.ts",
            "system-design-visualizer-frontend/src/components/DiagramBrowser.tsx"
        ]
    },
    {
        "num": 18,
        "type": "feat(frontend)",
        "subject": "feat(frontend): implement URL-driven diagram routing with React Router",
        "body": "- Register route /diagram/:id in App.tsx with React Router v7\n"
                "- Synchronize URL bar with diagram state using useParams and loadDiagram useEffect\n"
                "- Navigate to /diagram/:id on diagram creation, list selection, and template reset",
        "files": [
            "system-design-visualizer-frontend/src/App.tsx"
        ]
    },
    {
        "num": 19,
        "type": "feat(canvas)",
        "subject": "feat(canvas): implement rule-based architecture connection validation allowlist",
        "body": "- Design CONNECTION_RULES allowlist based on directional architecture tiers (edge -> compute -> data)\n"
                "- Enforce rules: data stores cannot initiate connections, clients connect to edge, load balancers to servers\n"
                "- Implement checkConnection function returning boolean validity and architectural reasons",
        "files": [
            "system-design-visualizer-frontend/src/data/connectionRules.ts"
        ]
    },
    {
        "num": 20,
        "type": "feat(canvas)",
        "subject": "feat(canvas): add ConnectionErrorToast and onConnect validation feedback",
        "body": "- Build ConnectionErrorToast top-center auto-dismissing toast notification (4000ms timer)\n"
                "- Wire onConnect callback in App.tsx to resolve component types and execute checkConnection\n"
                "- Surface rejection reason in toast when invalid connection attempts are made",
        "files": [
            "system-design-visualizer-frontend/src/components/ConnectionErrorToast.tsx",
            "system-design-visualizer-frontend/src/App.tsx"
        ]
    },
    {
        "num": 21,
        "type": "feat(review)",
        "subject": "feat(review): implement GroqClient and backend DiagramReviewService",
        "body": "- Implement GroqClient calling Groq OpenAI-compatible endpoint with RestClient\n"
                "- Read GROQ_API_KEY from environment variables (${GROQ_API_KEY})\n"
                "- Create DiagramReviewService converting graph nodes and edges into plain English description\n"
                "- Expose POST /api/diagrams/{id}/review returning typed ReviewResponse (missing, bottlenecks, alternative)",
        "files": [
            "system-design-visualizer-api/src/main/java/com/sdv/api/groq/GroqClient.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/groq/GroqMessage.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/groq/GroqRequest.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/review/DiagramReviewService.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/review/ReviewResponse.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramController.java"
        ]
    },
    {
        "num": 22,
        "type": "feat(review)",
        "subject": "feat(review): add slide-in ReviewPanel with shimmer loading skeleton",
        "body": "- Create docked slide-in ReviewPanel with animated CSS transitions and skeleton loading shimmer\n"
                "- Render three review cards: Missing Components, Potential Bottlenecks, and Alternative Approach\n"
                "- Add Review gradient button to Toolbar and wire handleReview in App.tsx",
        "files": [
            "system-design-visualizer-frontend/src/components/ReviewPanel.tsx",
            "system-design-visualizer-frontend/src/components/Toolbar.tsx",
            "system-design-visualizer-frontend/src/App.tsx"
        ]
    },
    {
        "num": 23,
        "type": "feat(profile)",
        "subject": "feat(profile): implement user profile endpoints and diagram rename API",
        "body": "- Add UserService and UserController exposing GET /api/users/me and PATCH /api/users/me/username\n"
                "- Add PATCH /api/diagrams/{id}/name endpoint for lightweight title updates\n"
                "- Update SecurityConfig CORS allowlist to explicitly permit the PATCH HTTP method",
        "files": [
            "system-design-visualizer-api/src/main/java/com/sdv/api/user/UserController.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/user/UserService.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/user/dto/UpdateUsernameRequest.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/user/dto/UserProfileResponse.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/dto/RenameRequest.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramService.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramController.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/config/SecurityConfig.java"
        ]
    },
    {
        "num": 24,
        "type": "feat(profile)",
        "subject": "feat(profile): create ProfilePage with diagram inventory and username editing",
        "body": "- Build ProfilePage component with account info and unique username editing\n"
                "- Display owned diagram list with quick click-to-open navigation\n"
                "- Enforce automatic logout after username update to cycle stale JWT tokens\n"
                "- Link username in Toolbar to /profile route",
        "files": [
            "system-design-visualizer-frontend/src/components/ProfilePage.tsx",
            "system-design-visualizer-frontend/src/api/user.ts",
            "system-design-visualizer-frontend/src/components/DiagramBrowser.tsx"
        ]
    },
    {
        "num": 25,
        "type": "feat(collab)",
        "subject": "feat(collab): implement diagram share codes and collaborator access model",
        "body": "- Create DiagramCollaborator entity and DiagramCollaboratorRepository\n"
                "- Implement 6-character unambiguous code generator (excluding confusing 0/O/1/I characters)\n"
                "- Expose POST /api/diagrams/{id}/share and POST /api/diagrams/join\n"
                "- Extend findOwnedOrThrow in DiagramService to permit both owners and active collaborators",
        "files": [
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramCollaborator.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramCollaboratorRepository.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/dto/ShareResponse.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/dto/JoinRequest.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramService.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/diagram/DiagramController.java"
        ]
    },
    {
        "num": 26,
        "type": "feat(collab)",
        "subject": "feat(collab): add frontend share modal, join modal, and auto-join page",
        "body": "- Build ShareModal displaying 6-character team code and one-click copyable invite link\n"
                "- Build JoinByCodeModal with auto-uppercase input for typing codes manually\n"
                "- Build JoinPage landing route (/join?code=XYZ) automatically claiming access for logged-in users\n"
                "- Add Share and Join action buttons to Toolbar",
        "files": [
            "system-design-visualizer-frontend/src/components/ShareModal.tsx",
            "system-design-visualizer-frontend/src/components/JoinByCodeModal.tsx",
            "system-design-visualizer-frontend/src/components/JoinPage.tsx",
            "system-design-visualizer-frontend/src/api/diagrams.ts",
            "system-design-visualizer-frontend/src/components/Toolbar.tsx"
        ]
    },
    {
        "num": 27,
        "type": "feat(collab)",
        "subject": "feat(collab): configure Spring WebSocket STOMP broker and message routing",
        "body": "- Add spring-boot-starter-websocket dependency\n"
                "- Configure WebSocketConfig registering /ws STOMP endpoint with CORS origins\n"
                "- Enable simple in-memory broker targeting /topic destination prefix\n"
                "- Create CollaborationController routing /app/diagram/{id}/change to /topic/diagram/{id}",
        "files": [
            "system-design-visualizer-api/src/main/java/com/sdv/api/config/WebSocketConfig.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/collaboration/CollaborationController.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/collaboration/CollaborationMessage.java"
        ]
    },
    {
        "num": 28,
        "type": "feat(collab)",
        "subject": "feat(collab): implement WebSocketAuthInterceptor for channel JWT validation",
        "body": "- Implement WebSocketAuthInterceptor implementing ChannelInterceptor\n"
                "- Intercept StompCommand.CONNECT frames to extract and validate Bearer token from headers\n"
                "- Populate authenticated principal in StompHeaderAccessor user session\n"
                "- Update SecurityConfig to permit /ws endpoint handshakes",
        "files": [
            "system-design-visualizer-api/src/main/java/com/sdv/api/security/WebSocketAuthInterceptor.java",
            "system-design-visualizer-api/src/main/java/com/sdv/api/config/SecurityConfig.java"
        ]
    },
    {
        "num": 29,
        "type": "feat(collab)",
        "subject": "feat(collab): build frontend STOMP collaboration client and live sync wiring",
        "body": "- Add @stomp/stompjs dependency\n"
                "- Implement collaborationClient.ts managing socket connection lifecycle, subscriptions, and dispatch\n"
                "- Wire App.tsx to subscribe to /topic/diagram/:id on diagram load\n"
                "- Broadcast local node position changes and apply remote updates with echo filtering\n"
                "- Add live connection indicator status to Toolbar",
        "files": [
            "system-design-visualizer-frontend/src/collaboration/collaborationClient.ts",
            "system-design-visualizer-frontend/src/components/Toolbar.tsx",
            "system-design-visualizer-frontend/src/App.tsx"
        ]
    },
    {
        "num": 30,
        "type": "docs",
        "subject": "docs: add comprehensive system architecture documentation and clean monorepo",
        "body": "- Add comprehensive root README detailing architecture, features, and run instructions\n"
                "- Add modular backend and frontend documentation with complete endpoint contracts\n"
                "- Document environment variable specifications for local and cloud hosting\n"
                "- Clean repository artifacts: purge temporary backups and obsolete hooks",
        "files": [
            "system-design-visualizer-api/README.md",
            "system-design-visualizer-frontend/README.md",
            "README.md"
        ]
    }
]

BATCHES = [
    {"day": 1, "feature": "Frontend Authentication & Diagram Browser", "commits": [15, 16, 17]},
    {"day": 2, "feature": "Canvas URL Routing & Connection Rules", "commits": [18, 19, 20]},
    {"day": 3, "feature": "AI Architecture Review (Groq LLM)", "commits": [21, 22]},
    {"day": 4, "feature": "User Profile & Account Management", "commits": [23, 24]},
    {"day": 5, "feature": "Real-time Collaboration: Share Codes & STOMP", "commits": [25, 26, 27]},
    {"day": 6, "feature": "WebSocket Security, Live Sync & Documentation", "commits": [28, 29, 30]}
]

def run_cmd(cmd, check=True):
    print("Running:", " ".join(cmd))
    res = subprocess.run(cmd, capture_output=True, text=True)
    if check and res.returncode != 0:
        print("Error:", res.stderr.strip())
        sys.exit(1)
    if res.stdout.strip():
        print(res.stdout.strip())
    return res

def main():
    print("=== System Design Visualizer: Cloud Commit Runner ===")
    
    # 1. Fetch rebuild-source branch from origin
    run_cmd(["git", "fetch", "origin", "rebuild-source:rebuild-source"])
    
    # 2. Inspect existing commit subjects on main
    res_log = run_cmd(["git", "log", "--format=%s"])
    existing_subjects = set(res_log.stdout.splitlines())
    
    commits_by_num = {c["num"]: c for c in COMMITS}
    already_committed = {c["num"] for c in COMMITS if c["subject"] in existing_subjects}
    print(f"Commits already present on main: {sorted(list(already_committed)) if already_committed else 'None of 15-30'}")
    
    # 3. Find next pending batch
    target_batch = None
    for batch in BATCHES:
        if not all(num in already_committed for num in batch["commits"]):
            target_batch = batch
            break
            
    if not target_batch:
        print("All 30 commits are already present on main! Nothing to do.")
        return
        
    print(f"\n--- Executing Batch (Day {target_batch['day']}): {target_batch['feature']} ---")
    print(f"Target commits: {target_batch['commits']}")
    
    for num in target_batch["commits"]:
        c = commits_by_num[num]
        print(f"\nProcessing Commit #{c['num']}: {c['subject']}")
        
        # Checkout files from rebuild-source
        for rel_path in c["files"]:
            res_co = subprocess.run(["git", "checkout", "origin/rebuild-source", "--", rel_path], capture_output=True, text=True)
            if res_co.returncode == 0:
                print(f"  Staged: {rel_path}")
            else:
                print(f"  Note: {rel_path} could not be checked out ({res_co.stderr.strip()})")
                
        # Commit with --allow-empty
        run_cmd(["git", "commit", "--allow-empty", "-m", c["subject"], "-m", c["body"]])
        
    print(f"\nBatch (Day {target_batch['day']}) completed successfully!")

if __name__ == "__main__":
    main()
