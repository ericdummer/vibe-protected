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
  step: number
  label: string
  description: string
  href: string
}

function StepNode({ data }: { data: StepNodeData }) {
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
        <div className="flex items-center gap-2 px-3 py-2" style={{ background: "var(--color-primary)" }}>
          <span
            className="h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
            style={{ background: "var(--color-primary-fg)", color: "var(--color-primary)" }}
          >
            {data.step}
          </span>
          <span className="text-xs font-semibold truncate" style={{ color: "var(--color-primary-fg)" }}>
            {data.label}
          </span>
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

const STEP_GAP_Y = 200

const happyEdgeStyle: React.CSSProperties = { stroke: "var(--color-text-muted)" }

const initialNodes: Node[] = [
  {
    id: "1",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 0 },
    data: { step: 1, label: "Add Payment Method", description: "Tenant selects card, ACH, or other", href: "/rent-collection/add-payment-method" },
  },
  {
    id: "2",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 1 },
    data: { step: 2, label: "Autopay Setup", description: "Toggle autopay on/off, review alerts", href: "/rent-collection/autopay-setup" },
  },
  {
    id: "3",
    type: "step",
    position: { x: 0, y: STEP_GAP_Y * 2 },
    data: { step: 3, label: "Confirmation", description: "Payment method and autopay saved", href: "/rent-collection/confirmation" },
  },
]

const initialEdges: Edge[] = [
  { id: "e1-2", source: "1", sourceHandle: "sb", target: "2", targetHandle: "tt", type: "default", style: happyEdgeStyle },
  { id: "e2-3", source: "2", sourceHandle: "sb", target: "3", targetHandle: "tt", type: "default", style: happyEdgeStyle },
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
    a.download = "rent-collection-flow.png"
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
            Rent Collection — Tenant Setup Flow
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            Happy path: Add Payment → Autopay → Done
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
            href="/rent-collection"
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
          fitViewOptions={{ padding: 0.3 }}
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

export default function RentCollectionFlowPage() {
  return (
    <WireframesShell>
      <ReactFlowProvider>
        <FlowDiagram />
      </ReactFlowProvider>
    </WireframesShell>
  )
}
