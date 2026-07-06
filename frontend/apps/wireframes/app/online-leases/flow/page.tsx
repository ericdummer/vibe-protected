"use client"

import { useCallback, useRef } from "react"
import Link from "next/link"
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  Handle,
  Position,
  type NodeTypes,
  type Node,
  type Edge,
  useNodesState,
  useEdgesState,
} from "@xyflow/react"
import { toPng } from "html-to-image"
import "@xyflow/react/dist/style.css"
import WireframesShell from "../../_components/WireframesShell"

type StepNodeData = {
  step: string | number
  label: string
  description: string
  href: string
  persona?: "pm" | "resident"
}

function StepNode({ data }: { data: StepNodeData }) {
  const isPrimary = data.persona !== "resident"
  const hs: React.CSSProperties = {
    width: 10,
    height: 10,
    background: "var(--color-primary)",
    border: "2px solid var(--color-surface)",
  }
  return (
    <div className="relative w-52">
      <Handle id="tt" type="target" position={Position.Top}    style={hs} />
      <Handle id="tl" type="target" position={Position.Left}   style={hs} />
      <Handle id="sr" type="source" position={Position.Right}  style={hs} />
      <Handle id="sb" type="source" position={Position.Bottom} style={hs} />

      <div
        className="rounded-lg border overflow-hidden shadow-sm"
        style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}
      >
        <div className="flex items-center gap-2 px-3 py-2" style={{ background: isPrimary ? "var(--color-primary)" : "#0d9488" }}>
          <span
            className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
            style={{ background: "var(--color-primary-fg)", color: isPrimary ? "var(--color-primary)" : "#0d9488" }}
          >
            {data.step}
          </span>
          <span className="text-xs font-semibold truncate" style={{ color: "var(--color-primary-fg)" }}>
            {data.label}
          </span>
          {data.persona === "resident" && (
            <span className="ml-auto text-[9px] font-bold rounded-full px-1.5 py-0.5 shrink-0" style={{ background: "rgba(255,255,255,0.25)", color: "#fff" }}>
              tenant
            </span>
          )}
        </div>
        <div className="px-3 py-2 flex items-center justify-between gap-2">
          <p className="text-[11px] leading-snug" style={{ color: "var(--color-text-muted)" }}>
            {data.description}
          </p>
          <Link
            href={data.href}
            className="shrink-0 text-[11px] font-medium hover:underline"
            style={{ color: "var(--color-primary)" }}
            title="View screen"
          >
            →
          </Link>
        </div>
      </div>
    </div>
  )
}

const nodeTypes: NodeTypes = { step: StepNode as never }

const GAP_Y = 200

const initialNodes: Node[] = [
  {
    id: "1",
    type: "step",
    position: { x: 150, y: 0 },
    data: { step: 1, label: "Choose Lease Source", description: "Template or upload — determines next step", href: "/online-leases/choose-source" },
  },
  {
    id: "2a",
    type: "step",
    position: { x: -60, y: GAP_Y },
    data: { step: "2a", label: "Template Details", description: "Fill property, dates, rent, deposit", href: "/online-leases/template-details" },
  },
  {
    id: "2b",
    type: "step",
    position: { x: 360, y: GAP_Y },
    data: { step: "2b", label: "Upload Document", description: "Drag-and-drop PDF/DOC lease file", href: "/online-leases/upload-document" },
  },
  {
    id: "3",
    type: "step",
    position: { x: 150, y: GAP_Y * 2 },
    data: { step: 3, label: "Select Tenant", description: "Search and pick the single recipient", href: "/online-leases/select-tenant" },
  },
  {
    id: "4",
    type: "step",
    position: { x: 150, y: GAP_Y * 3 },
    data: { step: 4, label: "Review & Send", description: "Preview, optional owner copy, send", href: "/online-leases/review-send" },
  },
  {
    id: "5",
    type: "step",
    position: { x: -60, y: GAP_Y * 4 },
    data: { step: 5, label: "Status Dashboard", description: "Draft / Sent / Signed across all leases", href: "/online-leases/status-dashboard" },
  },
  {
    id: "6",
    type: "step",
    position: { x: -60, y: GAP_Y * 5 },
    data: { step: 6, label: "Signed Lease Detail", description: "View, send owner copy, download", href: "/online-leases/lease-detail" },
  },
  {
    id: "7",
    type: "step",
    position: { x: 420, y: GAP_Y * 4 },
    data: { step: 7, label: "Tenant Signing", description: "No login — review, type name, sign", href: "/online-leases/tenant-signing", persona: "resident" },
  },
]

const edgeStyle: React.CSSProperties = { stroke: "var(--color-text-muted)" }
const dashedEdge: React.CSSProperties = { stroke: "var(--color-text-muted)", strokeDasharray: "5 4" }

const initialEdges: Edge[] = [
  { id: "1-2a",  source: "1",  sourceHandle: "sb", target: "2a", targetHandle: "tt", type: "default", style: edgeStyle, label: "template", labelStyle: { fontSize: 10, fill: "#64748b" } },
  { id: "1-2b",  source: "1",  sourceHandle: "sb", target: "2b", targetHandle: "tt", type: "default", style: edgeStyle, label: "upload",   labelStyle: { fontSize: 10, fill: "#64748b" } },
  { id: "2a-3",  source: "2a", sourceHandle: "sb", target: "3",  targetHandle: "tl", type: "default", style: edgeStyle },
  { id: "2b-3",  source: "2b", sourceHandle: "sb", target: "3",  targetHandle: "sr", type: "default", style: edgeStyle },
  { id: "3-4",   source: "3",  sourceHandle: "sb", target: "4",  targetHandle: "tt", type: "default", style: edgeStyle },
  { id: "4-5",   source: "4",  sourceHandle: "sb", target: "5",  targetHandle: "tt", type: "default", style: edgeStyle, label: "PM view",  labelStyle: { fontSize: 10, fill: "#64748b" } },
  { id: "4-7",   source: "4",  sourceHandle: "sr", target: "7",  targetHandle: "tl", type: "default", style: dashedEdge, label: "email link", labelStyle: { fontSize: 10, fill: "#64748b" } },
  { id: "5-6",   source: "5",  sourceHandle: "sb", target: "6",  targetHandle: "tt", type: "default", style: edgeStyle },
]

function FlowDiagram() {
  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)
  const flowRef = useRef<HTMLDivElement>(null)

  const downloadPng = useCallback(async () => {
    if (!flowRef.current) return
    const dataUrl = await toPng(flowRef.current, {
      backgroundColor: getComputedStyle(document.documentElement).getPropertyValue("--color-background").trim() || "#ffffff",
      pixelRatio: 2,
    })
    const a = document.createElement("a")
    a.href = dataUrl
    a.download = "online-leases-flow.png"
    a.click()
  }, [])

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center justify-between px-6 py-4 border-b shrink-0"
        style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
      >
        <div>
          <h1 className="text-base font-semibold" style={{ color: "var(--color-text-base)" }}>
            Online Leases Flow
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            PM: Source → Details → Tenant → Send → Dashboard · Tenant: Email link → Sign
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={downloadPng}
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-70"
            style={{ color: "var(--color-text-muted)" }}
          >
            ↓ Download PNG
          </button>
          <Link
            href="/online-leases"
            className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-opacity hover:opacity-80"
            style={{ background: "var(--color-primary)", color: "var(--color-primary-fg)" }}
          >
            View Screens →
          </Link>
        </div>
      </div>

      <div ref={flowRef} className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.25 }}
          nodesConnectable={false}
          style={{ background: "var(--color-background)" }}
        >
          <Background color="var(--color-border)" gap={20} />
          <Controls />
          <MiniMap
            nodeColor={() => "var(--color-primary)"}
            maskColor="rgba(0,0,0,0.05)"
            style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
          />
        </ReactFlow>
      </div>
    </div>
  )
}

export default function OnlineLeasesFlowPage() {
  return (
    <WireframesShell>
      <ReactFlowProvider>
        <FlowDiagram />
      </ReactFlowProvider>
    </WireframesShell>
  )
}
